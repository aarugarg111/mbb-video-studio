import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { formatINR } from '../src/money.js';
import { itemsFor } from './items.js';
import { spread, codeFor, unitValue } from './godowns.js';
import { atPlace } from './godown-stock.js';
import { sidebar, pendingActions } from './mbb-desktop-chrome.js';

export const name = 'mbb-desktop-godowns';

/* Godown (Warehouse) on a laptop - the page as the app really draws it.
 *
 * REBUILT TWICE. The first version was invented from the Items page. The
 * second was built from myBillBook's marketing render of this page: godowns
 * as cards across the top, with a column per godown in the table. Then the
 * product demo turned up - "Billing Software for Wholesalers - Product Demo
 * (Long Form)", the screen recording at 1:48-1:56 - and the running app does
 * something else again:
 *
 *   - ONE godown at a time, chosen from a select at the top. Beside it a
 *     green "Main Godown" chip when the chosen one is the main, the godown's
 *     address, and edit and delete buttons for it.
 *   - Opening the select shows a list headed "Active Godown".
 *   - The table below is that godown's stock, with a CHECKBOX on every row:
 *     Item name, Item Code, Item Batch, Stock QTY, Stock Value, Selling
 *     Price, Purchase Price.
 *   - "Transfer Stock" is an outlined button that acts on the ticked rows,
 *     and before anything is ticked it says so in a tooltip: "Select items
 *     to transfer stock".
 *
 * CORRECTED against the un-zoomed frame of the same page, at 1:55. It shows
 * the top of the page after all, so three guesses can go:
 *
 *   - The heading is "Godown Management" - which the feature page had right
 *     - and the button beside it reads "Create Godown", not "Add Godown".
 *   - A line of small print sits centred above the picker: "Serialized items
 *     are not shown here".
 *   - The table has SEVEN columns, not five: Item name, Item Code, Item
 *     Batch, Stock QTY, Stock Value, Selling Price, Purchase Price. Item
 *     Batch and Purchase Price were both missing.
 *
 * The cards were prettier. They were also not what a customer opening the
 * app sees, and a support clip that shows a page they cannot find is worse
 * than no clip. A marketing render is a picture of an idea; a screen
 * recording is the product.
 *
 * DISCLOSED: the recording is zoomed in on each control in turn, so the
 * PARTS are certain and their exact spacing on a full page is not. The
 * heading is the one the feature page gives, because the recording never
 * shows the top of the page.
 */
export const device = 'desktop';
export const url = 'mybillbook.in/app/home/items/godown';

/* Seven columns, the name at one end and the purchase price at the other,
 * so the camera is told to keep the whole table across the picture - the same
 * reason the items page and the sales list ask for it. */
export const focus = { x: 423, y: 203, fit: 580 };

/* Coordinates are in the desktop's 720x405 space and are MEASURED. */
export const targets = {
  'godown-select': { x: 259, y: 103 },
  'godown-0': { x: 221, y: 163 },
  'godown-1': { x: 221, y: 193 },
  'add-godown': { x: 351, y: 22 },
  'transfer-stock': { x: 659, y: 147 },
  'item-row-0': { x: 423, y: 259 },
  'item-row-1': { x: 423, y: 291 },
  'item-row-2': { x: 423, y: 323 },
  'item-row-3': { x: 423, y: 355 }
};

/* Opening the picker, and choosing the other place. Two beats a clip can
 * play without leaving the page. */
export const tapEffects = {
  'godown-select': { picking: 1 },
  /* Choosing one shuts the list and swaps the table under it. */
  'godown-0': { place: 0, picking: 0 },
  'godown-1': { place: 1, picking: 0 },
  'item-row-0': { ticked: 1 }
};

/* The list drops over the table, so the ring finishes on the select first. */
/* All three take away what they were drawn on: the select opens the list
 * over itself, and choosing an entry takes the list away. */
export const dismisses = ['godown-select', 'godown-0', 'godown-1'];

export function render(data, state) {
  const places = spread(data);
  const place = Number(state?.place ?? 0) === 1 && places.length > 1 ? 1 : 0;
  const here = places[place];
  const picking = Number(state?.picking ?? 0) > 0;
  const ticked = Number(state?.ticked ?? 0) > 0;
  const items = itemsFor(data).slice(0, 4);

  const row = (item, i) => `
    <div class="mb-row gdw-row" id="item-row-${i}">
      <div class="mb-c tick"><span class="tickbox${ticked && i === 0 ? ' on' : ''}">${ticked && i === 0 ? icons.check(9) : ''}</span></div>
      <div class="mb-c nm">${esc(item.name)}</div>
      <div class="mb-c code">${esc(codeFor(item, i))}</div>
      <!-- Empty unless the recipe gives the item a batch, which is what the
           app shows for the biscuits in the recording. A batch number
           invented to fill the column would be a batch number on camera. -->
      <div class="mb-c code">${esc(item.batch ?? '')}</div>
      <div class="mb-c gdq">${atPlace(item, place).toFixed(0)} ${esc(item.unit || 'PCS')}</div>
      <div class="mb-c gdq">${formatINR(Math.round(atPlace(item, place) * unitValue(item)))}</div>
      <div class="mb-c gdq">${formatINR(item.rate ?? 0)}</div>
      <div class="mb-c gdq">${formatINR(item.purchase ?? 0)}</div>
    </div>`;

  return `
<div class="screen mbscreen">
  ${sidebar(data?.business?.name, 'Items', 'Godowns')}

  <div class="mb-main">
    <div class="mb-top">
      <div class="mb-title">Godown Management</div>
      <div class="mb-abtn primary" id="add-godown">Create Godown</div>
    </div>

    <!-- The app's own small print, centred over the page: a serialised item
         is tracked one piece at a time and so has no single stock figure to
         put in this table. -->
    <div class="gdserial">Serialized items are not shown here</div>

    <!-- One godown at a time, picked here. The chip is the app's own way of
         saying which one the business started with. -->
    <div class="gdpick">
      <div class="gdsel" id="godown-select">
        <span class="grow">${esc(here.name)}</span>
        <span class="ico">${icons.chevDown(12)}</span>
      </div>
      ${place === 0 ? '<span class="gdmain">Main Godown</span>' : ''}
      <span class="gdaddr">${esc(here.address || here.city || '')}</span>
      <span class="gdact">${icons.edit(12)}</span>
      <span class="gdact del">${icons.trash(12)}</span>

      <!-- Hung off the picker itself. Positioned against the whole screen it
           landed under the rail, because the rail is part of the screen and
           the page is not. -->
      ${picking ? `
        <div class="gdlist">
          <div class="gdlist-h">Active Godown</div>
          <!-- The entries carry ids, so a clip can actually choose one. The
               picker could be opened and not answered: it had no way to
               close and nothing behind it, which on camera is a menu that
               drops over the table and stays there.
               The id is on the NAME, not the row: a row is the list's width
               and a godown's name is half of it, so a tap measured on the
               row landed in the blank space beside the words. -->
          ${places.map((p, i) => `<div class="gdlist-i${i === place ? ' on' : ''}">${i < 2 ? `<span id="godown-${i}">${esc(p.name)}</span>` : esc(p.name)}</div>`).join('')}
        </div>` : ''}
    </div>

    <div class="mb-bar">
      <div class="mb-search"><span class="ico">${icons.search(11)}</span>Search Item, Item Code</div>
      <div class="mb-abtn blue" id="transfer-stock"><span class="ico">${icons.sync(11)}</span>Transfer Stock</div>
    </div>
    ${ticked ? '' : '<div class="gdtip">Select items to transfer stock</div>'}

    <div class="mb-head-row gdw-head-row">
      <div class="mb-c tick"><span class="tickbox"></span></div>
      <div class="mb-c nm">Item name</div>
      <div class="mb-c code">Item Code</div>
      <div class="mb-c code">Item Batch</div>
      <div class="mb-c gdq">Stock QTY</div>
      <div class="mb-c gdq">Stock Value</div>
      <div class="mb-c gdq">Selling Price</div>
      <div class="mb-c gdq">Purchase Price</div>
    </div>
    <div class="mb-rows">
      ${items.map(row).join('')}
    </div>
  </div>

  ${pendingActions()}
</div>`;
}
