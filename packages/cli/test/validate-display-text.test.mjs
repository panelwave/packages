/**
 * `panelwave validate` — text blocks and text panels (schema 1.22): the
 * bundled schema accepts `displayText` layers, the text panel sheet and
 * `Chapter.numbered`; an `audioAssetId` that names no audio item and a
 * `groundAssetId` that names no image item are errors, an unknown `styleRef`
 * and a `{…}` that is no placeholder are warnings. Run after `npm run build`
 * (npm test does).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { validateManifest, unknownDisplayPlaceholders } = require('../dist/schema.js');

const image = { id: 'img-1', category: 'image', variants: [{ src: 'a.jpg', w: 10, h: 10 }] };
const voice = { id: 'voice-1', category: 'audio', role: 'voiceover', variants: [{ src: 'a.mp3', locale: 'en-US' }] };

const manifest = ({ layers, variants, displayStyles = { chapter: { align: 'start' } }, displayStyle = { ink: '#111111' }, catalog = [image, voice], chapterExtra = {} }) => ({
  panelwave: { version: '1.22.0', schema: 'https://panelwave.org/schema/1.0/panelwave.schema.json' },
  meta: { id: 'w', title: { 'en-US': 'W' }, locales: ['en-US'], default_locale: 'en-US', characters: [] },
  assets: { catalog },
  settings: { typography: { display_style: displayStyle, displayStyles } },
  chapters: [
    {
      id: 'c',
      title: { 'en-US': 'C' },
      ...chapterExtra,
      panels: { p1: { layers, ...(variants ? { variants } : {}) } },
      graph: { entry: 'p1', edges: [] },
    },
  ],
});
const block = (extra = {}) => ({
  kind: 'displayText',
  id: 'text-1',
  z: 0,
  purpose: 'chapter',
  texts: { kicker: { 'en-US': 'Chapter {chapter.number}' }, title: { 'en-US': '{chapter.title}' } },
  ...extra,
});

test('accepts a text panel with a design of the sheet, a voice and the numbered flag', () => {
  const r = validateManifest(
    manifest({
      layers: [block({ styleRef: 'chapter', stripHeight: 1.2, audioAssetId: 'voice-1', style: { numberPlace: 'behind', roles: { title: { case: 'upper', wrap: 'fit' } } } })],
      chapterExtra: { numbered: false },
    }),
    '1.22.0'
  );
  assert.deepEqual(r.errors, []);
  assert.equal(r.valid, true);
  assert.equal(r.warnings.some((w) => w.includes('styleRef') || w.includes('placeholder')), false, JSON.stringify(r.warnings));
});

test('accepts a text block with a box over artwork and a ground image', () => {
  const r = validateManifest(
    manifest({
      layers: [
        { kind: 'image', id: 'bg', assetId: 'img-1', z: 0 },
        block({ id: 'text-2', z: 1, x: 100, y: 40, width: 1200, height: 260, style: { groundOpacity: 0, groundAssetId: 'img-1' } }),
      ],
    }),
    '1.22.0'
  );
  assert.deepEqual(r.errors, []);
});

test('rejects a voice that is not in the catalog or not audio', () => {
  let r = validateManifest(manifest({ layers: [block({ audioAssetId: 'voice-missing' })] }), '1.22.0');
  assert.equal(r.valid, false);
  const e = r.errors.find((x) => x.keyword === 'displayText');
  assert.ok(e, JSON.stringify(r.errors));
  assert.equal(e.path, '/chapters/0/panels/p1/layers/0/audioAssetId');
  assert.match(e.message, /unknown asset "voice-missing"/);
  r = validateManifest(manifest({ layers: [block({ audioAssetId: 'img-1' })] }), '1.22.0');
  assert.match(r.errors.find((x) => x.keyword === 'displayText').message, /must be an audio item/);
});

test('rejects a ground image that is not an image item, on the layer and in the sheet', () => {
  let r = validateManifest(manifest({ layers: [block({ style: { groundAssetId: 'voice-1' } })] }), '1.22.0');
  assert.equal(r.errors.find((x) => x.keyword === 'displayText').path, '/chapters/0/panels/p1/layers/0/style/groundAssetId');
  r = validateManifest(manifest({ layers: [block()], displayStyles: { quote: { groundAssetId: 'nope' } } }), '1.22.0');
  assert.equal(r.errors.find((x) => x.keyword === 'displayText').path, '/settings/typography/displayStyles/quote/groundAssetId');
  r = validateManifest(manifest({ layers: [block()], displayStyle: { groundAssetId: 'nope' } }), '1.22.0');
  assert.equal(r.errors.find((x) => x.keyword === 'displayText').path, '/settings/typography/display_style/groundAssetId');
});

test('warns about a styleRef that names no design of the sheet', () => {
  const r = validateManifest(manifest({ layers: [block({ styleRef: 'poster' })] }), '1.22.0');
  assert.equal(r.valid, true);
  assert.ok(r.warnings.some((w) => w.includes('/chapters/0/panels/p1/layers/0/styleRef') && w.includes('"poster"')), JSON.stringify(r.warnings));
});

test('warns about braces that are no placeholder, not about escaped ones', () => {
  const r = validateManifest(
    manifest({ layers: [block({ texts: { title: { 'en-US': '{chapter.name} and {chapter.number:words}', 'de-DE': 'Kapitel \\{1\\}' } } })] }),
    '1.22.0'
  );
  const w = r.warnings.filter((x) => x.includes('/texts/title/'));
  assert.equal(w.length, 1, JSON.stringify(r.warnings));
  assert.match(w[0], /\/texts\/title\/en-US: \{chapter\.name\}, \{chapter\.number:words\} are no placeholders/);
});

test('unknownDisplayPlaceholders knows the five placeholders and the escape', () => {
  assert.deepEqual(unknownDisplayPlaceholders('Chapter {chapter.number} · {chapter.number:roman} · {chapter.number:00}'), []);
  assert.deepEqual(unknownDisplayPlaceholders('{chapter.title} — {work.title}'), []);
  assert.deepEqual(unknownDisplayPlaceholders('\\{chapter.name}'), []);
  assert.deepEqual(unknownDisplayPlaceholders('{ chapter.title }'), ['{ chapter.title }']);
  assert.deepEqual(unknownDisplayPlaceholders('{}'), ['{}']);
});

test('checks text blocks inside panel variants', () => {
  const variants = [{ id: 'v1', when: { '==': [1, 1] }, overrides: { layers: [block({ audioAssetId: 'nope' })] } }];
  const r = validateManifest(manifest({ layers: [], variants }), '1.22.0');
  assert.equal(r.valid, false);
  assert.equal(r.errors.find((x) => x.keyword === 'displayText').path, '/chapters/0/panels/p1/variants/0/overrides/layers/0/audioAssetId');
});

test('the schema rejects a text block without texts, an unknown role, purpose or style field', () => {
  const noTexts = block();
  delete noTexts.texts;
  assert.equal(validateManifest(manifest({ layers: [noTexts] }), '1.22.0').valid, false);
  assert.equal(validateManifest(manifest({ layers: [block({ texts: {} })] }), '1.22.0').valid, false);
  assert.equal(validateManifest(manifest({ layers: [block({ texts: { heading: { 'en-US': 'X' } } })] }), '1.22.0').valid, false);
  assert.equal(validateManifest(manifest({ layers: [block({ purpose: 'poster' })] }), '1.22.0').valid, false);
  assert.equal(validateManifest(manifest({ layers: [block({ style: { sparkle: 1 } })] }), '1.22.0').valid, false);
  assert.equal(validateManifest(manifest({ layers: [block({ style: { roles: { title: { wrap: 'justify' } } } })] }), '1.22.0').valid, false);
  assert.equal(validateManifest(manifest({ layers: [block({ stripHeight: 4 })] }), '1.22.0').valid, false);
});

test('the schema accepts a role colour by name or as a hex colour, and x- extensions on styles', () => {
  const r = validateManifest(
    manifest({ layers: [block({ style: { 'x-note': 1, roles: { kicker: { color: 'accent' }, title: { color: '#FFFFFF', 'x-tag': 'a' } } } })] }),
    '1.22.0'
  );
  assert.deepEqual(r.errors, []);
  assert.equal(validateManifest(manifest({ layers: [block({ style: { roles: { title: { color: 'red' } } } })] }), '1.22.0').valid, false);
});
