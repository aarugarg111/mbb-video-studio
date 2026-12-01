import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS } from '../screens/index.js';
import { transferOf } from '../screens/mbb-desktop-stock-transfer.js';

/* Godown Management and its Transfer dialog, corrected against the wholesale
 * demo at 1:48-1:55. The page was built from the zoomed part of that
 * sequence; the un-zoomed frame at 1:55 shows the top of the page, and the
 * dialog at 1:54 shows a form with different questions in a different order
 * from the one the studio had invented from the phone. */

const WHOLESALE = {
  business: { name: 'BALAJI TRADING COMPANY' },
  godowns: [{ name: 'Transport Nagar Shed', address: 'Plot 14, Transport Nagar' }],
  invoice: { date: '19/11/2026' },
  items: [
    { name: 'SUGAR 50KG BAG', rate: 2400, purchase: 2210, unit: 'BAG', stock: 180, qty: 1 },
    { name: 'ATTA 50KG BAG', rate: 1650, purchase: 1510, unit: 'BAG', stock: 140, qty: 1 }
  ]
};

const page = state => SCREENS['mbb-desktop-godowns'].render(WHOLESALE, state ?? {});
const dialog = state => SCREENS['mbb-desktop-stock-transfer'].render(WHOLESALE, state ?? {});

test('the button beside the heading says Create Godown', () => {
  const html = page();
  assert.match(html, /id="add-godown">Create Godown</);
  assert.equal(html.includes('Add Godown'), false);
});

test('the app’s small print sits over the picker', () => {
  assert.match(page(), /class="gdserial">Serialized items are not shown here</);
});

test('the table has the app’s seven columns, in the app’s order', () => {
  const head = /<div class="mb-head-row gdw-head-row">(.*?)<\/div>\s*<div class="mb-rows">/s.exec(page());
  assert.ok(head, 'the table has a header row');
  const cols = [...head[1].matchAll(/<div class="mb-c [^"]*">([^<]+)<\/div>/g)].map(m => m[1].trim());
  assert.deepEqual(cols, [
    'Item name', 'Item Code', 'Item Batch', 'Stock QTY',
    'Stock Value', 'Selling Price', 'Purchase Price'
  ]);
});

test('Item Batch is empty unless the recipe gives the item one', () => {
  assert.equal(page().includes('BATCH'), false);
  const withBatch = SCREENS['mbb-desktop-godowns'].render(
    { ...WHOLESALE, items: [{ ...WHOLESALE.items[0], batch: 'B-114' }] }, {}
  );
  assert.match(withBatch, /B-114/);
});

test('a row carries the purchase price as well as the selling price', () => {
  const html = page();
  assert.match(html, /₹2,400/);
  assert.match(html, /₹2,210/);
});

test('the dialog is titled with the item, which is not a field', () => {
  const html = dialog();
  assert.match(html, /Transfer SUGAR 50KG BAG/);
  assert.equal(html.includes('id="item-field"'), false);
});

test('the dialog asks the app’s four questions, in the app’s order', () => {
  const labels = [...dialog().matchAll(/<div class="gdx-k">([^<]+)/g)].map(m => m[1].trim());
  assert.deepEqual(labels, ['Date', 'Transfer From', 'Set Quantity', 'Transfer To']);
});

test('Current Stock sits under Transfer From, which is what makes the quantity answerable', () => {
  const html = dialog();
  assert.match(html, /class="gdx-cur">Current Stock: \d+ BAG</);
  assert.ok(html.indexOf('Transfer From') < html.indexOf('Current Stock'));
  assert.ok(html.indexOf('Current Stock') < html.indexOf('Set Quantity'));
});

test('the current stock is the main godown’s share, not the whole shelf', () => {
  const { stock } = transferOf(WHOLESALE, {});
  assert.ok(stock > 0 && stock < 180, `${stock} should be part of the 180 on the shelf`);
});

test('the unit has its own box at the end of the quantity field', () => {
  assert.match(dialog(), /class="gdx-unit">BAG</);
});

test('the date is the recipe’s own, written the long way the dialog writes it', () => {
  assert.match(dialog(), /19 Nov 2026/);
});

test('the button says Transfer, not Transfer Stock', () => {
  const html = dialog();
  assert.match(html, /id="transfer">Transfer<\/div>/);
});

test('the confirmation says one line and does not repeat what moved', () => {
  const html = dialog({ done: 1 });
  assert.match(html, /Stock Transferred Successfully/);
  assert.equal(html.includes('gdsub2'), false);
  assert.equal(/moved to/.test(html), false);
});
