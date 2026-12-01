import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS } from '../screens/index.js';
import { statusOf } from '../screens/sales-list.js';
import { codeFor } from '../screens/godowns.js';

/* Bulk Actions, on the sales list and on the items list.
 *
 * Both screens had the button before they had anything to press it on: no
 * checkbox on any row, and nothing behind the button when it was tapped.
 * Copied from the wholesale product demo at 2:10 and 0:45. */

const SHOP = {
  business: { name: 'BALAJI TRADING COMPANY', gstin: '27ABCDE1234F1Z5' },
  party: { name: 'SHREE KIRANA STORES', phone: '98765 43210' },
  invoice: { number: 212, date: '13/10/2026' },
  items: [
    { name: 'SUGAR 50KG BAG', rate: 2400, qty: 10, gst: 5, unit: 'BAG', purchase: 2210, stock: 180, category: 'Staples' },
    { name: 'ATTA 50KG BAG', rate: 1650, qty: 8, gst: 5, unit: 'BAG', purchase: 1510, stock: 140, category: 'Staples' }
  ]
};

const sales = state => SCREENS['mbb-desktop-sales-list'].render(SHOP, state ?? {});
const items = state => SCREENS['mbb-desktop-items'].render(SHOP, state ?? {});

test('every row of the sales list can be ticked, and so can the lot', () => {
  const html = sales();
  /* One box per row plus the header's own. */
  assert.ok((html.match(/class="tickbox/g) ?? []).length >= 6);
  assert.ok(html.includes('id="select-all"'));
  assert.ok(html.includes('id="tick-0"'));
});

test('ticking the header ticks every row, ticking a row ticks only it', () => {
  const one = (sales({ ticked: 1 }).match(/tickbox on/g) ?? []).length;
  const all = (sales({ ticked: 2 }).match(/tickbox on/g) ?? []).length;
  assert.equal(one, 1, 'tapping the row ticks that row');
  assert.ok(all > one, 'tapping the header ticks the rest as well');
});

test('Bulk Actions is a menu, and it is shut until it is tapped', () => {
  assert.ok(!sales().includes('Bulk Download'));
  assert.ok(sales({ bulk: 1 }).includes('Bulk Download'));
});

test('the menu drops over the table, so the ring is told to stay', () => {
  assert.ok(SCREENS['mbb-desktop-sales-list'].dismisses.includes('bulk-actions'));
});

test('a part-paid bill says so, and says what is left', () => {
  const html = sales();
  assert.ok(html.includes('Partially Paid'));
  /* The remainder, not the whole amount: a part payment that prints the full
     figure as outstanding is the screen saying nothing was paid. */
  const { unpaid } = statusOf({ amount: 1000, paid: false, part: 0.58 });
  assert.equal(unpaid, 420);
  assert.ok(html.includes('unpaid)'));
});

test('Due In is written out rather than abbreviated', () => {
  const html = sales();
  assert.ok(html.includes('Overdue by'));
  assert.ok(!/>\d+d</.test(html), 'the old "1d" wording is gone');
});

test('Automated Bill is shown only by a shop that has automated bills', () => {
  /* Counted in the TABLE, not in the page: the rail has an "Automated Bills"
     link on it whatever the shop does, and matching on the page found that
     instead and passed for the wrong reason. */
  const tagged = html => (html.match(/mb-c auto"><span/g) ?? []).length;
  assert.equal(tagged(sales()), 0);
  const on = SCREENS['mbb-desktop-sales-list']
    .render({ ...SHOP, sales: { automated: true } }, {});
  assert.ok(tagged(on) > 0);
  assert.ok(on.includes('Automated Bill'));
});

test('the whole sales table is kept in frame, both ends of it', () => {
  /* Nine columns: without this the push-in that fills a Reel took the status
     off the right-hand end, which is the column the screen is about. */
  assert.ok(Number(SCREENS['mbb-desktop-sales-list'].focus.fit) >= 560);
  assert.ok(Number(SCREENS['mbb-desktop-items'].focus.fit) >= 560);
});

test('the items table carries the item code, in the app order', () => {
  const html = items();
  const order = ['Item Name', 'Item Code', 'Stock QTY', 'Selling Price', 'Purchase Price'];
  let at = -1;
  for (const label of order) {
    const found = html.indexOf(label);
    assert.ok(found > at, `${label} is out of order`);
    at = found;
  }
});

test('stock is counted in the unit the shop sells in', () => {
  assert.ok(items().includes('180 BAG'));
});

test('an item code follows the group when the shop has groups', () => {
  assert.equal(codeFor({ name: 'SUGAR 50KG BAG', category: 'FMCG' }, 4), 'FMCG005');
  /* And the item's own initials when it does not, which is most shops. */
  assert.equal(codeFor({ name: 'SUGAR 50KG BAG' }, 4), 'SUG005');
  /* A code the recipe states wins over both. */
  assert.equal(codeFor({ name: 'SUGAR', code: 'S-11' }, 0), 'S-11');
});

test('the group is shown under the name, and only when there is one', () => {
  assert.ok(items().includes('Staples'));
  const plain = SCREENS['mbb-desktop-items'].render(
    { ...SHOP, items: SHOP.items.map(({ category, ...rest }) => rest) }, {});
  assert.ok(!plain.includes('itm-cat'), 'no chip is invented for a shop without groups');
});

test('the items list can be ticked too', () => {
  assert.ok(items().includes('id="select-all"'));
  assert.ok((items({ ticked: 1 }).match(/tickbox on/g) ?? []).length > 1);
});
