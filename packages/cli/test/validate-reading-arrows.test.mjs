/**
 * `panelwave validate` — reading arrows (schema 1.23): the bundled schema
 * accepts `Page.readingArrows` and `settings.typography.reading_arrow_style`
 * and rejects values outside their limits. Run after `npm run build`
 * (npm test does).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { validateManifest } = require('../dist/schema.js');

const VERSION = '1.23.0';

const manifest = ({ arrows, style } = {}) => ({
  panelwave: { version: VERSION, schema: 'https://panelwave.org/schema/1.0/panelwave.schema.json' },
  meta: { id: 'w', title: { 'en-US': 'W' }, locales: ['en-US'], default_locale: 'en-US', characters: [] },
  ...(style === undefined ? {} : { settings: { typography: { reading_arrow_style: style } } }),
  chapters: [
    {
      id: 'c',
      title: { 'en-US': 'C' },
      panels: { p1: { layers: [] }, p2: { layers: [] }, p3: { layers: [] } },
      pages: [
        {
          id: 'pg-1',
          layout: {
            format: 'a4-portrait',
            placements: [
              { panelId: 'p1', x: 0.05, y: 0.05, w: 0.44, h: 0.44 },
              { panelId: 'p2', x: 0.05, y: 0.51, w: 0.44, h: 0.44 },
              { panelId: 'p3', x: 0.51, y: 0.05, w: 0.44, h: 0.9 },
            ],
          },
          readingOrder: ['p1', 'p2', 'p3'],
          ...(arrows === undefined ? {} : { readingArrows: arrows }),
        },
      ],
      graph: { entry: 'p1', edges: [{ from: 'p1', to: 'p2' }, { from: 'p2', to: 'p3' }] },
    },
  ],
});

const valid = (parts) => {
  const r = validateManifest(manifest(parts), VERSION);
  assert.deepEqual(r.errors, []);
  assert.equal(r.valid, true);
};
const invalid = (parts, label) => {
  const r = validateManifest(manifest(parts), VERSION);
  assert.equal(r.valid, false, label);
  // The arrow part is what is wrong, not the rest of the manifest.
  assert.ok(r.errors.every((e) => /readingArrows|reading_arrow_style/.test(e.path)), `${label}: ${JSON.stringify(r.errors)}`);
};

test('accepts arrows on a page, plain and adjusted, and a work style', () => {
  valid({
    arrows: [{ from: 'p1' }, { from: 'p2', offset: [0.02, -0.01], angle: -45, scale: 1.25 }],
    style: { shape: 'chevron', line: 'hand-drawn', size: 4, color: '#ffffff', outlineColor: '#000', outlineWidth: 1.5 },
  });
});

test('accepts an empty list, an empty style and extension fields', () => {
  valid({ arrows: [], style: {} });
  valid({ arrows: [{ from: 'p1', 'x-note': 'by hand' }], style: { 'x-origin': 'import' } });
});

test('rejects an arrow without a source panel or with an unknown key', () => {
  invalid({ arrows: [{}] }, 'no from');
  invalid({ arrows: [{ from: 'p1', to: 'p3' }] }, 'a stored target');
  invalid({ arrows: [{ from: 'p1', color: '#ff0000' }] }, 'a colour of its own');
});

test('rejects offsets, angles and scales outside their limits', () => {
  invalid({ arrows: [{ from: 'p1', offset: [0.1] }] }, 'one offset');
  invalid({ arrows: [{ from: 'p1', offset: [0.1, 0.1, 0.1] }] }, 'three offsets');
  invalid({ arrows: [{ from: 'p1', offset: [2, 0] }] }, 'offset 2');
  invalid({ arrows: [{ from: 'p1', angle: 200 }] }, 'angle 200');
  invalid({ arrows: [{ from: 'p1', scale: 0.2 }] }, 'scale 0.2');
  invalid({ arrows: [{ from: 'p1', scale: 3.5 }] }, 'scale 3.5');
});

test('accepts 100 arrows on a page and rejects 101', () => {
  const many = (n) => Array.from({ length: n }, (_, i) => ({ from: `p${i + 1}` }));
  valid({ arrows: many(100) });
  invalid({ arrows: many(101) }, '101 arrows');
});

test('rejects a style with an unknown shape, line, key or an impossible size', () => {
  invalid({ style: { shape: 'star' } }, 'shape');
  invalid({ style: { line: 'dotted' } }, 'line');
  invalid({ style: { size: 0 } }, 'size 0');
  invalid({ style: { size: 11 } }, 'size 11');
  invalid({ style: { outlineWidth: -1 } }, 'outline -1');
  invalid({ style: { color: 'white' } }, 'colour name');
  invalid({ style: { glow: true } }, 'unknown key');
});
