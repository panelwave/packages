import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { importVideo, sniffVideoContainer } from '../src/import-video';
import type { LocalToolContext, RemoteCaller, RemoteResult } from '../src/tool';
import { MockS3 } from './helpers/fake-gateway';

const MiB = 1024 * 1024;
const SID = '939f23e8-03d7-4e56-ae84-bd7cae9dbaa8';
const RIGHTS = { basis: 'cc', licence: 'CC-BY-3.0', peopleConsent: true };

let root: string;
let s3: MockS3;

/** MP4 head: a 24-byte ftyp box. */
function mp4(bytes: number): Buffer {
  const head = Buffer.alloc(24);
  head.writeUInt32BE(24, 0);
  head.write('ftypisom', 4, 'latin1');
  return Buffer.concat([head, Buffer.alloc(Math.max(0, bytes - 24), 7)]);
}

/**
 * Stand-in for the hosted video-import tools: create plans 8 MiB parts and
 * signs only the first `firstParts`; confirm/status report "probing" and
 * transcripts "parsing" until `probePolls` status calls have passed.
 */
class FakeVideoGateway {
  calls: Array<{ name: string; args: Record<string, any> }> = []; // eslint-disable-line @typescript-eslint/no-explicit-any
  firstParts = 100;
  probePolls = 1;
  private polls = 0;
  private transcriptIds: string[] = [];

  constructor(private readonly s3: MockS3) {}

  private ok(data: Record<string, unknown>): RemoteResult {
    return { content: [{ type: 'text', text: 'ok' }], structuredContent: data };
  }

  private session(): Record<string, unknown> {
    const done = this.polls >= this.probePolls;
    return {
      sessionId: SID,
      status: done ? 'ready' : 'probing',
      source: done ? { fileName: 'film.mp4', durationMs: 125_000 } : { fileName: 'film.mp4' },
      transcripts: this.transcriptIds.map((id) => ({ transcriptId: id, fileName: `${id}.srt`, status: done ? 'parsed' : 'parsing', role: 'primary', locale: 'en', dialogueLines: 12 })),
      analysisCredits: done ? 6 : undefined,
      next: '',
    };
  }

  call: RemoteCaller = async (name, args) => {
    this.calls.push({ name, args });
    if (name === 'pw_import_video_create') {
      const size = Number((args.video as { sizeBytes: number }).sizeBytes);
      const partCount = Math.ceil(size / (8 * MiB));
      const signed = Math.min(partCount, this.firstParts);
      this.transcriptIds = ((args.transcripts ?? []) as unknown[]).map((_, i) => `t${i}`);
      return this.ok({
        sessionId: SID,
        video: { method: 'PUT', partSize: 8 * MiB, partCount, parts: Array.from({ length: signed }, (_, i) => ({ partNumber: i + 1, url: `${this.s3.base}/video/${i + 1}` })), morePartsToSign: partCount > signed },
        transcripts: this.transcriptIds.map((id) => ({ fileName: `${id}.srt`, transcriptId: id, method: 'PUT', uploadUrl: `${this.s3.base}/t/${id}`, headers: { 'Content-Type': 'application/octet-stream' } })),
      });
    }
    if (name === 'pw_import_video_sign_parts') {
      return this.ok({ parts: (args.partNumbers as number[]).map((n) => ({ partNumber: n, url: `${this.s3.base}/video/${n}` })) });
    }
    if (name === 'pw_import_video_confirm') return this.ok(this.session());
    if (name === 'pw_import_video_status') {
      this.polls++;
      return this.ok(this.session());
    }
    return { isError: true, content: [{ type: 'text', text: 'unknown' }], structuredContent: { code: 'NOT_FOUND', message: name } };
  };
}

function write(rel: string, bytes: Buffer): string {
  const abs = path.join(root, rel);
  fs.writeFileSync(abs, bytes);
  return abs;
}

function ctx(gw: FakeVideoGateway): LocalToolContext {
  return { allowedDirs: [root], callRemote: gw.call };
}

beforeAll(async () => {
  s3 = new MockS3();
  await s3.start();
});
afterAll(async () => {
  await s3.stop();
});
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-import-video-'));
  s3.requests = [];
  s3.objects.clear();
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

describe('sniffVideoContainer', () => {
  it('reads the container from the bytes', () => {
    expect(sniffVideoContainer(mp4(64))).toBe('mp4');
    const mov = mp4(64);
    mov.write('qt  ', 8, 'latin1');
    expect(sniffVideoContainer(mov)).toBe('mov');
    expect(sniffVideoContainer(Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0, 0]))).toBe('matroska');
    expect(sniffVideoContainer(Buffer.from('RIFF\0\0\0\0AVI LIST', 'latin1'))).toBe('avi');
    const ts = Buffer.alloc(400);
    ts[0] = ts[188] = ts[376] = 0x47;
    expect(sniffVideoContainer(ts)).toBe('mpeg-ts');
    expect(sniffVideoContainer(Buffer.from('%PDF-1.7'))).toBeNull();
  });
});

describe('pw_local_import_video', () => {
  it('uploads the video in parts and the transcripts, waits for the check and returns the cost', async () => {
    const gw = new FakeVideoGateway(s3);
    gw.probePolls = 2;
    const film = write('film.mp4', mp4(17 * MiB));
    const srt = write('film.en.srt', Buffer.from('1\n00:00:01,000 --> 00:00:02,000\nHello.\n'));
    const r = await importVideo.call({ path: film, transcripts: [{ path: srt, locale: 'en', role: 'primary' }], rights: RIGHTS, workTitle: 'Film', settings: { transcriptMode: 'cues-only' } }, ctx(gw));
    expect(r.isError).toBeUndefined();
    const out = r.structuredContent as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

    const create = gw.calls.find((c) => c.name === 'pw_import_video_create')!.args;
    expect(create).toMatchObject({
      rights: RIGHTS,
      video: { fileName: 'film.mp4', sizeBytes: 17 * MiB },
      transcripts: [{ fileName: 'film.en.srt', locale: 'en', role: 'primary' }],
      target: { workTitle: 'Film' },
      settings: { transcriptMode: 'cues-only' },
    });
    expect(s3.puts('/video/').map((p) => p.bytes)).toEqual([8 * MiB, 8 * MiB, MiB]);
    expect(s3.puts('/video/')[0].headers['content-type']).toBeUndefined();
    expect(s3.objects.get('/t/t0')?.length).toBe(fs.statSync(srt).size);
    expect(gw.calls.find((c) => c.name === 'pw_import_video_confirm')!.args).toEqual({ sessionId: SID, video: true, transcriptIds: ['t0'] });
    expect(gw.calls.filter((c) => c.name === 'pw_import_video_status')).toHaveLength(2);
    expect(gw.calls.some((c) => c.name === 'pw_import_video_analyze')).toBe(false);
    expect(out).toMatchObject({ sessionId: SID, status: 'ready', analysisCredits: 6, durationMs: 125_000, video: { container: 'mp4' }, transcripts: [{ transcriptId: 't0', status: 'parsed' }] });
    expect(String(out.next)).toMatch(/confirmCost/);
  });

  it('signs the parts the create call left out', async () => {
    const gw = new FakeVideoGateway(s3);
    gw.firstParts = 1;
    const film = write('film.mp4', mp4(20 * MiB));
    const r = await importVideo.call({ path: film, rights: RIGHTS }, ctx(gw));
    expect(r.isError).toBeUndefined();
    expect(gw.calls.find((c) => c.name === 'pw_import_video_sign_parts')!.args).toEqual({ sessionId: SID, partNumbers: [2, 3] });
    expect(s3.puts('/video/')).toHaveLength(3);
  });

  it('refuses non-video files, PDF screenplays and a missing consent', async () => {
    const gw = new FakeVideoGateway(s3);
    const notVideo = write('notes.txt', Buffer.from('hello'));
    expect((await importVideo.call({ path: notVideo, rights: RIGHTS }, ctx(gw))).content[0].text).toMatch(/not a video file/);
    const film = write('film.mp4', mp4(1024));
    const pdf = write('script.pdf', Buffer.from('%PDF-1.7'));
    expect((await importVideo.call({ path: film, rights: RIGHTS, transcripts: [{ path: pdf }] }, ctx(gw))).content[0].text).toMatch(/CMS import wizard/);
    const noConsent = await importVideo.call({ path: film, rights: { basis: 'own', peopleConsent: false } }, ctx(gw));
    expect(noConsent.isError).toBe(true);
    expect(gw.calls).toHaveLength(0);
  });
});
