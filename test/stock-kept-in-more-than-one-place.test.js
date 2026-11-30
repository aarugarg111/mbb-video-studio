/* Godown (Warehouse): stock kept in more than one place.
 *
 * The feature a wholesaler asks about first, and the one the catalogue had
 * nothing for - a script that said "do godown ka stock alag alag dikhta hai"
 * had no screen to cut to.
 *
 * These tests hold the two things that are easy to get wrong and impossible
 * to see in a still: that the figures on one screen agree with the figures on
 * the next, and that a recipe's own godowns actually reach the renderer.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCREENS, catalogue, howToValidate } from '../screens/index.js';
import { godownsFor, spread, stockValue, MAIN } from '../screens/godowns.js';
import { atPlace } from '../screens/godown-stock.js';
import { parse } from '../src/recipe.js';

const SHOP = {
  business: { name: 'BALAJI TRADING COMPANY', address: 'Transport Nagar, Nagpur' },
  party: { name: 'SHREE KIRANA STORES' },
  items: [
    { name: 'SUGAR 50KG BAG', rate: 2400, unit: 'BAG', purchase: 2210, stock: 180 },
    { name: 'ATTA 50KG BAG', rate: 1650, unit: 'BAG', purchase: 1510, stock: 140 }
  ]
};

/* --- the list of places --- */

test('the main location is the app\'s own, and says so', () => {
  /* myBillBook makes "Main Location" out of the business details when the
     feature is switched on - the shop does not create it - so it leads the
     list and carries the chip that explains where it came from. */
  const places = godownsFor(SHOP);
  assert.equal(places[0].name, MAIN);

  const html = SCREENS.godowns.render(SHOP, {});
  assert.match(html, /Main Location/);
  /* "Main", not "Primary". The app's own cards carry Main, Secondary and
     Outlet - see the screenshots named in screens/godowns.js. The first
     version of this screen invented the word Primary. */
  assert.match(html, /class="gdchip k0">Main</);
  assert.match(SCREENS.godowns.render({ ...SHOP, godowns: [{ name: 'Shed' }] }, {}), /gdchip k1">Secondary</);
});

test('the main location carries the business address, not a blank', () => {
  /* It is made FROM the business details. "No address added" on the one
     location the shop never created reads as a shop that got it wrong. */
  assert.equal(spread(SHOP)[0].address, 'Transport Nagar, Nagpur');
  assert.match(SCREENS.godowns.render(SHOP, {}), /Transport Nagar, Nagpur/);
  /* A place the shop made and left blank is another matter: that one really
     has no address, and saying so is the truth rather than a gap. */
  assert.equal(spread(SHOP)[1].address, '');
});

test('a recipe that names its own godowns gets them', () => {
  const places = godownsFor({ ...SHOP, godowns: [{ name: 'Itwari Shop' }] });
  assert.deepEqual(places.map(p => p.name), [MAIN, 'Itwari Shop']);
});

test('a recipe that names the main location itself does not get it twice', () => {
  const places = godownsFor({ ...SHOP, godowns: [{ name: 'Main Location' }, { name: 'Shed' }] });
  assert.deepEqual(places.map(p => p.name), ['Main Location', 'Shed']);
});

test('with nothing said, there are still two places to move stock between', () => {
  /* A clip about transfers needs somewhere to transfer to. One location and
     the whole feature has nothing to show. */
  assert.equal(godownsFor(SHOP).length, 2);
});

/* --- the figures, which have to agree with the screens around them --- */

test('what the locations hold adds up to what the shop holds', () => {
  /* The Items page and this one can appear in the same clip. If the shares
     did not add back up, the video would contradict itself on screen. */
  const total = stockValue(SHOP);
  const parts = spread(SHOP).reduce((sum, p) => sum + p.value, 0);
  assert.ok(Math.abs(total - parts) <= 2, `${parts} should add back up to ${total}`);
});

test('stock at one place plus stock at the other is the item\'s own stock', () => {
  for (const item of SHOP.items) {
    const here = atPlace(item, 0);
    const there = atPlace(item, 1);
    assert.ok(
      Math.abs((here + there) - Number(item.stock)) < 0.05,
      `${item.name}: ${here} + ${there} should be ${item.stock}`
    );
  }
});

test('the stock page counts the location you picked', () => {
  const data = { ...SHOP, godowns: [{ name: 'Transport Nagar Shed' }] };
  const main = SCREENS['godown-stock'].render(data, {});
  const shed = SCREENS['godown-stock'].render(data, { place: 1 });
  assert.match(main, /At Main Location/);
  assert.match(shed, /At Transport Nagar Shed/);
  assert.notEqual(main, shed, 'tapping the second chip has to change the page');
});

/* --- the transfer --- */

test('the transfer is not claimed before it is made', () => {
  const before = SCREENS['stock-transfer'].render(SHOP, {});
  const after = SCREENS['stock-transfer'].render(SHOP, { done: 1 });
  assert.doesNotMatch(before, /moved to/);
  assert.match(after, /moved to/);
  assert.match(after, /Warehouse/, 'the confirmation names where it went');
});

test('the transfer moves the shop\'s own goods, never a name from this file', () => {
  /* A hardware wholesaler must not be shown moving groceries. */
  const html = SCREENS['stock-transfer'].render(SHOP, {});
  assert.match(html, /SUGAR 50KG BAG/);
});

/* --- what a recipe is allowed to say --- */

const RECIPE = `video: t
business:
  name: BALAJI TRADING COMPANY
godowns:
  - { name: Transport Nagar Shed, address: "Plot 14, Transport Nagar" }
shots:
  - screen: godowns
    duration: 2
`;

test('a recipe\'s godowns reach the renderer', () => {
  const { errors, recipe } = parse(RECIPE, catalogue(), howToValidate());
  assert.equal(errors, undefined);
  assert.equal(recipe.godowns[0].name, 'Transport Nagar Shed');
});

test('an address with an unquoted comma in it is reported, not silently halved', () => {
  /* YAML ends the value at the comma and reads the rest of the line as more
     keys, so the address arrives as "Plot 14" and nobody is told. The same
     mistake has already cost a voice line half its sentence. */
  const bad = RECIPE.replace('address: "Plot 14, Transport Nagar"', 'address: Plot 14, Transport Nagar');
  const { errors, warnings } = parse(bad, catalogue(), howToValidate());
  assert.equal(errors, undefined, 'it still renders - this is a warning, not a refusal');
  assert.ok(
    warnings.some(w => /godowns\[0\]/.test(w) && /quoted/.test(w)),
    `expected a warning about the comma, got ${JSON.stringify(warnings)}`
  );
});

test('a godown with no name is refused', () => {
  const bad = RECIPE.replace('- { name: Transport Nagar Shed, address: "Plot 14, Transport Nagar" }', '- { address: "Plot 14" }');
  const { errors } = parse(bad, catalogue(), howToValidate());
  assert.ok(errors && errors.some(e => /godowns\[0\]/.test(e)), 'a place with no name cannot be drawn');
});

test('a godown name from a recipe is escaped, not injected', () => {
  const html = SCREENS.godowns.render({ ...SHOP, godowns: [{ name: '<script>x</script>' }] }, {});
  assert.doesNotMatch(html, /<script>x/);
  assert.match(html, /&lt;script&gt;/);
});

/* --- the key has to be handed over by BOTH renderers --- */

test('both renderers hand the godowns to the screen', () => {
  /* stage.js and web/lib/render.ts each pick the keys they pass by hand. A
     key listed in one and not the other renders correctly in the CLI and
     falls back to the defaults in the browser - or the other way round - and
     nothing says so. That is exactly what happened to this one: the first
     measurement reported a godown row as untappable because the list had
     silently fallen back to two defaults. */
  for (const file of ['../stage/stage.js', '../web/lib/render.ts']) {
    const text = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.match(text, /godowns: recipe\.godowns/, `${file} must hand godowns to the screens`);
  }
});
