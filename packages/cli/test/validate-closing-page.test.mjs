/**
 * `panelwave validate` — closing page (schema 1.24): the bundled schema
 * accepts the top-level `closing` block and the tracking events
 * `closing_view` / `closing_action`, and rejects unsafe addresses and values
 * outside their limits. Run after `npm run build` (npm test does).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { validateManifest } = require('../dist/schema.js');

const VERSION = '1.24.0';
const L = (text) => ({ 'en-US': text });

const manifest = ({ closing, events } = {}) => ({
  panelwave: { version: VERSION, schema: 'https://panelwave.org/schema/1.0/panelwave.schema.json' },
  meta: { id: 'w', title: L('W'), locales: ['en-US'], default_locale: 'en-US', characters: [] },
  ...(events === undefined ? {} : { tracking: { eventWhitelist: events } }),
  ...(closing === undefined ? {} : { closing }),
  chapters: [
    {
      id: 'c',
      title: L('C'),
      panels: { p1: { layers: [] } },
      pages: [],
      graph: { entry: 'p1', edges: [] },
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
  // The closing part is what is wrong, not the rest of the manifest.
  assert.ok(r.errors.every((e) => /closing|tracking/.test(e.path)), `${label}: ${JSON.stringify(r.errors)}`);
};

const full = () => ({
  headline: L('Did you enjoy it?'),
  body: L('This work is free.\nSupport it with an amount of your choice.'),
  support: {
    mode: 'link',
    url: 'https://buy.stripe.com/test_x',
    button: L('Support'),
    note: L('Payment through Stripe.'),
    currency: 'EUR',
    amounts: [3, 6, 12],
    suggested: 6,
    min: 2,
    max: 500,
    tiers: [
      { from: 0, title: L('Any amount'), perks: [{ text: L('Lasting access') }] },
      {
        from: 6,
        url: 'https://buy.stripe.com/test_y',
        perks: [
          { text: L('The edition with sound'), state: 'in_production', expected: L('Spring 2027'), productId: 'sound-edition' },
        ],
      },
    ],
  },
  share: { headline: L('Pass it on'), text: L('Read it free:'), targets: ['native', 'copy', 'email'] },
  newsletter: { mode: 'link', url: 'https://example.org/newsletter' },
  feedback: { mode: 'link', url: 'mailto:feedback@example.org', rating: 'stars' },
  links: [{ label: L('Website'), url: 'https://example.org' }],
  madeWith: { show: true, text: L('Build your own.') },
});

test('accepts a full closing block in link mode and the new tracking events', () => {
  valid({ closing: full(), events: ['work_complete', 'closing_view', 'closing_action'] });
});

test('accepts an empty block, madeWith alone, extension fields and form modes with consent', () => {
  valid({ closing: {} });
  valid({ closing: { madeWith: { show: false } } });
  valid({ closing: { ...full(), 'x-editor': { open: true }, support: { ...full().support, 'x-note': 'by hand' } } });
  valid({
    closing: {
      newsletter: { mode: 'form', consent: L('I agree to the PanelWave newsletter.'), privacyUrl: 'https://panelwave.org/privacy' },
      feedback: { mode: 'form', rating: 'none' },
      support: { mode: 'checkout', currency: 'EUR', amounts: [2, 6], min: 1, max: 500 },
    },
  });
});

test('rejects addresses that are not https (feedback: https or mailto)', () => {
  invalid({ closing: { support: { url: 'javascript:alert(1)' } } }, 'javascript:');
  invalid({ closing: { support: { url: 'http://example.org/pay' } } }, 'http:');
  invalid({ closing: { links: [{ label: L('x'), url: 'data:text/html,hi' }] } }, 'data:');
  invalid({ closing: { support: { url: 'mailto:a@example.org' } } }, 'mailto for support');
  invalid({ closing: { feedback: { url: 'javascript:void(0)' } } }, 'javascript: feedback');
  invalid({ closing: { support: { tiers: [{ from: 0, url: 'ftp://example.org' }] } } }, 'ftp step');
});

test('rejects a newsletter form without consent or privacy address', () => {
  invalid({ closing: { newsletter: { mode: 'form' } } }, 'no consent');
  invalid({ closing: { newsletter: { mode: 'form', consent: L('ok') } } }, 'no privacyUrl');
});

test('rejects values outside their limits', () => {
  invalid({ closing: { support: { tiers: [0, 1, 2, 3, 4].map((from) => ({ from })) } } }, '5 steps');
  invalid({ closing: { support: { tiers: [{ from: 0, perks: Array(7).fill({ text: L('x') }) }] } } }, '7 perks');
  invalid({ closing: { support: { amounts: [1, 2, 3, 4, 5, 6, 7] } } }, '7 amounts');
  invalid({ closing: { support: { amounts: [0] } } }, 'amount 0');
  invalid({ closing: { support: { min: -1 } } }, 'negative min');
  invalid({ closing: { support: { tiers: [{ from: -1 }] } } }, 'negative from');
  invalid({ closing: { support: { currency: 'eur' } } }, 'lower-case currency');
  invalid({ closing: { links: Array(5).fill({ label: L('x'), url: 'https://example.org' }) } }, '5 links');
});

test('rejects unknown keys, modes, targets and missing required fields', () => {
  invalid({ closing: { donate: true } }, 'unknown key');
  invalid({ closing: { support: { mode: 'donation' } } }, 'unknown mode');
  invalid({ closing: { share: { targets: ['myspace'] } } }, 'unknown target');
  invalid({ closing: { share: { targets: [] } } }, 'empty targets');
  invalid({ closing: { support: { tiers: [{ title: L('x') }] } } }, 'step without from');
  invalid({ closing: { support: { tiers: [{ from: 0, perks: [{ state: 'available' }] }] } } }, 'perk without text');
  invalid({ closing: { support: { tiers: [{ from: 0, perks: [{ text: L('x'), state: 'soon' }] }] } } }, 'unknown perk state');
  invalid({ closing: { links: [{ url: 'https://example.org' }] } }, 'link without label');
  invalid({ closing: { headline: 'not localized' } }, 'plain-string headline');
  invalid({ events: ['closing_click'] }, 'unknown event');
});
