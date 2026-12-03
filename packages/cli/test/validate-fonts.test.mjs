/**
 * `panelwave validate` — font catalog items (schema 1.17): the bundled schema
 * accepts them, and two items declaring the same family are an error. Run
 * after `npm run build` (npm test does).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { validateManifest } = require('../dist/schema.js');

const manifest = (fonts) => ({
  panelwave: { version: '1.17.0', schema: 'https://panelwave.org/schema/1.0/panelwave.schema.json' },
  meta: { id: 'w', title: { 'en-US': 'W' }, locales: ['en-US'], default_locale: 'en-US', characters: [] },
  assets: { base: { fontsBase: 'https://example.org/fonts/' }, catalog: fonts },
  chapters: [{ id: 'c', title: { 'en-US': 'C' }, panels: { p1: { layers: [] } }, graph: { entry: 'p1', edges: [] } }],
});
const font = (id, family) => ({ id, category: 'font', family, variants: [{ src: `${id}.woff2`, format: 'woff2' }] });

test('accepts font catalog items with distinct families', () => {
  const r = validateManifest(manifest([font('f1', 'Kalam'), font('f2', 'Kopfkino Hand')]), '1.17.0');
  assert.deepEqual(r.errors, []);
  assert.equal(r.valid, true);
});

test('rejects two font items with the same family, ignoring case', () => {
  const r = validateManifest(manifest([font('f1', 'Kalam'), font('f2', 'kalam')]), '1.17.0');
  assert.equal(r.valid, false);
  const e = r.errors.find((x) => x.keyword === 'font');
  assert.ok(e, JSON.stringify(r.errors));
  assert.equal(e.path, '/assets/catalog/1/family');
  assert.match(e.message, /already declared by \/assets\/catalog\/0/);
});

test('rejects an unsafe family name through the schema', () => {
  const r = validateManifest(manifest([font('f1', "Kalam', serif")]), '1.17.0');
  assert.equal(r.valid, false);
});
