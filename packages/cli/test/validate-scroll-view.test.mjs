/**
 * `panelwave validate` — vertical scroll view (schema 1.20): the bundled
 * schema accepts FormatPreset.scrollView / scrollGap / startView,
 * PanelFormatView.scrollGapBefore and the view_change event; out-of-range
 * values are errors; presets the players ignore are warnings. Run after
 * `npm run build` (npm test does).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { validateManifest } = require('../dist/schema.js');

const image = { id: 'img-1', category: 'image', variants: [{ src: 'a.jpg', w: 2048, h: 1152 }] };

const manifest = ({ presets, formatViews, events = ['panel_view', 'view_change'] } = {}) => ({
  panelwave: { version: '1.20.0', schema: 'https://panelwave.org/schema/1.0/panelwave.schema.json' },
  meta: { id: 'w', title: { 'en-US': 'W' }, locales: ['en-US'], default_locale: 'en-US', characters: [] },
  assets: { catalog: [image] },
  settings: {
    outputPresets: presets ?? {
      'mobile-portrait': { panelView: true, pageView: true, scrollView: true, scrollGap: 0.05, startView: 'ask' },
      'tablet-portrait': { scrollView: true, startView: 'scroll' },
    },
  },
  tracking: { enabled: true, eventWhitelist: events },
  chapters: [
    {
      id: 'c',
      title: { 'en-US': 'C' },
      panels: {
        p1: {
          layers: [{ kind: 'image', id: 'l1', assetId: 'img-1', z: 0 }],
          formatViews: formatViews ?? {
            'mobile-portrait': { minimalFocusRect: { x: 0.2, y: 0, w: 0.6, h: 1 }, scrollGapBefore: 0.6 },
          },
        },
      },
      graph: { entry: 'p1', edges: [] },
    },
  ],
});

test('accepts the scroll view presets, a per-panel gap and the view_change event', () => {
  const r = validateManifest(manifest(), '1.20.0');
  assert.deepEqual(r.errors, []);
  assert.equal(r.valid, true);
  assert.equal(r.warnings.some((w) => w.includes('scroll')), false, JSON.stringify(r.warnings));
});

test('rejects a scrollGap above 0.5 and a scrollGapBefore above 2', () => {
  const r1 = validateManifest(manifest({ presets: { 'mobile-portrait': { scrollView: true, scrollGap: 0.6 } } }), '1.20.0');
  assert.equal(r1.valid, false);
  assert.ok(r1.errors.some((e) => e.path === '/settings/outputPresets/mobile-portrait/scrollGap'), JSON.stringify(r1.errors));
  const r2 = validateManifest(manifest({ formatViews: { 'mobile-portrait': { scrollGapBefore: 2.5 } } }), '1.20.0');
  assert.equal(r2.valid, false);
});

test('rejects an unknown startView', () => {
  const r = validateManifest(manifest({ presets: { 'mobile-portrait': { scrollView: true, startView: 'webtoon' } } }), '1.20.0');
  assert.equal(r.valid, false);
  assert.ok(r.errors.some((e) => e.path === '/settings/outputPresets/mobile-portrait/startView'), JSON.stringify(r.errors));
});

test('warns about scrollView on a format players ignore', () => {
  const r = validateManifest(manifest({ presets: { 'mobile-portrait': { scrollView: true }, 'flex-landscape': { scrollView: true } } }), '1.20.0');
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => w.startsWith('/settings/outputPresets/flex-landscape/scrollView')), JSON.stringify(r.warnings));
});

test('warns about scrollGap / startView without scrollView, and a gap that is never read', () => {
  const r = validateManifest(manifest({ presets: { 'mobile-portrait': { scrollGap: 0.1, startView: 'scroll' } } }), '1.20.0');
  assert.deepEqual(r.errors, []);
  assert.ok(r.warnings.some((w) => w.includes('have no effect without scrollView')), JSON.stringify(r.warnings));
  assert.ok(r.warnings.some((w) => w.includes('scrollGapBefore on a format that offers no vertical scroll view')), JSON.stringify(r.warnings));
});

test('a phone entry counts when only tablets offer scroll view (tablets fall back to it)', () => {
  const r = validateManifest(manifest({ presets: { 'tablet-portrait': { scrollView: true } } }), '1.20.0');
  assert.deepEqual(r.errors, []);
  assert.equal(r.warnings.some((w) => w.includes('scrollGapBefore')), false, JSON.stringify(r.warnings));
});

test('accepts the balloon size settings and rejects an unknown size', () => {
  const ok = manifest();
  ok.settings.ui = { balloonSizeDefault: 'extra-large', showBalloonSizeToggle: false };
  const r1 = validateManifest(ok, '1.20.0');
  assert.deepEqual(r1.errors, []);
  assert.equal(r1.valid, true);
  const bad = manifest();
  bad.settings.ui = { balloonSizeDefault: 'huge' };
  const r2 = validateManifest(bad, '1.20.0');
  assert.equal(r2.valid, false);
  assert.ok(r2.errors.some((e) => e.path === '/settings/ui/balloonSizeDefault'), JSON.stringify(r2.errors));
});
