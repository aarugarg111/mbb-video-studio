import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { formatINR } from '../src/money.js';
import { sidebar } from './mbb-desktop-chrome.js';

export const name = 'mbb-desktop-party';

/* One party, opened - the page behind a name in the Parties list.
 *
 * The studio could show the list of parties and the form that adds one, and
 * then stopped at the door. Everything a wholesaler opens a party FOR - what
 * they owe, since when, and every voucher between you - was unfilmable, and
 * that is most of what a collections or credit script is about.
 *
 * Built from the product demo in Downloads, "Billing Software for
 * Wholesalers - Product Demo (Long Form)", at 2:40 and 2:56:
 *
 *   - Four tabs: Transactions, Profile, Ledger (Statement), Item Wise
 *     Report, with SharedLedger over at the right.
 *   - TRANSACTIONS is a filtered list of vouchers - Last 7 days, Select
 *     Transaction Type, Select Status - with Date, Transaction Type,
 *     Transaction Number, Amount and Status, Unpaid in red.
 *   - LEDGER (STATEMENT) puts four figures across the top - Total Payable,
 *     Overdue, Total Sales, Total Received - then Download Excel, Print PDF
 *     and Share, then the statement itself: Date, Voucher, Sr No, Payment
 *     Mode, Credit, Debit, Balance, Due Date (Overdue by), running from an
 *     Opening Balance to a Closing Balance.
 *   - The button top right follows the party: Create Purchase Invoice for a
 *     supplier, as in the demo.
 *
 * Every figure here is worked out from the party's own balance rather than
 * copied off the recording, so a script that says what somebody owes makes
 * the statement say it too.
 *
 * DISCLOSED: the recording is zoomed, so the columns and their order are
 * certain and the exact spacing is not. There is no phone version yet - the
 * demo is a laptop recording throughout.
 */
export const device = 'desktop';
export const url = 'mybillbook.in/app/home/parties/party';

export const focus = { x: 423, y: 203 };

/* Coordinates are in the desktop's 720x405 space and are MEASURED. */
export const targets = {
  'tab-transactions': { x: 187, y: 63 },
  'tab-ledger': { x: 332, y: 63 },
  'create-purchase-invoice': { x: 631, y: 23 },
  'download-excel': { x: 498, y: 175 },
  'print-pdf': { x: 591, y: 175 },
  share: { x: 664, y: 175 },
  /* The two tabs hold two different tables, so their rows carry different
     ids. Sharing one set would mean one coordinate for two heights, and the
     ring would land in the gap on whichever tab lost. */
  'row-0': { x: 423, y: 174 },
  'row-1': { x: 423, y: 201 },
  'row-2': { x: 423, y: 228 },
  'led-0': { x: 423, y: 270 },
  'led-1': { x: 423, y: 297 },
  'led-2': { x: 423, y: 324 }
};

/* The two tabs a clip moves between. Profile and Item Wise Report are drawn
 * because the app draws them, but nothing is behind them: a tap there would
 * promise a page this studio has never seen. */
export const tapEffects = {
  'tab-ledger': { tab: 1 },
  'tab-transactions': { tab: 0 }
};

export const needsSeconds = 4;

/* What the ledger adds up to, from the one number a recipe states.
 *
 * The demo's figures are its own shop's. These follow the party in the
 * recipe - balance, and overdueDays if it has one - so a script that says
 * "Agrawal ke 1.4 lakh atke hain" gets a statement that says 1.4 lakh at the
 * bottom instead of arguing with the voiceover. */
export const VOUCHERS = 3;

export function ledgerFor(party) {
  const balance = Math.abs(Number(party?.balance ?? 59447));
  /* The month opens on part of what is owed and closes on all of it, so the
     Closing Balance is the figure the script says out loud. Everything else
     is the difference, split across the vouchers below. */
  const opening = Math.round(balance * 0.6);
  const step = Math.max(1, Math.round((balance - opening) / VOUCHERS));
  const sales = step * VOUCHERS;
  /* One of the vouchers came back paid; that is what has been received. */
  const received = step;
  return { balance, opening, step, sales, received };
}

/* The vouchers between you, newest last, the way a statement runs. Derived
 * from the same balance so the column adds up on screen. */
export function rowsFor(party) {
  const { balance, opening, step } = ledgerFor(party);
  const dates = ['03 Nov 2026', '11 Nov 2026', '18 Nov 2026'];
  let running = opening;
  return dates.map((date, i) => {
    /* The last voucher takes whatever rounding left behind, so the running
       balance lands exactly on the Closing Balance. A rupee out at the foot
       of a statement reads as a bug in the app, on camera, for ever. */
    const debit = i === dates.length - 1 ? balance - running : step;
    running += debit;
    return {
      date,
      voucher: 'Sales Invoice',
      sr: `CB/SL/25-26/${438 + i}`,
      debit,
      balance: running,
      unpaid: i !== 1
    };
  });
}

export function render(data, state) {
  const party = data?.party ?? {};
  const kind = String(party.kind ?? '').toLowerCase() === 'customer' ? 'Customer' : 'Supplier';
  const onLedger = Number(state?.tab ?? 0) === 1;
  const { balance, sales, received } = ledgerFor(party);
  const rows = rowsFor(party);

  const tab = (id, label, on) =>
    `<div class="pt-tab${on ? ' on' : ''}"${id ? ` id="${id}"` : ''}>${esc(label)}</div>`;

  const stat = (label, value, kindClass) => `
    <div class="pt-stat ${kindClass}">
      <div class="pt-stat-k">${esc(label)}</div>
      <div class="pt-stat-v">${esc(value)}</div>
    </div>`;

  /* Transactions: what has passed between you, filtered. */
  const txnRow = (r, i) => `
    <div class="mb-row pt-row" id="row-${i}">
      <div class="mb-c date">${esc(r.date)}</div>
      <div class="mb-c nm">${esc(r.voucher)}</div>
      <div class="mb-c sr">${esc(r.sr)}</div>
      <div class="mb-c amt">${formatINR(r.debit)}</div>
      <div class="mb-c st"><span class="pt-flag${r.unpaid ? '' : ' paid'}">${r.unpaid ? 'Unpaid' : 'Paid'}</span></div>
    </div>`;

  /* The statement: opening balance, every voucher, closing balance. */
  const ledRow = (r, i) => `
    <div class="mb-row pt-row" id="led-${i}">
      <div class="mb-c date">${esc(r.date)}</div>
      <div class="mb-c nm">${esc(r.voucher)}</div>
      <div class="mb-c sr">${esc(r.sr)}</div>
      <div class="mb-c amt">-</div>
      <div class="mb-c amt">${formatINR(r.debit)}</div>
      <div class="mb-c amt">- ${formatINR(Math.abs(r.balance))}</div>
      <div class="mb-c st"><span class="pt-due${r.unpaid ? '' : ' none'}">${r.unpaid ? 'Unpaid' : '-'}</span></div>
    </div>`;

  return `
<div class="screen mbscreen">
  ${sidebar(data?.business?.name, 'Parties', 'Parties')}

  <div class="mb-main">
    <div class="mb-top">
      <div class="mb-title">${esc(party.name || 'Party')}</div>
      <!-- A fixed width, because the label follows the party: "Create
           Purchase Invoice" for a supplier, "Create Sales Invoice" for a
           customer. Sized to its text, the button's middle moved with the
           word and the measured tap landed 20px off it. -->
      <div class="mb-abtn ghost pt-make" id="create-purchase-invoice">
        <span class="ico">${icons.plus(11)}</span>Create ${kind === 'Supplier' ? 'Purchase' : 'Sales'} Invoice
      </div>
    </div>

    <div class="pt-tabs">
      ${tab('tab-transactions', 'Transactions', !onLedger)}
      ${tab('', 'Profile', false)}
      ${tab('tab-ledger', 'Ledger (Statement)', onLedger)}
      ${tab('', 'Item Wise Report', false)}
      <div class="pt-shared"><span class="ico">${icons.linkChain(10)}</span>SharedLedger</div>
    </div>

    ${onLedger ? `
      <div class="pt-stats">
        ${stat('Total Payable Amount', formatINR(balance), 'pay')}
        ${stat('Overdue Amount', formatINR(0), 'over')}
        ${stat('Total Sales Amount', formatINR(sales), 'sales')}
        ${stat('Total Received Amount', formatINR(received), 'got')}
      </div>

      <div class="pt-bar">
        <div class="pt-range">This Month <span class="ico">${icons.chevDown(9)}</span></div>
        <div class="grow"></div>
        <div class="mb-abtn ghost" id="download-excel"><span class="ico">${icons.download(10)}</span>Download Excel</div>
        <div class="mb-abtn ghost" id="print-pdf"><span class="ico">${icons.print(10)}</span>Print PDF</div>
        <div class="mb-abtn ghost" id="share"><span class="ico">${icons.share(10)}</span>Share</div>
      </div>

      <div class="mb-head-row pt-head">
        <div class="mb-c date">Date</div>
        <div class="mb-c nm">Voucher</div>
        <div class="mb-c sr">Sr No</div>
        <div class="mb-c amt">Credit</div>
        <div class="mb-c amt">Debit</div>
        <div class="mb-c amt">Balance</div>
        <div class="mb-c st">Due Date</div>
      </div>
      <div class="mb-rows">
        <div class="mb-row pt-row edge">
          <div class="mb-c date">-</div>
          <div class="mb-c nm">Opening Balance</div>
          <div class="mb-c sr">-</div>
          <div class="mb-c amt">${formatINR(ledgerFor(party).opening)}</div>
          <div class="mb-c amt">-</div>
          <div class="mb-c amt">- ${formatINR(ledgerFor(party).opening)}</div>
          <div class="mb-c st"><span class="pt-due none">-</span></div>
        </div>
        ${rows.map(ledRow).join('')}
        <div class="mb-row pt-row edge">
          <div class="mb-c date">-</div>
          <div class="mb-c nm">Closing Balance</div>
          <div class="mb-c sr">-</div>
          <div class="mb-c amt">${formatINR(balance)}</div>
          <div class="mb-c amt">-</div>
          <div class="mb-c amt">- ${formatINR(balance)}</div>
          <div class="mb-c st"><span class="pt-due none">-</span></div>
        </div>
      </div>
    ` : `
      <div class="pt-bar">
        <div class="pt-range">Last 7 days <span class="ico">${icons.chevDown(9)}</span></div>
        <div class="pt-range">Select Transaction Type <span class="ico">${icons.chevDown(9)}</span></div>
        <div class="pt-range">Select Status <span class="ico">${icons.chevDown(9)}</span></div>
        <div class="grow"></div>
        <div class="pt-shared"><span class="ico">${icons.linkChain(10)}</span>SharedLedger</div>
      </div>

      <div class="mb-head-row pt-head">
        <div class="mb-c date">Date</div>
        <div class="mb-c nm">Transaction Type</div>
        <div class="mb-c sr">Transaction Number</div>
        <div class="mb-c amt">Amount</div>
        <div class="mb-c st">Status</div>
      </div>
      <div class="mb-rows">
        ${rows.map(txnRow).join('')}
      </div>
    `}
  </div>
</div>`;
}
