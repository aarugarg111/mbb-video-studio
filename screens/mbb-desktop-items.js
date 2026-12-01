import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { formatINR } from '../src/money.js';
import { isLow } from './items.js';
import { itemsFor, lowStockFor } from './items.js';
import { codeFor, unitValue } from './godowns.js';
import { sidebar, topActions, referralStrip, pendingActions } from './mbb-desktop-chrome.js';

export const name = 'mbb-desktop-items';

/* Inventory on a laptop (reference/frames/dsk-mbb-10.png): stock value, what
 * is running low and what is about to expire, across the top of the table.
 *
 * The three figures are derived from the recipe's own items rather than
 * written down, so a script that says "paanch item khatam hone wale hain" can
 * make that true by giving five items a small stock - and the number on screen
 * follows.
 *
 * BULK ACTIONS and the item's code added from the product demo in Downloads,
 * "Billing Software for Wholesalers - Product Demo (Long Form)", at 0:45,
 * read off the 4K frame:
 *
 *   - A CHECKBOX on every row and one in the header. Bulk Actions was a
 *     button with nothing to act on until this existed.
 *   - The columns, in the app's order: Item Name (sortable), Item Code,
 *     Stock QTY (sortable), Selling Price, Purchase Price. This screen had
 *     the two prices the other way round and no code at all.
 *   - The item's GROUP under its name, as a grey chip, and the code built
 *     from that group - FMCG005. A shop without groups has neither, which is
 *     most shops; the chip is not invented to fill the space.
 *   - Stock carries its unit: 95 BOX, 30 CTN, 193 PCS. A wholesaler sells
 *     cartons, and a column reading "95" alone does not say of what.
 *
 * DISCLOSED: the recording is zoomed on the table, so the three stat cards
 * above the bar are from the earlier reference frame rather than from this
 * demo, and whether the running app still shows them there is not something
 * this frame can settle.
 */
export const device = 'desktop';

/* Where the camera rests. A 16:9 window inside a 9:16 video has to be pushed
 * in on to fill the picture, and what goes out of frame when it is should be
 * chrome rather than content - so the camera sits right of the rail. */
/* Six columns wide, the name at one end and the purchase price at the other,
 * so the camera is told to keep the whole table across the picture - the same
 * reason the reports and the sales list ask for it. Measured, not guessed. */
export const focus = { x: 419, y: 203, fit: 580 };
export const url = 'mybillbook.in/app/home/items';

/* Coordinates are in the desktop's 720x540 space and are MEASURED. */
export const targets = {
  /* The rail's own button, where a laptop bill starts. */
  'create-sales-invoice': { x: 63, y: 46 },
  'create-item': { x: 673, y: 165 },
  'low-stock': { x: 423, y: 119 },
  'item-row-0': { x: 423, y: 241 },
  'item-row-1': { x: 423, y: 273 },
  'item-row-2': { x: 423, y: 305 },
  'item-row-3': { x: 423, y: 337 },
  'item-row-4': { x: 423, y: 369 },
  'bulk-actions': { x: 583, y: 166 },
  'select-all': { x: 156, y: 201 }
};

/* Tapping Low Stock narrows the table, the same way the phone's pill does;
 * the header's box ticks the rows Bulk Actions would act on. */
export const tapEffects = { 'low-stock': { lowStock: 1 }, 'select-all': { ticked: 1 } };

/* A shop's shelf is longer than a window, here too. */
export const scrolls = true;

/* These move with the list. Everything else on the screen stays put, so only
 * these have the scroll taken off them when the camera is told where to go. */
export const scrollingTargets = ['item-row-0', 'item-row-1', 'item-row-2', 'item-row-3', 'item-row-4'];

export function render(data, state) {
  const all = itemsFor(data);
  /* Measured against a render, in this screen's own pixels: a row is 27 tall
   * and the table shows about 175 of them under its header. */
  const ROW = 27, VISIBLE = 175;
  /* From the shop, not from the rows that fitted - see lowStockFor. */
  const low = lowStockFor(data);
  const onlyLow = Number(state?.lowStock ?? 0) > 0;
  const ticked = Number(state?.ticked ?? 0) > 0;
  /* NOT DRAWN: the group filter chip the demo shows beside the search box,
     "FMCG (10)" with a cross. A chip saying a group is being filtered on,
     over a table still showing every other group, is a screen contradicting
     itself - and this list is the recipe's own shelf, which the studio does
     not filter. The chip belongs with a filter, and the filter belongs with
     a script that asks for one. */
  const rows = onlyLow ? low : all;
  const room = Math.max(0, rows.length * ROW - VISIBLE);
  const scroll = Math.min(room, Math.max(0, Number(state?.scroll ?? 0)));

  /* Valued the way the app values it - at the selling price. See unitValue. */
  const stockValue = all.reduce((t, i) => t + (unitValue(i) * Number(i.stock ?? 0)), 0);

  const card = (label, value, icon, kind, id) => `
    <div class="mb-stat ${kind}" ${id ? `id="${id}"` : ''}>
      <div class="mb-stat-k"><span class="ico">${icons[icon](11)}</span>${esc(label)}</div>
      <div class="mb-stat-v">${esc(value)}</div>
    </div>`;

  const row = (item, i) => `
    <div class="mb-row itm-row" id="item-row-${i}">
      <div class="mb-c tick"><span class="tickbox${ticked ? ' on' : ''}">${ticked ? icons.check(9) : ''}</span></div>
      <div class="mb-c nm">
        <div class="itm-name">${esc(item.name)}</div>
        ${item.category ? `<span class="itm-cat">${esc(item.category)}</span>` : ''}
      </div>
      <div class="mb-c code">${esc(codeFor(item, i))}</div>
      <div class="mb-c gdq ${isLow(item) ? 'low' : ''}">${Number(item.stock ?? 0)} ${esc(item.unit || 'PCS')}</div>
      <div class="mb-c gdq">${formatINR(item.rate ?? 0)}</div>
      <div class="mb-c gdq">${formatINR(item.purchase ?? 0)}</div>
    </div>`;

  return `
<div class="screen mbscreen">
  ${sidebar(data?.business?.name, 'Items', 'Inventory')}

  <div class="mb-main">
    <div class="mb-top">
      <div class="mb-title">Items</div>
      ${topActions([
        { label: 'Manage Offer', icon: 'rupeeCircle', kind: 'ghost' },
        { label: 'Reports', icon: 'ledger', kind: 'ghost' }
      ])}
    </div>

    ${referralStrip()}

    <div class="mb-stats">
      ${card('Stock Value', formatINR(stockValue), 'navItems', 'all')}
      ${card('Low Stock', String(low.length), 'warning', onlyLow ? 'low on' : 'low', 'low-stock')}
      ${card('Items Expiring (30 days)', '0', 'clock', 'pay')}
    </div>

    <div class="mb-bar">
      <div class="mb-search"><span class="ico">${icons.search(11)}</span>Search by Item Name, Item Code</div>
      <div class="mb-bulk">
        <div class="mb-abtn ghost" id="bulk-actions"><span class="ico">${icons.sliders(11)}</span>Bulk Actions <span class="ico mb-chev">${icons.chevDown(9)}</span></div>
      </div>
      <div class="mb-abtn primary" id="create-item">Create Item</div>
    </div>

    <div class="mb-head-row itm-row">
      <div class="mb-c tick" id="select-all">
        <span class="tickbox${ticked ? ' on' : ''}">${ticked ? icons.check(9) : ''}</span>
      </div>
      <div class="mb-c nm">Item Name <span class="ico mb-sort">${icons.sliders(8)}</span></div>
      <div class="mb-c code">Item Code</div>
      <div class="mb-c gdq">Stock QTY <span class="ico mb-sort">${icons.sliders(8)}</span></div>
      <div class="mb-c gdq">Selling Price</div>
      <div class="mb-c gdq">Purchase Price</div>
    </div>
    <div class="mb-rowscroll">
    <div class="mb-rows" style="transform: translateY(${(-scroll).toFixed(1)}px)">
      ${rows.length
        ? rows.map(row).join('')
        : '<div class="mb-empty">Nothing is running low.</div>'}
    </div>
    </div>
  </div>

  ${pendingActions()}
</div>`;
}
