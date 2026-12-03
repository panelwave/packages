/**
 * `panelwave validate` — sound effects (schema 1.18): the bundled schema
 * accepts `sfx` layers and the SFX style sheet; an `assetId` that names no
 * audio item is an error, an unknown `styleRef` a warning. Run after
 * `npm run build` (npm test does).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { validateManifest } = require('../dist/schema.js');

const image = { id: 'img-1', category: 'image', variants: [{ src: 'a.jpg', w: 10, h: 10 }] };
const sound = { id: 'aud-1', category: 'audio', role: 'sfx', variants: [{ src: 'a.m4a' }] };

const manifest = ({ layers, variants, sfxStyles = { impact: { fill: '#FFD400' } }, catalog = [image, sound] }) => ({
  panelwave: { version: '1.18.0', schema: 'https://panelwave.org/schema/1.0/panelwave.schema.json' },
  meta: { id: 'w', title: { 'en-US': 'W' }, locales: ['en-US'], default_locale: 'en-US', characters: [] },
  assets: { catalog },
  settings: { typography: { sfx_style: { strokeWidth: 0.07 }, sfxStyles } },
  chapters: [
    {
      id: 'c',
      title: { 'en-US': 'C' },
      panels: { p1: { layers, ...(variants ? { variants } : {}) } },
      graph: { entry: 'p1', edges: [] },
    },
  ],
});
const sfx = (extra = {}) => ({ kind: 'sfx', id: 'sfx-1', z: 2, text: { 'en-US': 'BOOM' }, x: 10, y: 10, width: 300, height: 120, ...extra });

test('accepts a sound effect with a style of the sheet and an audio asset', () => {
  const r = validateManifest(manifest({ layers: [sfx({ styleRef: 'impact', assetId: 'aud-1', showAtMs: 300, soundOffsetMs: -60, rotation: -12 })] }), '1.18.0');
  assert.deepEqual(r.errors, []);
  assert.equal(r.valid, true);
  assert.equal(r.warnings.some((w) => w.includes('styleRef')), false);
});

test('accepts a silent sound effect without style', () => {
  const r = validateManifest(manifest({ layers: [sfx()] }), '1.18.0');
  assert.deepEqual(r.errors, []);
});

test('rejects a sound effect whose assetId is not in the catalog', () => {
  const r = validateManifest(manifest({ layers: [sfx({ assetId: 'aud-missing' })] }), '1.18.0');
  assert.equal(r.valid, false);
  const e = r.errors.find((x) => x.keyword === 'sfx');
  assert.ok(e, JSON.stringify(r.errors));
  assert.equal(e.path, '/chapters/0/panels/p1/layers/0/assetId');
  assert.match(e.message, /unknown asset "aud-missing"/);
});

test('rejects a sound effect whose assetId names an image', () => {
  const r = validateManifest(manifest({ layers: [sfx({ assetId: 'img-1' })] }), '1.18.0');
  assert.equal(r.valid, false);
  assert.match(r.errors.find((x) => x.keyword === 'sfx').message, /must be an audio item/);
});

test('warns about a styleRef that names no style of the sheet', () => {
  const r = validateManifest(manifest({ layers: [sfx({ styleRef: 'thunder' })] }), '1.18.0');
  assert.equal(r.valid, true);
  assert.ok(r.warnings.some((w) => w.includes('/chapters/0/panels/p1/layers/0/styleRef') && w.includes('"thunder"')), JSON.stringify(r.warnings));
});

test('checks sound effects inside panel variants', () => {
  const variants = [{ id: 'v1', when: { '==': [1, 1] }, overrides: { layers: [sfx({ assetId: 'nope' })] } }];
  const r = validateManifest(manifest({ layers: [], variants }), '1.18.0');
  assert.equal(r.valid, false);
  assert.equal(r.errors.find((x) => x.keyword === 'sfx').path, '/chapters/0/panels/p1/variants/0/overrides/layers/0/assetId');
});

test('rejects a sound effect without text and an unknown style field through the schema', () => {
  const noText = sfx();
  delete noText.text;
  assert.equal(validateManifest(manifest({ layers: [noText] }), '1.18.0').valid, false);
  assert.equal(validateManifest(manifest({ layers: [sfx({ style: { sparkle: 1 } })] }), '1.18.0').valid, false);
});
