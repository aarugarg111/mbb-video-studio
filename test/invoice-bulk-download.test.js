import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS } from '../screens/index.js';

/* The Invoice Bulk Download dialog, COPIED from the wholesale demo at 2:12.
 * The sales list already had Bulk Actions and a Bulk Download inside it; the
 * menu item led nowhere. */

const SHOP = {
  business: { name: 'ROYAL WHOLESALE MART' },
  party: { name: 'Chetan' },
  sales: { automated: true },
  items: [{ name: 'PARLE-G BISCUITS', rate: 480, qty: 4, gst: 12, unit: 'BOX' }]
};
const page = state => SCREENS['mbb-desktop-sales-list'].render(SHOP, state ?? {});

test('the dialog is shut until Bulk Download is chosen', () => {
  assert.equal(page().includes('Invoice Bulk Download'), false);
  assert.match(page({ downloading: 1 }), /Invoice Bulk Download/);
});

test('choosing Bulk Download shuts the menu it was in', () => {
  const { tapEffects } = SCREENS['mbb-desktop-sales-list'];
  assert.deepEqual(tapEffects['bulk-download'], { bulk: 0, downloading: 1 });
});

test('the range and the party share a panel; the e-mail does not', () => {
  const html = page({ downloading: 1 });
  const panel = /<div class="bdl-panel">([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/.exec(html);
  assert.ok(panel, 'the two fields sit in a panel');
  assert.match(panel[1], /Select Date Range/);
  assert.match(panel[1], /Select Party \(Optional\)/);
  assert.equal(panel[1].includes('Enter Your Email'), false);
});

test('the party is the recipe’s own, so the dialog cannot name a stranger', () => {
  assert.match(page({ downloading: 1 }), /Chetan/);
});

test('Send to CA is there, unticked', () => {
  const html = page({ downloading: 1 });
  assert.match(html, /Send to CA/);
  assert.equal(/tickbox on[^>]*>[\s\S]{0,40}Send to CA/.test(html), false);
});

test('the count is the rows this screen has ticked, not a number written down', () => {
  assert.match(page({ downloading: 1 }), /0 Invoice\(s\) Selected/);
  assert.match(page({ downloading: 1, ticked: 1 }), /1 Invoice\(s\) Selected/);
  const all = page({ downloading: 1, ticked: 2 });
  const n = Number(/(\d+) Invoice\(s\) Selected/.exec(all)[1]);
  assert.ok(n > 1, `${n} rows ticked from the header's box`);
});

test('Email is dead until an address is typed', () => {
  assert.match(page({ downloading: 1 }), /mb-abtn primary off" id="email-invoices"/);
  assert.match(page({ downloading: 1, typed: 'ca@example.com' }), /mb-abtn primary" id="email-invoices"/);
});

test('the field shows the app’s own placeholder before anything is typed', () => {
  assert.match(page({ downloading: 1 }), /Enter Your Email/);
  const typed = page({ downloading: 1, typed: 'ca@example.com' });
  assert.match(typed, /ca@example\.com/);
  assert.equal(typed.includes('Enter Your Email'), false);
});
