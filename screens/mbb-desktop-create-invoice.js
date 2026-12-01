import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { formatINR, summarise } from '../src/money.js';
import { invoiceOf } from '../src/invoice.js';
import { miraPanel, itemPicker } from './mbb-desktop-chrome.js';

export const name = 'mbb-desktop-create-invoice';

/* Create Sales Invoice on a laptop (reference/frames/dsk-mbb-22.png and
 * dsk-mbb-28.png).
 *
 * Rebuilt, because the first version had the wrong idea of what billing on a
 * laptop IS. It drew Mira AI's autofill panel and little else, so the only way
 * to make a bill in a laptop video was to drop a supplier's document on it and
 * let the AI read it. That is a feature of this screen, not the screen: the
 * ordinary way is the same as on the phone - open the form, add items, save -
 * and a script that says "bill banao" meant that one.
 *
 * So this is the form: the party across the top, the item table down the
 * middle, the money down the right, and the "Add Items to Bill" window over
 * all of it while the items are being picked. Mira's panel stays where the app
 * keeps it, at the left.
 *
 * It reads the SAME state the phone's create-invoice does - state.items is a
 * per-item 0..1, state.typed is the search text, state.bill the running
 * summary - so a recipe's addItem beats mean the same thing in both shapes,
 * and the two cannot come to disagree about what a bill adds up to.
 */
export const device = 'desktop';
export const url = 'mybillbook.in/app/home/vouchers/sales_invoice/create';

/* The form is full width with Mira's panel on one side and the totals on the
 * other, and both edges carry something a clip taps, so the camera holds the
 * whole window rather than pushing in. */
export const focus = { x: 360, y: 203, scale: 1 };

/* Coordinates are in the desktop's 720x405 space and are MEASURED. */
export const targets = {
  /* RE-MEASURED. Mira's panel had been rebuilt since these were taken and
     nothing said so: Upload was out by 54 of this screen's pixels and Proceed
     by 72, which is most of the height of a button. The ring was landing on
     the panel near them rather than on either. */
  'add-item': { x: 296, y: 231 },
  'item-search': { x: 261, y: 94 },
  'add-item-0': { x: 585, y: 163 },
  'add-item-1': { x: 585, y: 195 },
  'add-to-bill': { x: 572, y: 363 },
  'save': { x: 691, y: 19 },
  'add-party': { x: 192, y: 71 },
  'upload': { x: 75, y: 131 },
  'proceed': { x: 75, y: 186 },
  /* The Invoice Details panel, COPIED from the demo at 1:20. */
  'repeat-invoice': { x: 450, y: 64 },
  'add-due-date': { x: 415, y: 133 },
  'scan-barcode': { x: 485, y: 231 }
};

/* How long this screen needs to be on camera for what it shows to land.
 * the shot IS the change: empty outlines before the upload tap, a filled form after, and both halves have to be seen.
 *
 * It was a sentence in the briefing, which means it held only for as long
 * as the model chose to follow it. Here it is a property of the screen,
 * so the briefing states it from the data and the studio can check it.
 * Same idea as `scrolls`: the screen knows, nobody else does. */
export const needsSeconds = 4;

/* "+ Add Item" opens the picker and "Add to Bill" closes it over a filled
 * table. Mira's two buttons fill the same table the other way round. */
export const tapEffects = {
  'add-item': { picker: 1 },
  'add-to-bill': { picker: 0 },
  'upload': { filled: 1, picker: 0 },
  'proceed': { filled: 1, picker: 0 },
  /* The one switch that changes what this screen IS: a bill becomes a
     standing instruction, and the app renames the page to say so. */
  'repeat-invoice': { repeat: 1 }
};

/* Taps that hide the thing being tapped, so the picker waits for the ring.
 *
 * "+ Add Item" is not removed by opening the picker - it is still in the page
 * - but the picker is laid over the middle of the screen and the button is
 * underneath it. The ring was drawn in the middle of an open dialog, pointing
 * at nothing. Add to Bill is the other way round: it IS a button of the picker
 * it closes, so the ring was left on the filled table behind it.
 *
 * Upload and Proceed close the picker too, but they are Mira's buttons in the
 * panel beside it and are still in view afterwards. See src/timeline.js. */
export const dismisses = ['add-item', 'add-to-bill'];

/* "Repeat this Invoice" - the standing order behind the switch.
 *
 * COPIED from the product demo in Downloads at 1:20 and 1:22. Flicking the
 * switch renames the page "Create Automated Sales Invoice" and swaps the
 * Invoice Details panel: Invoice Prefix / Invoice Number / Sales Invoice Date
 * become Start Date / End Date / Repeat Every / Payment Terms, with a note
 * naming the day the next bill goes out and an amber box counting how many
 * bills the period will produce.
 *
 * The count is WORKED OUT, never written down. The demo reads "52 invoices"
 * for one invoice a week across a year, and 52 is what this arithmetic gives -
 * so a recipe that asks for one a month gets 12 on screen instead of a figure
 * copied off somebody else's recording.
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* dd/mm/yyyy, the way every other screen stores a date, read back as a real
 * date. Anything unparseable falls back to today rather than to NaN. */
export function dateOf(stamp) {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(stamp ?? '').trim());
  if (!m) return new Date();
  return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
}

/* "19 Nov 2026" - the long form the Invoice Details panel uses, which is not
 * the short form the bill itself carries. */
export function longDate(d) {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

const DAYS_PER = { Days: 1, Weeks: 7, Months: 30, Years: 365 };

export function repeatPlan(data) {
  const r = data?.invoice?.repeat ?? {};
  const every = Math.max(1, Math.round(Number(r.every ?? 1)) || 1);
  const unit = DAYS_PER[r.unit] ? r.unit : 'Weeks';
  /* How long the standing order runs for, in months. A year by default,
     which is what the demo sets up. */
  const months = Math.max(1, Math.round(Number(r.months ?? 12)) || 12);
  const terms = Math.max(0, Math.round(Number(r.terms ?? 30)) || 0);

  const start = dateOf(data?.invoice?.date);
  const end = new Date(start.getFullYear(), start.getMonth() + months, start.getDate());
  const step = every * DAYS_PER[unit];
  const next = new Date(start.getFullYear(), start.getMonth(), start.getDate() + step);
  const span = Math.round((end - start) / 86400000);
  const count = Math.max(1, Math.floor(span / step));

  return { start, end, next, every, unit, terms, count, months };
}

export function render(data, state) {
  const inv = invoiceOf(data ?? {});
  const items = Array.isArray(data?.items) ? data.items : [];
  const progress = state?.items ?? [];
  const picker = Number(state?.picker ?? 0) > 0;
  /* Mira's autofill puts every line on the bill at once. */
  const filled = Number(state?.filled ?? 0) > 0;
  const typed = state?.typed ?? '';
  /* The switch turns a bill into a standing order, and the app says so in
     its own title. */
  const repeating = Number(state?.repeat ?? 0) > 0;
  const plan = repeatPlan(data ?? {});
  const onBill = i => filled || (progress[i] ?? 0) > 0.001;

  const chosen = items.filter((_, i) => onBill(i));
  const sums = chosen.length ? summarise(chosen) : summarise([]);
  const party = data?.party?.name || '';
  /* The app names the halves - SGST @6%, CGST @6% - and can only do that
     when the bill is at one rate. A mixed bill gets the plain labels rather
     than a rate that is true of only some of the lines. */
  const rates = [...new Set(chosen.map(i => Number(i.gst ?? 0)))];
  const gstRate = rates.length === 1 ? rates[0] : 0;

  const line = (item, n) => `
    <div class="mb-irow">
      <div class="mb-ic no">${n}</div>
      <div class="mb-ic nm">${esc(item.name)}</div>
      <div class="mb-ic qty">${Number(item.qty ?? 1)} ${esc(item.unit || 'PCS')}</div>
      <div class="mb-ic rate">${formatINR(item.rate ?? 0)}</div>
      <div class="mb-ic disc">-</div>
      <div class="mb-ic tax">${Number(item.gst ?? 0)}%</div>
      <div class="mb-ic amt">${formatINR((Number(item.rate) || 0) * (Number(item.qty) || 1))}</div>
    </div>`;

  const money = (label, value, kind = '') => `
    <div class="mb-tot-row ${kind}"><span>${esc(label)}</span><span>${formatINR(value)}</span></div>`;

  return `
<div class="screen mbscreen form">
  <div class="mb-form-bar">
    <span class="ico">${icons.back(11)}</span><span class="mb-exit">Exit</span>
    <div class="mb-title sm">Create ${repeating ? 'Automated ' : ''}Sales Invoice</div>
    <div class="mb-mode"><span class="on">Edit Mode</span><span>Preview Mode</span></div>
    <span class="mb-icobtn sm">${icons.settings(10)}</span>
    <div class="mb-abtn ghost">Save &amp; New</div>
    <div class="mb-abtn primary" id="save">Save</div>
  </div>

  <div class="mb-form-body">
    ${miraPanel(filled, true)}

    <div class="mb-form-main">
      <div class="mb-party-row">
        <div class="mb-party">
          <!-- The id is on the words, not on the card. The card stretches to
               whatever the Invoice Details panel beside it is tall, so its
               middle is empty space below the name and the ring landed
               there. -->
          <div class="mb-party-in" id="add-party">
            <div class="mb-field-k">Bill To</div>
            <div class="mb-party-nm">${party ? esc(party) : '<span class="mb-blank"></span>'}</div>
            ${data?.party?.address ? `<div class="mb-party-sub">${esc(data.party.address)}</div>` : ''}
          </div>
        </div>
        <div class="mb-party">
          <div class="mb-field-k">Ship To</div>
          <div class="mb-party-nm">${party ? esc(party) : '<span class="mb-blank"></span>'}</div>
        </div>
        <div class="mb-invd">
          <div class="mb-invd-top">
            <span class="mb-invd-k">Invoice Details</span>
            <div class="grow"></div>
            <!-- Switch and words together carry the id: the switch alone is a
                 10px track whose middle is its own background, and a person
                 pointing at this points at the whole thing. -->
            <span class="mb-invd-sw" id="repeat-invoice">
              <span class="mb-switch${repeating ? ' on' : ''}"><i></i></span>
              <span class="mb-invd-lbl">Repeat this Invoice</span>
            </span>
            <span class="mb-icobtn sm">${icons.settings(9)}</span>
          </div>
          ${repeating ? `
            <div class="mb-invd-grid">
              <div class="mb-field set"><div class="mb-field-k">Start Date</div><div class="mb-field-v"><span class="ico">${icons.calendar(9)}</span>${esc(longDate(plan.start))}</div></div>
              <div class="mb-field set"><div class="mb-field-k">End Date</div><div class="mb-field-v"><span class="ico">${icons.calendar(9)}</span>${esc(longDate(plan.end))}</div></div>
              <div class="mb-field set"><div class="mb-field-k">Repeat Every</div><div class="mb-field-v">${plan.every} <span class="mb-invd-unit">${esc(plan.unit)} <span class="ico">${icons.chevDown(8)}</span></span></div></div>
              <div class="mb-field set"><div class="mb-field-k">Payment Terms</div><div class="mb-field-v">${plan.terms} <span class="mb-invd-unit">Days</span></div></div>
            </div>
            <div class="mb-invd-note">Note : Next Invoice will be generated on ${esc(longDate(plan.next))}</div>
            <div class="mb-invd-box"><span class="ico">${icons.info(10)}</span><span><b>${plan.count} invoices</b> will be created in this period. Invoice numbers are assigned automatically when each one is generated.</span></div>
          ` : `
            <div class="mb-invd-grid three">
              <div class="mb-field set"><div class="mb-field-k">Invoice Prefix</div><div class="mb-field-v">${esc(String(inv.prefix ?? 'CB/SL/25-26/'))}</div></div>
              <div class="mb-field set"><div class="mb-field-k">Invoice Number</div><div class="mb-field-v">${esc(String(inv.number))}</div></div>
              <div class="mb-field set"><div class="mb-field-k">Sales Invoice Date</div><div class="mb-field-v"><span class="ico">${icons.calendar(9)}</span>${esc(longDate(dateOf(inv.date)))}</div></div>
            </div>
            <div class="mb-duedate" id="add-due-date">+ Add Due Date</div>
          `}
        </div>
      </div>

      <div class="mb-items-k">Add Items to Bill</div>

      <div class="mb-ihead">
        <div class="mb-ic no">NO</div>
        <div class="mb-ic nm">ITEMS</div>
        <div class="mb-ic qty">QTY</div>
        <div class="mb-ic rate">PRICE/ITEM (&#8377;)</div>
        <div class="mb-ic disc">DISCOUNT</div>
        <div class="mb-ic tax">TAX</div>
        <div class="mb-ic amt">AMOUNT (&#8377;)</div>
      </div>

      <div class="mb-ilist">
        ${chosen.map((item, n) => line(item, n + 1)).join('')}
        <div class="mb-additem-row">
          <span class="mb-additem" id="add-item">+ Add Item</span>
          <span class="mb-barcode" id="scan-barcode"><span class="ico">${icons.scan(9)}</span>Scan Barcode</span>
        </div>
      </div>

      <div class="mb-subtotal"><span>Subtotal</span><span>${formatINR(sums.total)}</span></div>
    </div>

    <div class="mb-form-money">
      <div class="mb-tot-link"><span class="ico">${icons.plus(8)}</span>Add Additional Charges</div>
      ${money('Taxable Amount', sums.taxable)}
      ${money(`SGST${gstRate ? ` @${gstRate / 2}%` : ''}`, sums.sgst)}
      ${money(`CGST${gstRate ? ` @${gstRate / 2}%` : ''}`, sums.cgst)}
      <div class="mb-tot-link"><span class="ico">${icons.plus(8)}</span>Add Discount</div>
      <div class="mb-tot-rule"></div>
      ${money('Total Amount', sums.total, 'big')}
      ${money('Total Amount Received', 0)}
      ${money('Balance Amount', sums.total, 'due')}
    </div>
  </div>

  <div class="mb-keys">
    <span class="mb-keys-k">Keyboard Shortcuts :</span>
    <span>Change Quantity <b>Enter</b></span>
    <span>Move between items <b>&#8593;</b><b>&#8595;</b></span>
  </div>

  ${picker ? itemPicker({ items, onBill, typed, chosen, total: sums.total }) : ''}
</div>`;
}
