import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS } from '../screens/index.js';
import { repeatPlan, longDate, dateOf } from '../screens/mbb-desktop-create-invoice.js';

/* "Repeat this Invoice" - the switch that turns a bill into a standing order.
 * Copied from the wholesale demo at 1:20 and 1:22. */

const SHOP = {
  business: { name: 'BALAJI TRADING COMPANY' },
  party: { name: 'SHREE KIRANA STORES', phone: '98765 43210' },
  invoice: { number: 443, date: '19/11/2026' },
  items: [{ name: 'SUGAR 50KG BAG', rate: 2400, qty: 10, gst: 5, unit: 'BAG' }]
};

const page = (data, state) => SCREENS['mbb-desktop-create-invoice'].render(data ?? SHOP, state ?? {});

test('a date is read back out of the dd/mm/yyyy the rest of the studio stores', () => {
  const d = dateOf('19/11/2026');
  assert.equal(d.getFullYear(), 2026);
  assert.equal(d.getMonth(), 10);
  assert.equal(d.getDate(), 19);
  assert.equal(longDate(d), '19 Nov 2026');
});

test('an unreadable date falls back to a real one rather than to NaN', () => {
  assert.ok(!Number.isNaN(dateOf(undefined).getTime()));
  assert.ok(!Number.isNaN(dateOf('not a date').getTime()));
});

test('one invoice a week across a year is the 52 the app shows', () => {
  const plan = repeatPlan(SHOP);
  assert.equal(plan.count, 52);
  assert.equal(longDate(plan.start), '19 Nov 2026');
  assert.equal(longDate(plan.end), '19 Nov 2027');
  assert.equal(longDate(plan.next), '26 Nov 2026');
});

test('the count follows the recipe instead of the recording', () => {
  const monthly = { ...SHOP, invoice: { ...SHOP.invoice, repeat: { every: 1, unit: 'Months' } } };
  assert.equal(repeatPlan(monthly).count, 12);
  const fortnightly = { ...SHOP, invoice: { ...SHOP.invoice, repeat: { every: 2, unit: 'Weeks' } } };
  assert.equal(repeatPlan(fortnightly).count, 26);
});

test('a nonsense repeat setting still produces a usable plan', () => {
  const bad = { ...SHOP, invoice: { ...SHOP.invoice, repeat: { every: 0, unit: 'Fortnights', months: -3 } } };
  const plan = repeatPlan(bad);
  assert.equal(plan.every, 1);
  assert.equal(plan.unit, 'Weeks');
  assert.ok(plan.count >= 1);
});

test('the switch is off to begin with, and the page is an ordinary invoice', () => {
  const html = page();
  assert.match(html, /Create Sales Invoice/);
  assert.doesNotMatch(html, /Create Automated Sales Invoice/);
  assert.match(html, /Repeat this Invoice/);
  assert.match(html, /Invoice Prefix/);
  assert.match(html, /\+ Add Due Date/);
  assert.doesNotMatch(html, /Repeat Every/);
});

test('flicking it renames the page and swaps the panel', () => {
  const html = page(SHOP, { repeat: 1 });
  assert.match(html, /Create Automated Sales Invoice/);
  assert.match(html, /Start Date/);
  assert.match(html, /End Date/);
  assert.match(html, /Repeat Every/);
  assert.match(html, /Payment Terms/);
  assert.doesNotMatch(html, /Invoice Prefix/);
  assert.doesNotMatch(html, /\+ Add Due Date/);
});

test('the counted figure on screen is the one the arithmetic gives', () => {
  const html = page(SHOP, { repeat: 1 });
  assert.match(html, /<b>52 invoices<\/b> will be created in this period/);
  assert.match(html, /Next Invoice will be generated on 26 Nov 2026/);
});

test('the switch shows which way it is set', () => {
  assert.match(page(), /id="repeat-invoice">\s*<span class="mb-switch">/);
  assert.match(page(SHOP, { repeat: 1 }), /id="repeat-invoice">\s*<span class="mb-switch on">/);
});

test('the tap on the switch is what turns it on', () => {
  assert.deepEqual(SCREENS['mbb-desktop-create-invoice'].tapEffects['repeat-invoice'], { repeat: 1 });
});

test('Scan Barcode can be pointed at, as the demo puts it beside Add Item', () => {
  assert.match(page(), /id="scan-barcode"[^>]*>.*Scan Barcode/s);
  assert.ok(SCREENS['mbb-desktop-create-invoice'].targets['scan-barcode']);
});

test('an empty bill names the halves without a rate, because there is none yet', () => {
  const html = page();
  assert.match(html, />SGST</);
  assert.doesNotMatch(html, /SGST @/);
});

test('the tax halves are named at their own rate, and only when there is one', () => {
  const one = page(SHOP, { filled: 1 });
  assert.match(one, /SGST @2\.5%/);
  assert.match(one, /CGST @2\.5%/);

  const mixed = {
    ...SHOP,
    items: [{ name: 'A', rate: 100, qty: 1, gst: 5 }, { name: 'B', rate: 100, qty: 1, gst: 12 }]
  };
  const html = page(mixed, { filled: 1 });
  assert.match(html, />SGST</);
  assert.doesNotMatch(html, /SGST @/);
});
