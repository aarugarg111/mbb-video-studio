import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS } from '../screens/index.js';
import { itemOf } from '../screens/mbb-desktop-item.js';
import { stockValue, unitValue } from '../screens/godowns.js';
import { itemsFor as itemsForEvery } from '../screens/items.js';

/* The page behind a row in the Items list, copied from the wholesale demo at
 * 1:04. Everything a wholesaler opens an item FOR was unfilmable until it
 * existed. */

const FULL = {
  name: 'SUGAR 50KG BAG', rate: 2400, qty: 10, gst: 5, unit: 'BAG', purchase: 2210,
  stock: 180, lowAt: 20, category: 'Staples', hsn: '1701', unit2: 'KG',
  custom: { Grade: 'M-30', Mill: 'Nagpur' }
};
const PLAIN = { name: 'ATTA 50KG BAG', rate: 1650, qty: 8, gst: 5, unit: 'BAG', purchase: 1510, stock: 140 };
const SHOP = {
  business: { name: 'BALAJI TRADING COMPANY' },
  party: { name: 'SHREE KIRANA STORES', phone: '98765 43210' },
  invoice: { number: 212, date: '13/10/2026' },
  items: [FULL, PLAIN]
};

const page = (data, state) => SCREENS['mbb-desktop-item'].render(data ?? SHOP, state ?? {});

test('the page is about the recipe\'s own item', () => {
  const html = page();
  assert.ok(html.includes('SUGAR 50KG BAG'));
  assert.ok(html.includes('180 BAG'), 'the stock it really has');
  assert.ok(html.includes('20 BAG'), 'the level its own record calls low');
  assert.ok(html.includes('1701'), 'its HSN code');
  assert.ok(html.includes('5%'), 'its tax rate');
});

test('a shot can open the second item instead of the first', () => {
  assert.equal(itemOf(SHOP, { item: 1 }).item.name, 'ATTA 50KG BAG');
  /* An index past the end is the last item on the shelf, not a blank page.
     The shelf is longer than the recipe: itemsFor fills it out with what a
     shop of that trade would also stock. */
  assert.ok(itemOf(SHOP, { item: 999 }).item.name);
  assert.ok(page(SHOP, { item: 1 }).includes('ATTA 50KG BAG'));
});

test('stock is valued at what it sells for, the way the app values it', () => {
  /* MEASURED off the demo: 150 PCS at a sales price of 220 showed 33,000. */
  assert.equal(unitValue({ rate: 220, purchase: 180 }), 220);
  assert.ok(page().includes('4,32,000'), '180 bags at 2,400');
  /* And the item page and the Items page cannot disagree, because both ask
     the same function. The shop's total is the whole shelf, so what is
     checked here is the rule, not the figure: every unit counted at its
     selling price. */
  const whole = stockValue(SHOP);
  const byHand = itemsForEvery(SHOP).reduce((t, i) => t + Number(i.stock ?? 90) * unitValue(i), 0);
  assert.equal(whole, byHand);
});

test('the four tabs are drawn and only the one that was filmed does anything', () => {
  const html = page();
  for (const tab of ['Item Details', 'Stock Details', 'Party Wise Report', 'Godown']) {
    assert.ok(html.includes(tab), `${tab} is missing`);
  }
  assert.equal(SCREENS['mbb-desktop-item'].tapEffects, undefined);
});

test('Custom Fields belong to a shop that has them', () => {
  assert.ok(page().includes('Custom Fields'));
  assert.ok(page().includes('M-30'));
  /* A shop that sells sugar does not have Size, Colour and Design because
     the demo's garment shop did. */
  const plain = page({ ...SHOP, items: [PLAIN] });
  assert.ok(!plain.includes('Custom Fields'));
  assert.ok(plain.includes('Secondary Unit'));
  assert.ok(plain.includes('-'), 'what it does not have reads as a dash');
});

test('a low item says so in the chip', () => {
  assert.ok(page().includes('In Stock'));
  const low = page({ ...SHOP, items: [{ ...FULL, stock: 4 }] });
  assert.ok(low.includes('Low Stock'));
  assert.ok(!low.includes('>In Stock<'));
});

test('the whole page stays in frame, search column and all', () => {
  assert.ok(Number(SCREENS['mbb-desktop-item'].focus.fit) >= 590);
});
