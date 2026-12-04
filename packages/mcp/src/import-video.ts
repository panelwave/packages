import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { z } from 'zod';
import { BridgeError, toBridgeError } from './errors';
import { readHead } from './files';
import { resolveAllowed } from './sandbox';
import { defineLocalTool, formatBytes } from './tool';
import { putWithRetry, readRange, remoteData, type UploadOptions } from './upload';

/**
 * pw_local_import_video — a local video (plus optional transcript or
 * subtitle files) into a PanelWave video import (VIDEO_IMPORTER.md Phase G).
 * The video is uploaded in the parts pw_import_video_create hands out (more
 * are signed with pw_import_video_sign_parts), the transcripts to their own
 * targets; then the upload is confirmed and the bridge waits until the
 * server has checked the video and read the transcripts. It never starts the
 * analysis: that costs credits, so the assistant asks the user first and
 * calls pw_import_video_analyze.
 */

const MAX_VIDEO_BYTES = 5 * 1024 ** 3;
const MAX_TRANSCRIPT_BYTES = 10 * 1024 * 1024;
const SIGN_BATCH = 200;
const TRANSCRIPT_EXT = new Set(['.srt', '.vtt', '.ass', '.ssa', '.ttml', '.dfxp', '.xml', '.sbv', '.fountain', '.spmd', '.fdx', '.txt']);

function startsWith(b: Buffer, sig: number[], at = 0): boolean {
  return b.length >= at + sig.length && sig.every((v, i) => b[at + i] === v);
}

/** The container of a video file from its first bytes, or null when it isn't one. */
export function sniffVideoContainer(head: Buffer): string | null {
  const ascii = (at: number, len: number) => head.subarray(at, at + len).toString('latin1');
  if (['ftyp', 'moov', 'mdat', 'free', 'wide', 'skip'].includes(ascii(4, 4))) return ascii(8, 2) === 'qt' ? 'mov' : 'mp4';
  if (startsWith(head, [0x1a, 0x45, 0xdf, 0xa3])) return 'matroska';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'AVI ') return 'avi';
  if (startsWith(head, [0x30, 0x26, 0xb2, 0x75, 0x8e, 0x66, 0xcf, 0x11])) return 'asf';
  if (ascii(0, 3) === 'FLV') return 'flv';
  if (ascii(0, 4) === 'OggS') return 'ogg';
  if (startsWith(head, [0x00, 0x00, 0x01, 0xba])) return 'mpeg-ps';
  if (head[0] === 0x47 && head.length > 376 && head[188] === 0x47 && head[376] === 0x47) return 'mpeg-ts';
  if (head.length > 196 && head[4] === 0x47 && head[196] === 0x47) return 'm2ts';
  return null;
}

const zRights = z.object({
  basis: z.enum(['own', 'licensed', 'public-domain', 'cc']),
  licence: z.string().max(40).optional(),
  sourceUrl: z.string().max(500).optional(),
  peopleConsent: z.literal(true).describe('Recognisable people agreed — ask the user, never assume it.'),
});

const importInput = z.object({
  path: z.string().min(1).describe('The video file (absolute, or relative to the first allowed folder).'),
  transcripts: z
    .array(
      z.object({
        path: z.string().min(1),
        locale: z.string().max(35).optional().describe('BCP-47, e.g. en-US.'),
        role: z.enum(['primary', 'translation', 'ignore']).optional().describe('primary = wording and names in the spoken language.'),
      }),
    )
    .max(5)
    .optional()
    .describe('Subtitle, transcript or screenplay files (SRT, WebVTT, ASS, TTML, SBV, Fountain, FDX, TXT).'),
  rights: zRights.describe('The rights declaration — ask the user.'),
  workId: z.string().optional().describe('Add the comic to this existing work …'),
  insertAfterChapterId: z.string().optional().describe('… after this chapter (default: at the end).'),
  workTitle: z.string().max(255).optional().describe('Title of the new work.'),
  settings: z
    .object({
      locale: z.string().max(20).optional(),
      transcriptMode: z.enum(['auto', 'none', 'align', 'cues-only']).optional(),
      transcriptOnly: z.boolean().optional(),
      density: z.enum(['all', 'balanced', 'condensed']).optional(),
      soundPreset: z.enum(['with-sound', 'silent-comic', 'subtitled-film']).optional(),
      formats: z.array(z.string().max(40)).min(1).optional(),
      tighten: z.boolean().optional(),
      sfx: z.boolean().optional(),
    })
    .optional(),
  waitSeconds: z.number().int().min(0).max(900).default(180).describe('How long to wait for the server to check the video and read the transcripts.'),
});

const importOutput = z.object({
  sessionId: z.string(),
  status: z.string(),
  video: z.object({ path: z.string(), container: z.string(), sizeBytes: z.number().int() }),
  transcripts: z.array(z.object({ path: z.string(), transcriptId: z.string(), status: z.string() })),
  uploadedBytes: z.number().int(),
  durationMs: z.number().optional(),
  analysisCredits: z.number().optional(),
  next: z.string(),
});

async function fileAt(requested: string, allowedDirs: string[]): Promise<{ abs: string; name: string; size: number }> {
  const abs = resolveAllowed(requested, allowedDirs, { allowHidden: false });
  const stat = await fs.stat(abs).catch((e) => {
    throw toBridgeError(e);
  });
  const name = path.basename(abs);
  if (stat.isDirectory()) throw new BridgeError('INVALID_INPUT', `${name} is a folder — pass the file.`);
  return { abs, name, size: stat.size };
}

export const importVideo = defineLocalTool({
  name: 'pw_local_import_video',
  title: 'Import a local video',
  description:
    'Import a video from this computer into PanelWave as a comic (one video panel per shot, a cast from the voices, timed balloons), with optional transcript or subtitle files for the exact wording, names and translations. Up to 30 minutes and 5 GB; needs the rights declaration (ask the user). Uploads everything to a new video import (pw_import_video_create), waits until the server has checked the video and read the transcripts, and returns the analysis cost. It does not start the analysis: ask the user, then call pw_import_video_analyze with confirmCost: true. Then review with pw_import_video_status / pw_import_video_update and build the work with pw_import_video_finalize.',
  input: importInput,
  output: importOutput,
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
  async run(args, ctx) {
    const call = ctx.callRemote;
    if (!call) throw new BridgeError('UPSTREAM_UNAVAILABLE', 'Importing needs the connection to the PanelWave server.');

    const video = await fileAt(args.path, ctx.allowedDirs);
    const { buf } = await readHead(video.abs, 4096).catch((e) => {
      throw toBridgeError(e);
    });
    const container = sniffVideoContainer(buf);
    if (!container) throw new BridgeError('INVALID_INPUT', `${video.name} is not a video file this importer reads (MP4, MOV, MKV/WebM, AVI, MPEG-TS, FLV, WMV, OGV).`);
    if (video.size > MAX_VIDEO_BYTES) throw new BridgeError('INVALID_INPUT', `${video.name} is larger than 5 GB.`);

    const transcripts = [];
    for (const t of args.transcripts ?? []) {
      const file = await fileAt(t.path, ctx.allowedDirs);
      const ext = path.extname(file.name).toLowerCase();
      if (ext === '.pdf' || ext === '.docx') {
        throw new BridgeError('INVALID_INPUT', `${file.name}: PDF and Word screenplays are converted in the CMS import wizard. Here, pass subtitles (SRT, WebVTT …), Fountain, FDX or plain text.`);
      }
      if (!TRANSCRIPT_EXT.has(ext)) throw new BridgeError('INVALID_INPUT', `${file.name} is not a subtitle, transcript or screenplay file.`);
      if (file.size > MAX_TRANSCRIPT_BYTES) throw new BridgeError('INVALID_INPUT', `${file.name} is larger than 10 MB.`);
      transcripts.push({ ...file, locale: t.locale, role: t.role });
    }
    const totalBytes = video.size + transcripts.reduce((n, t) => n + t.size, 0);
    await ctx.progress?.(0, totalBytes, `Creating the video import for ${video.name}…`);

    const created = await remoteData(
      call,
      'pw_import_video_create',
      {
        rights: args.rights,
        video: { fileName: video.name, sizeBytes: video.size },
        ...(transcripts.length
          ? { transcripts: transcripts.map((t) => ({ fileName: t.name, sizeBytes: t.size, ...(t.locale ? { locale: t.locale } : {}), ...(t.role ? { role: t.role } : {}) })) }
          : {}),
        target: args.workId
          ? { workId: args.workId, ...(args.insertAfterChapterId ? { insertAfterChapterId: args.insertAfterChapterId } : {}) }
          : { ...(args.workTitle ? { workTitle: args.workTitle } : {}) },
        ...(args.settings ? { settings: args.settings } : {}),
      },
      ctx.signal,
    );
    const sessionId = String(created.sessionId ?? '');
    const plan = (created.video ?? {}) as { partSize?: number; partCount?: number; parts?: Array<{ partNumber: number; url: string }> };
    const partSize = Number(plan.partSize ?? 0);
    const partCount = Number(plan.partCount ?? 0);
    if (!partSize || !partCount) throw new BridgeError('INTERNAL', 'The server returned no upload parts for the video.');
    const urls = new Map((plan.parts ?? []).map((p) => [p.partNumber, p.url]));

    const putOpts = { workId: '', files: [], callRemote: call, skipDuplicates: true, concurrency: 1, signal: ctx.signal } as UploadOptions;
    let uploaded = 0;
    for (let part = 1; part <= partCount; part++) {
      if (!urls.has(part)) {
        const wanted = Array.from({ length: Math.min(SIGN_BATCH, partCount - part + 1) }, (_, i) => part + i);
        const signed = await remoteData(call, 'pw_import_video_sign_parts', { sessionId, partNumbers: wanted }, ctx.signal);
        for (const p of (signed.parts ?? []) as Array<{ partNumber: number; url: string }>) urls.set(p.partNumber, p.url);
      }
      const url = urls.get(part);
      if (!url) throw new BridgeError('INTERNAL', `No upload URL for part ${part}.`);
      const offset = (part - 1) * partSize;
      const length = Math.min(partSize, video.size - offset);
      await putWithRetry(putOpts, `${video.name} part ${part}`, async () => ({ url, headers: {} }), () => readRange(video.abs, offset, length));
      uploaded += length;
      await ctx.progress?.(uploaded, totalBytes, `Uploading ${video.name} (part ${part}/${partCount})`);
    }

    const targets = (created.transcripts ?? []) as Array<{ transcriptId: string; uploadUrl: string; headers?: Record<string, string> }>;
    if (targets.length !== transcripts.length) throw new BridgeError('INTERNAL', 'The server returned a different number of transcript targets than files.');
    for (let i = 0; i < transcripts.length; i++) {
      const t = transcripts[i];
      await putWithRetry(putOpts, t.name, async () => ({ url: targets[i].uploadUrl, headers: targets[i].headers ?? {} }), () => fs.readFile(t.abs));
      uploaded += t.size;
      await ctx.progress?.(uploaded, totalBytes, `Uploaded ${t.name}`);
    }

    let status = await remoteData(call, 'pw_import_video_confirm', { sessionId, video: true, ...(targets.length ? { transcriptIds: targets.map((t) => t.transcriptId) } : {}) }, ctx.signal);
    const busy = (s: Record<string, unknown>) =>
      String(s.status) === 'probing' || ((s.transcripts ?? []) as Array<Record<string, unknown>>).some((t) => ['awaiting_upload', 'uploaded', 'parsing'].includes(String(t.status)));
    const deadline = Date.now() + args.waitSeconds * 1000;
    while (busy(status) && Date.now() < deadline) {
      await ctx.progress?.(uploaded, totalBytes, String(status.status) === 'probing' ? 'Checking the video…' : 'Reading the transcripts…');
      await new Promise((r) => setTimeout(r, 2000));
      status = await remoteData(call, 'pw_import_video_status', { sessionId }, ctx.signal);
    }

    const source = (status.source ?? {}) as Record<string, unknown>;
    const credits = status.analysisCredits !== undefined ? Number(status.analysisCredits) : undefined;
    const statusTranscripts = (status.transcripts ?? []) as Array<Record<string, unknown>>;
    let next = String(status.next ?? '');
    if (busy(status)) next = `Still checking after ${args.waitSeconds}s — look again with pw_import_video_status.`;
    else if (String(status.status) === 'ready') next = `Ready. The analysis costs ${credits ?? '?'} credit(s): ask the user, then call pw_import_video_analyze with confirmCost: true.`;
    const text = [
      `Video import ${sessionId}: ${video.name} (${container}), ${formatBytes(uploaded)} uploaded${source.durationMs ? `, ${Math.round(Number(source.durationMs) / 1000)} s` : ''}.`,
      ...statusTranscripts.map((t) => `- ${t.fileName}: ${t.status}${t.role ? `, ${t.role}` : ''}${t.locale ? `, ${t.locale}` : ''}${t.dialogueLines !== undefined ? `, ${t.dialogueLines} lines` : ''}`),
      next,
    ].join('\n');
    return {
      text,
      data: {
        sessionId,
        status: String(status.status ?? ''),
        video: { path: video.abs, container, sizeBytes: video.size },
        transcripts: transcripts.map((t, i) => ({
          path: t.abs,
          transcriptId: targets[i].transcriptId,
          status: String(statusTranscripts.find((x) => x.transcriptId === targets[i].transcriptId)?.status ?? ''),
        })),
        uploadedBytes: uploaded,
        ...(source.durationMs ? { durationMs: Number(source.durationMs) } : {}),
        ...(credits !== undefined ? { analysisCredits: credits } : {}),
        next,
      },
    };
  },
});
