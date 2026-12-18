/**
 * `panelwave validate` — bold and italic in balloon text (schema 1.21): marks
 * are plain text to the schema; an asterisk that could open or close a mark
 * but found no partner is a warning (players letter it as typed). Literal
 * asterisks by rule (inside a word, between symbols, lone and spaced, `\*`)
 * are not. Run after `npm run build` (npm test does).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { validateManifest, unpairedBalloonMarks } = require('../dist/schema.js');

const image = { id: 'img-1', category: 'image', variants: [{ src: 'a.jpg', w: 2048, h: 1152 }] };
const bubble = (id, text) => ({ id, text, shape: { x: 0.1, y: 0.1, w: 0.3, h: 0.2 } });

const manifest = ({ bubbles, variantBubbles } = {}) => ({
  panelwave: { version: '1.21.0', schema: 'https://panelwave.org/schema/1.0/panelwave.schema.json' },
  meta: { id: 'w', title: { 'en-US': 'W' }, locales: ['en-US', 'de-DE'], default_locale: 'en-US', characters: [] },
  assets: { catalog: [image] },
  chapters: [
    {
      id: 'c',
      title: { 'en-US': 'C' },
      panels: {
        p1: {
          layers: [{ kind: 'image', id: 'l1', assetId: 'img-1', z: 0 }],
          speechBubbles: bubbles ?? [
            bubble('b1', { 'en-US': 'Sister, **air** and *ink*!', 'de-DE': 'Schwesterherz, **Luft** und *Tusche*!' }),
          ],
          ...(variantBubbles
            ? { variants: [{ id: 'v1', condition: { '==': [1, 1] }, overrides: { speechBubbles: variantBubbles } }] }
            : {}),
        },
      },
      graph: { entry: 'p1', edges: [] },
    },
  ],
});

const markWarnings = (r) => r.warnings.filter((w) => w.includes('without a partner'));

test('balloon text with paired marks is valid and quiet', () => {
  const r = validateManifest(manifest(), '1.21.0');
  assert.equal(r.valid, true, JSON.stringify(r.errors));
  assert.deepEqual(markWarnings(r), []);
});

test('a mark without a partner warns with the bubble and locale path', () => {
  const r = validateManifest(
    manifest({ bubbles: [bubble('b1', { 'en-US': 'This is **important.', 'de-DE': 'Das ist **wichtig**.' })] }),
    '1.21.0'
  );
  assert.equal(r.valid, true, JSON.stringify(r.errors));
  const w = markWarnings(r);
  assert.equal(w.length, 1, JSON.stringify(r.warnings));
  assert.match(w[0], /^\/chapters\/0\/panels\/p1\/speechBubbles\/0\/text\/en-US: 2 asterisks without a partner/);
  assert.match(w[0], /write \\\* for a literal asterisk/);
});

test('literal asterisks by rule do not warn: inside words, between symbols, spaced, escaped', () => {
  const r = validateManifest(
    manifest({
      bubbles: [
        bubble('b1', { 'en-US': 'What the f*ck?! #@*! 5*3 = 15' }),
        bubble('b2', { 'en-US': 'A lone * star, a \\*sigh\\* and a \\\\ backslash.' }),
      ],
    }),
    '1.21.0'
  );
  assert.deepEqual(markWarnings(r), []);
});

test('bubbles inside panel variants are checked too', () => {
  const r = validateManifest(manifest({ variantBubbles: [bubble('b1', { 'en-US': 'Not *yet' })] }), '1.21.0');
  const w = markWarnings(r);
  assert.equal(w.length, 1, JSON.stringify(r.warnings));
  assert.match(w[0], /^\/chapters\/0\/panels\/p1\/variants\/0\/overrides\/speechBubbles\/0\/text\/en-US: an asterisk without a partner letters as typed/);
});

test('unpairedBalloonMarks mirrors the player pairing', () => {
  assert.equal(unpairedBalloonMarks('**bold** and *italic*'), 0);
  assert.equal(unpairedBalloonMarks('***both***'), 0);
  assert.equal(unpairedBalloonMarks('**bold *nested* text**'), 0);
  assert.equal(unpairedBalloonMarks('*line\nbreak*'), 0);
  assert.equal(unpairedBalloonMarks('**half*'), 1);
  assert.equal(unpairedBalloonMarks('*open'), 1);
  assert.equal(unpairedBalloonMarks('close*'), 1);
  assert.equal(unpairedBalloonMarks('#@*! and f*ck and * alone'), 0);
  assert.equal(unpairedBalloonMarks('\\*escaped\\*'), 0);
  assert.equal(unpairedBalloonMarks(''), 0);
});
