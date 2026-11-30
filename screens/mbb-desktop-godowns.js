import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { formatINR } from '../src/money.js';
import { itemsFor } from './items.js';
import { spread, stockValue, codeFor, KINDS } from './godowns.js';
import { atPlace } from './godown-stock.js';
import { sidebar, pendingActions } from './mbb-desktop-chrome.js';

export const name = 'mbb-desktop-godowns';

/* Godown Management on a laptop.
 *
 * REBUILT against myBillBook's own product screenshots of this page
 * (mybillbook.in/s/features/godown-management: godown-management.png and
 * Godown-.png). The first version was a table of locations, invented from
 * the Items page because there was nothing to look at. The real page is not
 * a table at all:
 *
 *   - The godowns are CARDS across the top, each with a chip saying what
 *     kind it is - Main, Secondary, Outlet - the city under the name, and
 *     two pills: how many items, and what they are worth.
 *   - Between the cards sit Transfer Stock arrows, so the thing you do
 *     between two places is drawn between the two places.
 *   - Under them, one table of items with a COLUMN PER GODOWN, which is how
 *     a wholesaler reads "where is my stock" in a single look.
 *   - The heading is "Godown Management". "Godown (Warehouse)" is the
 *     SIDEBAR entry, not the page title - the first version had that wrong.
 *   - The button says "Add Godown", not "Create Godown".
 *
 * Still DISCLOSED: those are the product's own marketing screenshots rather
 * than a frame captured from the running app. They agree with each other and
 * with the feature page's words, so the layout, the labels and the chips are
 * taken as read. Check against the app before a support clip goes out.
 */
export const device = 'desktop';
export const url = 'mybillbook.in/app/home/items/godown';

export const focus = { x: 423, y: 203 };

/* Coordinates are in the desktop's 720x405 space and are MEASURED. */
export const targets = {
  'add-godown': { x: 352, y: 21 },
  'transfer-stock': { x: 659, y: 175 },
  /* The cards sit side by side, so these are far APART across the page
     rather than one under the other - which is what a table would have
     given, and what the invented first version had. */
  'godown-row-0': { x: 273, y: 103 },
  'godown-row-1': { x: 572, y: 103 }
};

/* Which card is picked out. The column for that godown lifts with it, which
 * is the beat for "is the stock at the shed or at the shop". */
export const tapEffects = {
  'godown-row-0': { place: 0 },
  'godown-row-1': { place: 1 }
};

export function render(data, state) {
  const places = spread(data);
  const place = Number(state?.place ?? 0) === 1 && places.length > 1 ? 1 : 0;
  /* Five rows: what the real page shows, and what fits in the window. */
  const items = itemsFor(data).slice(0, 5);

  const card = (p, i) => `
    <div class="gdw-card k${i}${i === place ? ' on' : ''}" id="godown-row-${i}">
      <div class="gdw-head">
        <span class="ico gdw-ico">${icons.store(18)}</span>
        <span class="gdw-kind">${esc(KINDS[i] ?? 'Secondary')}</span>
      </div>
      <div class="gdw-nm">${esc(p.name)}</div>
      <div class="gdw-at">${esc(p.city || p.address || '-')}</div>
      <div class="gdw-pills">
        <span class="gdw-pill"><b>${p.items}</b> Items</span>
        <span class="gdw-pill val"><b>${formatINR(p.value)}</b> Stock Value</span>
      </div>
    </div>`;

  /* Drawn BETWEEN the cards, the way the page draws it. */
  const arrow = `
    <div class="gdw-arrow"><span class="ico">${icons.sync(13)}</span>Transfer Stock</div>`;

  const cards = places.map((p, i) => (i ? arrow + card(p, i) : card(p, i))).join('');

  const row = (item, i) => `
    <div class="mb-row gdw-row" id="item-row-${i}">
      <div class="mb-c nm">${esc(item.name)}</div>
      <div class="mb-c code">${esc(codeFor(item, i))}</div>
      ${places.map((p, k) => `
        <div class="mb-c gdq${k === place ? ' on' : ''}">${atPlace(item, k).toFixed(0)} ${esc(item.unit || 'PCS')}</div>`).join('')}
    </div>`;

  return `
<div class="screen mbscreen">
  ${sidebar(data?.business?.name, 'Items', 'Godowns')}

  <div class="mb-main">
    <div class="mb-top">
      <div class="mb-title">Godown Management</div>
      <div class="mb-abtn primary" id="add-godown"><span class="ico">${icons.plus(11)}</span>Add Godown</div>
    </div>

    <div class="gdw-cards">${cards}</div>

    <div class="mb-bar">
      <div class="mb-search"><span class="ico">${icons.search(11)}</span>Search Item, Item Code</div>
      <div class="mb-abtn ghost" id="transfer-stock"><span class="ico">${icons.sync(11)}</span>Transfer Stock</div>
    </div>

    <div class="mb-head-row gdw-head-row">
      <div class="mb-c nm">Item Name</div>
      <div class="mb-c code">Item Code</div>
      ${places.map(p => `<div class="mb-c gdq">${esc(p.name)}</div>`).join('')}
    </div>
    <div class="mb-rows">
      ${items.map(row).join('')}
    </div>
    <div class="gdw-count">Showing 1 to ${items.length} of ${items.length} items${
      stockValue(data) ? '' : ''}</div>
  </div>

  ${pendingActions()}
</div>`;
}
