import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { formatINR } from '../src/money.js';
import { itemsFor } from './items.js';
import { spread, stockValue } from './godowns.js';
import { atPlace } from './godown-stock.js';
import { sidebar, topActions, pendingActions } from './mbb-desktop-chrome.js';

export const name = 'mbb-desktop-godowns';

/* Godowns on a laptop - the locations AND what each one holds, in one table.
 *
 * On the phone those are two screens, because a phone can only show one
 * thing: the list of places, then the shelf counted at one of them. The
 * laptop shows both at once, which is the whole reason this shape exists -
 * and it is what a wholesaler actually does with it, looking down a column
 * to see which shed is empty.
 *
 * So both phone screens recast to this one (src/shape.js): godowns for the
 * places, godown-stock for the counting.
 *
 * DISCLOSED: no reference frame of this page exists. The furniture - the
 * rail, the stat cards, the table - is the laptop Items page's, which IS
 * taken from a frame. The columns are the ones the feature needs. Check it
 * against the app before a support clip made from it goes to a customer.
 */
export const device = 'desktop';
export const url = 'mybillbook.in/app/home/items/godown';

/* Where the camera rests - right of the rail, like the other laptop pages,
 * so what goes out of frame when a 16:9 window fills a 9:16 video is chrome
 * rather than the numbers. */
export const focus = { x: 423, y: 203 };

/* Coordinates are in the desktop's 720x405 space and are MEASURED. */
export const targets = {
  'create-godown': { x: 666, y: 118 },
  'transfer-stock': { x: 569, y: 118 },
  'godown-row-0': { x: 423, y: 185 },
  'godown-row-1': { x: 423, y: 220 }
};

/* The second location's column, switched by tapping its row - the laptop's
 * answer to the phone's chips. */
export const tapEffects = {
  'godown-row-0': { place: 0 },
  'godown-row-1': { place: 1 }
};

export function render(data, state) {
  const places = spread(data);
  const place = Number(state?.place ?? 0) === 1 && places.length > 1 ? 1 : 0;
  /* Four rows, because the window is 405 tall and this page carries two
     tables. A fifth row is a row nobody can see: the first draft put six
     here and the laptop frame cut the table off mid-item. */
  const items = itemsFor(data).slice(0, 4);

  const card = (label, value, icon, kind, id) => `
    <div class="mb-stat ${kind}" ${id ? `id="${id}"` : ''}>
      <div class="mb-stat-k"><span class="ico">${icons[icon](11)}</span>${esc(label)}</div>
      <div class="mb-stat-v">${esc(value)}</div>
    </div>`;

  /* The locations, then the shelf counted at the one that is selected. Two
     tables would need scrolling on a 405-tall window; one table with a
     column per location says the same thing and fits. */
  const row = (item, i) => `
    <div class="mb-row" id="item-row-${i}">
      <div class="mb-c nm">${esc(item.name)}</div>
      <!-- One column per location, in the table's own four-column grid -
           cat, then kind. Two location columns PLUS a total was five things
           in four columns, and the headers printed on top of each other. -->
      <div class="mb-c cat${place === 0 ? ' on' : ''}">${atPlace(item, 0).toFixed(1)} ${esc(item.unit || 'PCS')}</div>
      <div class="mb-c kind${place === 1 ? ' on' : ''}">${places.length > 1 ? `${atPlace(item, 1).toFixed(1)} ${esc(item.unit || 'PCS')}` : '-'}</div>
      <div class="mb-c bal">${Number(item.stock ?? 90).toFixed(1)} ${esc(item.unit || 'PCS')}</div>
    </div>`;

  const place_row = (p, i) => `
    <div class="mb-row gdplace${i === place ? ' on' : ''}" id="godown-row-${i}">
      <div class="mb-c nm">${esc(p.name)}${i === 0 ? '<span class="gdchip">Primary</span>' : ''}</div>
      <div class="mb-c cat">${esc(p.address || '-')}</div>
      <div class="mb-c kind">${p.items} items</div>
      <div class="mb-c bal">${formatINR(p.value)}</div>
    </div>`;

  return `
<div class="screen mbscreen">
  ${sidebar(data?.business?.name, 'Items', 'Godowns')}

  <div class="mb-main">
    <div class="mb-top">
      <div class="mb-title">Godown (Warehouse)</div>
      ${topActions([
        { label: 'Stock Report', icon: 'ledger', kind: 'ghost' }
      ])}
    </div>

    <div class="mb-stats">
      ${card('Total Stock Value', formatINR(stockValue(data)), 'navItems', 'all')}
      ${card('Locations', String(places.length), 'store', 'pay')}
      ${card('Stock Here', formatINR(places[place].value), 'navItems', 'low')}
    </div>

    <div class="mb-bar">
      <div class="mb-search"><span class="ico">${icons.search(11)}</span>Search by Godown Name</div>
      <div class="mb-abtn ghost" id="transfer-stock"><span class="ico">${icons.sync(11)}</span>Transfer Stock</div>
      <div class="mb-abtn primary" id="create-godown">Create Godown</div>
    </div>

    <div class="mb-head-row">
      <div class="mb-c nm">Godown</div>
      <div class="mb-c cat">Address</div>
      <div class="mb-c kind">Items</div>
      <div class="mb-c bal">Stock Value</div>
    </div>
    ${places.map(place_row).join('')}

    <div class="mb-head-row gdstockhead">
      <div class="mb-c nm">Item</div>
      <div class="mb-c cat">${esc(places[0].name)}</div>
      <div class="mb-c kind">${esc(places[1]?.name ?? '-')}</div>
      <div class="mb-c bal">All locations</div>
    </div>
    <div class="mb-rows">
      ${items.map(row).join('')}
    </div>
  </div>

  ${pendingActions()}
</div>`;
}
