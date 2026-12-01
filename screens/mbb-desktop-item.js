import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { formatINR } from '../src/money.js';
import { itemsFor, isLow, DEFAULT_LOW_AT } from './items.js';
import { codeFor, unitValue } from './godowns.js';
import { sidebar, pendingActions } from './mbb-desktop-chrome.js';

export const name = 'mbb-desktop-item';

/* One item, opened - the page behind a row in the Items list.
 *
 * The studio could show the list of items and the form that adds one, and
 * then stopped at the door. Everything a wholesaler opens an item FOR - what
 * it cost, what it sells for, what is left, what tax it carries - was
 * unfilmable, and that is most of what a stock or a pricing script is about.
 *
 * COPIED from the product demo in Downloads, "Billing Software for
 * Wholesalers - Product Demo (Long Form)", at 1:04. The recording is 4K, so
 * the page is legible when the frame is cropped, and every label below is
 * read off it rather than remembered:
 *
 *   - The item's name, an In Stock chip, then Print Barcode, Adjust Stock,
 *     Edit and a delete button.
 *   - Four tabs: Item Details, Stock Details, Party Wise Report, Godown.
 *   - GENERAL DETAILS: Item Name; Item Code and Category; Current Stock and
 *     Stock Value (with an info mark); Low Stock Quantity and Low Stock
 *     Warning, Enabled in green; Item Description.
 *   - PRICING DETAILS: Sales Price and Purchase Price, each with a small
 *     "With Tax" beside the figure; GST Tax Rate; HSN Code and Secondary
 *     Unit.
 *   - CUSTOM FIELDS: whatever the shop has added - Size, Colour, Design in
 *     the recording.
 *   - Left of the page, the search the shop typed and the matching item,
 *     with its stock on the right of the row.
 *
 * Only the Item Details tab is in the recording. The other three are drawn
 * because the app draws them, and nothing is behind them: a tap there would
 * promise a page this studio has never seen.
 *
 * Every figure is the recipe's own item. A script that says an item is down
 * to twenty cartons gets a page that says twenty cartons.
 */
export const device = 'desktop';
export const url = 'mybillbook.in/app/home/items';

/* Two cards side by side, the name at one end and the pricing at the other,
 * so the camera is told to keep the width - see src/camera.js. */
export const focus = { x: 423, y: 203, fit: 594 };

/* Coordinates are in the desktop's 720x405 space and are MEASURED. */
export const targets = {
  'print-barcode': { x: 504, y: 23 },
  'adjust-stock': { x: 588, y: 23 },
  'edit-item': { x: 654, y: 23 },
  back: { x: 274, y: 23 },
  'result-0': { x: 190, y: 91 }
};

export const needsSeconds = 4;

/* Which of the shop's items the page is about. The first, unless a shot says
 * otherwise - a script about one item puts it first in the recipe. */
export function itemOf(data, state) {
  const all = itemsFor(data);
  const at = Math.max(0, Math.min(all.length - 1, Number(state?.item ?? 0) || 0));
  return { item: all[at] ?? {}, at, all };
}

export function render(data, state) {
  const { item, at } = itemOf(data, state);
  const unit = item.unit || 'PCS';
  const stock = Number(item.stock ?? 0);
  const lowAt = Number(item.lowAt ?? DEFAULT_LOW_AT);
  const low = isLow(item);

  const field = (label, value, extra = '') => `
    <div class="it-f">
      <div class="it-k">${esc(label)}${extra}</div>
      <div class="it-v">${value}</div>
    </div>`;

  /* The small grey "With Tax" the app prints beside a price. */
  const price = n => `${formatINR(n)} <span class="it-tax">With Tax</span>`;

  const custom = item.custom && typeof item.custom === 'object' ? item.custom : null;

  return `
<div class="screen mbscreen">
  ${sidebar(data?.business?.name, 'Items', 'Inventory')}

  <!-- The shop searched for the item and this is what came back. One result,
       because the page it opened is the item it searched for. -->
  <div class="it-find">
    <div class="mb-search"><span class="ico">${icons.search(10)}</span>${esc(String(item.name ?? '').slice(0, 10).toLowerCase())}<span class="grow"></span><span class="ico">${icons.close(8)}</span></div>
    <div class="it-new">+ Create Item</div>
    <div class="it-hit" id="result-0">
      <span class="grow">${esc(item.name ?? 'Item')}</span>
      <span class="it-hit-q">${stock}${esc(unit)}</span>
    </div>
  </div>

  <div class="mb-main it-main">
    <div class="mb-top it-top">
      <span class="it-back" id="back">${icons.back(12)}</span>
      <div class="mb-title">${esc(item.name ?? 'Item')}</div>
      <span class="it-chip${low ? ' low' : ''}">${low ? 'Low Stock' : 'In Stock'}</span>
      <span class="grow"></span>
      <div class="mb-abtn ghost" id="print-barcode"><span class="ico">${icons.barcode(10)}</span>Print Barcode</div>
      <div class="mb-abtn ghost" id="adjust-stock"><span class="ico">${icons.sync(10)}</span>Adjust Stock</div>
      <div class="mb-abtn ghost" id="edit-item"><span class="ico">${icons.edit(10)}</span>Edit</div>
      <span class="gdact del">${icons.trash(11)}</span>
    </div>

    <div class="pt-tabs it-tabs">
      <div class="pt-tab on"><span class="ico">${icons.docSettings(9)}</span>Item Details</div>
      <div class="pt-tab"><span class="ico">${icons.navItems(9)}</span>Stock Details</div>
      <div class="pt-tab"><span class="ico">${icons.ledger(9)}</span>Party Wise Report</div>
      <div class="pt-tab"><span class="ico">${icons.store(9)}</span>Godown</div>
    </div>

    <div class="it-cards">
      <div class="it-card">
        <div class="it-head"><span class="ico">${icons.docSettings(10)}</span>General Details</div>
        <div class="it-grid">
          ${field('Item Name', esc(item.name ?? 'Item'))}
          <div class="it-f"></div>
          ${field('Item Code', esc(codeFor(item, at)))}
          ${field('Category', esc(item.category || '-'))}
          ${field('Current Stock', `${stock} ${esc(unit)}`)}
          ${field('Stock Value', formatINR(Math.round(stock * unitValue(item))), `<span class="it-i">${icons.info(8)}</span>`)}
          ${field('Low Stock Quantity', `${lowAt} ${esc(unit)}`)}
          ${field('Low Stock Warning', '<span class="it-on">Enabled</span>')}
          ${field('Item Description', esc(item.description || '-'))}
        </div>
      </div>

      <div class="it-side">
        <div class="it-card">
          <div class="it-head"><span class="ico">${icons.rupeeCircle(10)}</span>Pricing Details</div>
          <div class="it-grid">
            ${field('Sales Price', price(item.rate ?? 0))}
            ${field('Purchase Price', price(item.purchase ?? 0))}
            ${field('GST Tax Rate', `${Number(item.gst ?? 0)}%`)}
            <div class="it-f"></div>
            ${field('HSN Code', esc(String(item.hsn ?? '-')))}
            ${field('Secondary Unit', esc(item.unit2 || '-'))}
          </div>
        </div>

        <!-- Only a shop that has added custom fields has this card. Drawing
             Size, Colour and Design for a shop that sells sugar would be the
             demo's own shop showing through. -->
        ${custom ? `
          <div class="it-card">
            <div class="it-head"><span class="ico">${icons.sliders(10)}</span>Custom Fields</div>
            <div class="it-grid three">
              ${Object.entries(custom).slice(0, 3)
                .map(([k, v]) => field(k, esc(String(v)))).join('')}
            </div>
          </div>` : ''}
      </div>
    </div>
  </div>

  ${pendingActions()}
</div>`;
}
