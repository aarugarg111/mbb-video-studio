import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { itemsFor } from './items.js';

export const name = 'godowns';

/* Godown (Warehouse) - the list of places this business keeps stock.
 *
 * The one feature a wholesaler asks about first and the catalogue had
 * nothing for: a script that said "do godown ka stock alag alag dikhta hai"
 * had no screen to cut to, so the whole of multi-location stock was
 * unfilmable.
 *
 * What the app does, from myBillBook's own description of the feature
 * (mybillbook.in/s/features/godown-management):
 *
 *   - Godown is reached from the Items screen and is called "Godown
 *     (Warehouse)".
 *   - Turning it on creates a "Main Location" godown out of the business's
 *     own details, and moves the existing stock into it. That is why the
 *     first row here is always Main Location and always carries the Primary
 *     chip - it is not a choice the shop made.
 *   - Further godowns are created with a name and an address.
 *   - One godown by default; how many more depends on the plan.
 *
 * DISCLOSED: no reference frame of this screen exists - reference/ is not in
 * the public repo and there is no screenshot of the real page to measure
 * against. The LAYOUT is the Items list's, which IS taken from a frame: the
 * same cards, the same floating buttons, the same tab bar. The WORDS are
 * myBillBook's own, from the page above. It looks right and it reads right;
 * it may still not be what the app draws. Check it against the app before a
 * support clip made from it goes to a customer.
 *
 * Coordinates are in 390x844 space and are MEASURED from a render
 * (measure-targets.mjs), never estimated.
 */
export const targets = {
  'create-godown': { x: 118, y: 743 },
  'transfer-stock': { x: 268, y: 743 },
  'godown-row-0': { x: 195, y: 188 },
  'godown-row-1': { x: 195, y: 281 }
};

/* Two rows, not three.
 *
 * A third row is drawn when a recipe names three places - it is measured at
 * { x: 195, y: 375 } - but it does not exist for a shop with two, which is
 * every shop that has not said otherwise. A tap target that is usually
 * absent fails the studio's own audit for the right reason: a recipe could
 * aim at it and the finger would press nothing. Name a third godown and the
 * row appears; tapping it is not offered. */

const NAV = [
  ['Dashboard', 'navDashboard'], ['Parties', 'navParties'], ['Items', 'navItems'],
  ['For You', 'navForYou'], ['More', 'navMore']
];

const rupees = n => '₹ ' + Number(n || 0).toLocaleString('en-IN');

/* What the shop's stock is worth, from the shop's own items rather than from
 * a number written down here - the same way the laptop's Items page derives
 * its three figures. A script that gives five items a small stock makes the
 * total fall, and the screen follows instead of contradicting it. */
const purchaseOf = item => Number(item.purchase ?? Math.round(Number(item.rate || 0) * 0.88));

/* What ONE unit of stock counts as worth.
 *
 * MEASURED off the demo's item page at 1:04: Current Stock 150 PCS, Stock
 * Value Rs 33,000, Sales Price Rs 220, Purchase Price Rs 180. 150 x 220 is
 * 33,000 exactly, and 150 x 180 is not. The app values stock at what it will
 * sell for.
 *
 * This studio valued it at cost, in three places, which is the accountant's
 * answer rather than the app's. Kept in ONE function so the Items page, the
 * godown pages and the item page cannot drift apart, since a clip can show
 * two of them in a row. */
export const unitValue = item => Number(item?.rate ?? 0) || purchaseOf(item);

export function stockValue(data) {
  return itemsFor(data).reduce(
    (sum, item) => sum + Number(item.stock ?? 90) * unitValue(item), 0
  );
}

/* The default pair.
 *
 * Main Location is the app's own, created from the business details, so it is
 * never invented. The second is the plainest word a shop uses for the other
 * place its stock sits, and a recipe that knows better says so:
 *
 *   godowns:
 *     - name: Transport Nagar
 *       address: Shed 14, Transport Nagar
 *     - name: Shop Counter
 *
 * Three rows at most, because three is what fits above the buttons without
 * the list needing to scroll - and a fourth godown nobody can see is worse
 * than a list that stops.
 */
export const MAIN = 'Main Location';

/* What the app calls each kind of place, in the order the cards sit in:
 * Main, then Secondary, then Outlet. Taken from myBillBook's own screenshots
 * of the page, where every card carries one of these as a chip. */
export const KINDS = ['Main', 'Secondary', 'Outlet'];

/* The item code the table shows beside the name. The app has a real one;
 * a recipe rarely gives one, so it is made from the name - deterministic, so
 * the same item has the same code in every frame of every clip. */
export function codeFor(item, i = 0) {
  if (item?.code) return String(item.code);
  /* A shop that groups its stock codes it by group - FMCG005, not FIV005.
     That is how the codes read in the wholesale demo, and it is the only
     reason the category is worth carrying. Without one, the item's own
     initials, which is what every other shop's codes look like. */
  const group = item?.category ? String(item.category) : '';
  const source = group || item?.name || 'ITM';
  /* The group's code is its whole short name - FMCG - where an item's is its
     first three letters. Trimming FMCG to FMC would be a code the shop does
     not use. */
  const letters = String(source).toUpperCase().replace(/[^A-Z]/g, '').slice(0, group ? 4 : 3) || 'ITM';
  return `${letters}${String(i + 1).padStart(3, '0')}`;
}
const SECOND = 'Warehouse';
const ROWS = 3;

export function godownsFor(data) {
  const own = Array.isArray(data?.godowns) ? data.godowns : [];
  const named = own.map(g => (typeof g === 'string' ? { name: g } : g ?? {}))
    .filter(g => g.name);

  /* The shop's own list leads. Main Location is prepended only when the shop
     has not named it itself - a recipe that writes "Main Location" first must
     not get it twice. */
  const hasMain = named.some(g => String(g.name).toLowerCase() === MAIN.toLowerCase());
  const all = hasMain ? named : [{ name: MAIN }, ...named];
  if (all.length === 1) all.push({ name: SECOND });
  return all.slice(0, ROWS);
}

/* How the stock divides between the places it is kept.
 *
 * Deterministic, so the same recipe makes the same frame twice: the main
 * location holds most of it and the rest splits what is left. The figures are
 * a share of a total the items themselves decide, so they can never
 * contradict the Items page sitting next to them in the same clip.
 */
const SHARES = [0.6, 0.25, 0.15];

export function spread(data) {
  const places = godownsFor(data);
  /* Main Location is made out of the business's own details when the feature
     is switched on, so it has the business's address and not a blank line
     saying none was added - which read as a shop that had got it wrong. */
  const home = String(data?.business?.address ?? '').trim();
  const total = stockValue(data);
  const items = itemsFor(data).length;
  /* The shares are renormalised to however many places there are, so two
     godowns split the whole value rather than 85% of it. */
  const weights = places.map((_, i) => SHARES[i] ?? 0.1);
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  return places.map((place, i) => ({
    name: place.name,
    kind: KINDS[i] ?? 'Secondary',
    address: place.address || (i === 0 ? home : ''),
    /* The card shows a city under the name, not the whole street address.
       The last part of an address is the city often enough, and a recipe
       that cares says so outright. */
    city: place.city || String(place.address || (i === 0 ? home : '')).split(',').map(s => s.trim()).filter(Boolean).slice(-1)[0] || '',
    value: Math.round((total * weights[i]) / sum),
    items: Math.max(1, Math.round((items * weights[i]) / sum))
  }));
}

export function render(data, state) {
  const places = spread(data);
  const total = places.reduce((sum, p) => sum + p.value, 0);

  const row = (place, i) => `
      <div class="itcard gdcard" id="godown-row-${i}">
        <div class="av">${esc(String(place.name).trim().charAt(0).toUpperCase())}</div>
        <div class="info">
          <div class="nm">${esc(place.name)}<span class="gdchip k${i}">${esc(KINDS[i] ?? 'Secondary')}</span></div>
          <div class="gdsub">${esc(place.address || 'No address added')}</div>
          <div class="cols">
            <div><div class="l">Items</div><div class="v">${place.items}</div></div>
            <div><div class="l">Stock Value</div><div class="v">${rupees(place.value)}</div></div>
          </div>
        </div>
      </div>`;

  return `
<div class="screen itemsscreen" style="background: var(--mbb-page)">
  <div class="topbar">
    <span class="ico back">${icons.back(24)}</span>
    <div class="ttl">Godown Management</div>
    <span class="ico">${icons.search(21)}</span>
  </div>

  <!-- What every location holds, added up. The figure a wholesaler opens this
       screen for: one number for the whole business, then where it sits. -->
  <div class="gdtotal">
    <div class="gdtotal-l">Total Stock Value</div>
    <div class="gdtotal-v">${rupees(total)}</div>
    <div class="gdtotal-n">${places.length} locations</div>
  </div>

  <div class="itscroll">
    <div class="itlist">
      ${places.map(row).join('')}
    </div>
  </div>

  <div class="floatbtns">
    <div class="fb create" id="create-godown"><span class="ico">${icons.plusCircle(20)}</span>Add Godown</div>
    <div class="fb bulk" id="transfer-stock"><span class="ico">${icons.sync(20)}</span>Transfer Stock</div>
  </div>

  <div class="tabnav">
    ${NAV.map(([label, ic], i) => `<div class="${i === 2 ? 'on' : ''}"><span class="ico">${icons[ic](22)}</span>${label}</div>`).join('')}
  </div>
</div>`;
}
