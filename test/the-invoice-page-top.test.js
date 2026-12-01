import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS } from '../screens/index.js';

/* The top of an opened invoice, corrected against the wholesale demo at
 * 2:03-2:17. The action bar was right about almost everything; the print
 * button was named after one of the things inside it, the share menu offered
 * something the app does not, and the title row's right half was empty. */

const SHOP = {
  business: { name: 'ROYAL WHOLESALE MART' },
  party: { name: 'Chetan' },
  invoice: { number: 444 },
  items: [{ name: 'PARLE-G BISCUITS', rate: 480, qty: 4, gst: 12, unit: 'BOX' }]
};
const page = state => SCREENS['mbb-desktop-invoice'].render(SHOP, state ?? {});

test('the second button is Print Thermal, not one of its own menu items', () => {
  const html = page();
  assert.match(html, /id="print-thermal"[^>]*>[\s\S]*?Print Thermal/);
});

test('its menu holds the four copies the app prints', () => {
  const open = page({ printing: 1 });
  const menu = /<div class="mb-sharemenu print">([\s\S]*?)<\/div>\s*<\/div>/.exec(open);
  assert.ok(menu, 'the print menu is drawn');
  for (const label of ['Print PDF', 'Print Duplicate', 'Print Triplicate', 'Print All Copies']) {
    assert.ok(open.includes(label), `${label} is in the menu`);
  }
  /* Closed until the button is pressed. */
  assert.equal(page().includes('Print Duplicate'), false);
});

test('the share menu offers Whatsapp, SMS and Copy Link - the app has no Email', () => {
  const open = page({ sharing: 1 });
  assert.match(open, /Whatsapp/);
  assert.match(open, />SMS</);
  assert.match(open, /Copy Link/);
  assert.equal(open.includes('Email'), false);
});

test('the share menu has no heading of its own', () => {
  assert.equal(page({ sharing: 1 }).includes('Share this invoice'), false);
});

test('the title row carries Profit Details and the two icon buttons', () => {
  const html = page();
  const top = /<div class="mb-vtop">([\s\S]*?)<\/div>\s*<\/div>/.exec(html);
  assert.ok(top, 'the title row has a right-hand side');
  assert.match(top[1], /id="profit-details"/);
  assert.match(top[1], /Profit Details/);
  /* The overflow carries a dot, which is what the demo shows waiting in it. */
  assert.match(top[1], /mb-vdot/);
  assert.equal((top[1].match(/mb-vicon/g) ?? []).length, 2);
});

test('the button that records a payment still says Record Payment In', () => {
  /* Read off the un-zoomed frame at 2:17: the zoomed one cuts the "In" off,
     and a correction made from the zoom would have been a mistake. */
  assert.match(page(), /id="record-payment"[^>]*>[\s\S]*?Record Payment In/);
});

test('choosing a copy closes the menu it was in', () => {
  const { tapEffects } = SCREENS['mbb-desktop-invoice'];
  assert.deepEqual(tapEffects['print-thermal'], { printing: 1 });
  assert.deepEqual(tapEffects['print-pdf'], { printing: 0 });
});
