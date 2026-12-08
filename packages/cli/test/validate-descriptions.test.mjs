/**
 * `panelwave validate` — spoken panel descriptions (schema 1.19): the bundled
 * schema accepts `accessibility.audioAssetId`, the audio role `description`
 * and the reader's toggle fields; an `audioAssetId` that names no audio item
 * is an error, a wrong role or a missing alt a warning. Run after
 * `npm run build` (npm test does).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { validateManifest } = require('../dist/schema.js');

const image = { id: 'img-1', category: 'image', variants: [{ src: 'a.jpg', w: 10, h: 10 }] };
const spoken = (role = 'description') => ({
  id: 'voice-panel:p1', category: 'audio', role,
  variants: [{ src: 'desc.en-US.mp3', locale: 'en-US' }, { src: 'desc.de-DE.mp3', locale: 'de-DE' }],
});

const manifest = ({ accessibility, catalog = [image, spoken()] }) => ({
  panelwave: { version: '1.19.0', schema: 'https://panelwave.org/schema/1.0/panelwave.schema.json' },
  meta: { id: 'w', title: { 'en-US': 'W' }, locales: ['en-US', 'de-DE'], default_locale: 'en-US', characters: [] },
  assets: { catalog },
  settings: { ui: { descriptionsDefault: true } },
  ui: { controls: { showDescriptionsToggle: true } },
  chapters: [
    {
      id: 'c',
      title: { 'en-US': 'C' },
      panels: { p1: { layers: [{ kind: 'image', id: 'l1', assetId: 'img-1', z: 0 }], ...(accessibility ? { accessibility } : {}) } },
      graph: { entry: 'p1', edges: [] },
    },
  ],
});
const alt = { 'en-US': 'A rainy street at night.', 'de-DE': 'Eine verregnete Straße bei Nacht.' };

test('accepts a panel with a spoken description and the reader toggle fields', () => {
  const r = validateManifest(manifest({ accessibility: { alt, audioAssetId: 'voice-panel:p1' } }), '1.19.0');
  assert.deepEqual(r.errors, []);
  assert.equal(r.valid, true);
  assert.equal(r.warnings.some((w) => w.includes('accessibility')), false);
});

test('accepts a description without a voice', () => {
  const r = validateManifest(manifest({ accessibility: { alt } }), '1.19.0');
  assert.deepEqual(r.errors, []);
});

test('rejects an audioAssetId that is not in the catalog', () => {
  const r = validateManifest(manifest({ accessibility: { alt, audioAssetId: 'voice-panel:missing' } }), '1.19.0');
  assert.equal(r.valid, false);
  const e = r.errors.find((x) => x.keyword === 'description');
  assert.ok(e, JSON.stringify(r.errors));
  assert.equal(e.path, '/chapters/0/panels/p1/accessibility/audioAssetId');
});

test('rejects an audioAssetId that names an image', () => {
  const r = validateManifest(manifest({ accessibility: { alt, audioAssetId: 'img-1' } }), '1.19.0');
  assert.equal(r.valid, false);
  assert.match(r.errors.find((x) => x.keyword === 'description').message, /must be an audio item/);
});

test('warns about a spoken description of another role, and one without alt', () => {
  const r = validateManifest(manifest({ accessibility: { audioAssetId: 'voice-panel:p1' }, catalog: [image, spoken('voiceover')] }), '1.19.0');
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => w.includes('role "voiceover"')), JSON.stringify(r.warnings));
  assert.ok(r.warnings.some((w) => w.includes('without alt text')), JSON.stringify(r.warnings));
});

test('rejects editor-only fields in accessibility (the schema is closed)', () => {
  const r = validateManifest(manifest({ accessibility: { alt, audioAssetId: 'voice-panel:p1', suggested: true } }), '1.19.0');
  assert.equal(r.valid, false);
});
