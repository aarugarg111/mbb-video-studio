import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { formatINR } from '../src/money.js';
import { salesOf, statusOf, dueOf } from './sales-list.js';
import { sidebar, topActions, pendingActions } from './mbb-desktop-chrome.js';

export const name = 'mbb-desktop-sales-list';

/* Sales Invoices on a laptop (reference/frames/dsk-mbb-14.png) - the same
 * screen as the phone's sales list, which is the whole idea: a laptop clip is
 * the phone's flow in another interface. What the wider screen buys is that
 * the day's bills come with their dates, numbers, parties, amounts and status
 * in one row each, instead of a card apiece.
 *
 * The day itself is salesOf() - the same day the phone's list shows and the
 * Profit and Loss report adds up - so the three screens cannot disagree about
 * what was sold.
 *
 * BULK ACTIONS added from the product demo in Downloads, "Billing Software
 * for Wholesalers - Product Demo (Long Form)", at 2:10, read off the 4K
 * frame rather than remembered:
 *
 *   - A CHECKBOX on every row and one in the header, which is what makes the
 *     Bulk Actions button mean anything. Without it the studio had the button
 *     and nothing to press it on.
 *   - Bulk Actions is a DROPDOWN. Open, it holds one item: Bulk Download.
 *   - Status has a third state, Partially Paid, in amber, and the Amount cell
 *     carries what is still owed on a second line: "(Rs 1,000 unpaid)".
 *   - Due In is written out - "Due Today", "Due Tomorrow", "Overdue by 1
 *     days" in red - where this screen used to print "1d".
 *   - A clock and "Automated Bill" beside the status on bills the shop did
 *     not type by hand, and a red dot on the row menu.
 *
 * BULK DOWNLOAD, the dialog behind that menu item, added from the same
 * recording at 2:12. The menu item led nowhere until now:
 *
 *   Invoice Bulk Download                                      x
 *   +--------------------------------------------------------+
 *   | Select Date Range          Select Party (Optional)      |
 *   | [cal] Last 7 days      v   [ Chetan                 x ] |
 *   +--------------------------------------------------------+
 *   Email
 *   [ Enter Your Email                                        ]
 *   [ ] Send to CA
 *   4 Invoice(s) Selected                    Cancel  [ Email ]
 *
 * The two range-and-party fields sit together in a grey panel; Email and
 * Send to CA do not. The count at the foot is the rows this screen has
 * ticked, worked out rather than written down, so the dialog cannot say four
 * while one row is ticked behind it. Email is dead until an address is
 * typed, which is why the recording shows it greyed.
 *
 * NOT COPIED: the black tooltip reading "Easily perform bulk actions on all
 * your vouchers" that sits beside the button in the recording. It may be the
 * app's own coach-mark or the video's annotation, and the frame cannot settle
 * which. A caption the app never shows would be worse than a missing one.
 *
 * The Automated Bill tag is opt-in, through sales.automated, because it says
 * something true about a business - that its recurring bills write
 * themselves. Printing it on every shop's list would be decoration.
 */
export const device = 'desktop';
export const url = 'mybillbook.in/app/home/vouchers/sales_invoice';

/* The table is nine columns wide now - a date at one end and a status at the
 * other - so the camera is told to keep all of it across the picture. Without
 * `fit` the push-in that fills a Reel took the status off the right-hand end,
 * which is the column the whole screen is about. 580 is the table's measured
 * width; 419 is its measured middle. */
export const focus = { x: 419, y: 203, fit: 580 };

/* Coordinates are in the desktop's 720x405 space and are MEASURED. */
export const targets = {
  /* "new-bill" is what the phone's own sales list calls this button, so a
   * recipe recast from one shape to the other keeps the beat. The rail's
   * button keeps its own name; two elements cannot share an id. */
  'new-bill': { x: 656, y: 118 },
  'create-sales-invoice': { x: 63, y: 45 },
  'bill-row-0': { x: 423, y: 197 },
  'change-range': { x: 447, y: 117 },
  'total-sales': { x: 207, y: 70 },
  'bulk-actions': { x: 549, y: 118 },
  'select-all': { x: 156, y: 156 },
  'tick-0': { x: 156, y: 197 },
  'bulk-download': { x: 542, y: 150 },
  'bulk-range': { x: 293, y: 168 },
  'bulk-party': { x: 428, y: 168 },
  'bulk-email': { x: 360, y: 227 },
  'send-to-ca': { x: 259, y: 257 },
  'email-invoices': { x: 478, y: 299 }
};

/* Opening the menu, and ticking the rows it would act on. */
export const tapEffects = {
  'bulk-actions': { bulk: 1 },
  'select-all': { ticked: 2 },
  'tick-0': { ticked: 1 },
  /* Choosing Bulk Download closes the menu it was in and opens the dialog. */
  'bulk-download': { bulk: 0, downloading: 1 }
};

/* The menu drops over the table, so the ring finishes on the button. */
export const dismisses = ['bulk-actions', 'bulk-download'];

/* What fits above the floating pill in a 16:9 window. Five, not six: an
 * unpaid row is two lines tall now that it says what is still owed. */
const ROWS = 5;

export function render(data, state) {
  const day = salesOf(data);
  const rows = day.bills.slice(0, ROWS);
  const bulk = Number(state?.bulk ?? 0) > 0;
  /* 1 = the first row is ticked, 2 = the header's box ticked them all. Two
     steps of one number rather than two flags, because a tap can only set
     one value and "all" has to beat "one". */
  const ticked = Number(state?.ticked ?? 0);
  const allTicked = ticked >= 2;
  const automated = Boolean(data?.sales?.automated);
  const downloading = Number(state?.downloading ?? 0) > 0;
  /* The address a clip types into the dialog, and what it unlocks. */
  const typed = String(state?.typed ?? '');
  /* How many rows are ticked: all of them from the header's box, one from
     the first row's, none before either is pressed. */
  const picked = allTicked ? Math.min(ROWS, day.bills.length) : (ticked >= 1 ? 1 : 0);
  const paid = day.bills.filter(b => b.paid).reduce((t, b) => t + b.amount, 0);
  const unpaid = day.total - paid;

  const card = (label, value, kind, id) => `
    <div class="mb-stat ${kind}" ${id ? `id="${id}"` : ''}>
      <div class="mb-stat-k"><span class="ico">${icons.docSettings(10)}</span>${esc(label)}</div>
      <div class="mb-stat-v">${value}</div>
    </div>`;

  const row = (b, i) => {
    const st = statusOf(b);
    const due = dueOf(b);
    /* Ticking happens to the first row, or to every row from the header -
       which is what select-all means. Either way the menu above has
       something to act on. */
    const on = ticked >= 1 && (allTicked || i === 0);
    return `
    <div class="mb-row sl-dsk-row" ${i === 0 ? 'id="bill-row-0"' : ''}>
      <div class="mb-c tick" ${i === 0 ? 'id="tick-0"' : ''}>
        <span class="tickbox${on ? ' on' : ''}">${on ? icons.check(9) : ''}</span>
      </div>
      <div class="mb-c date">${esc(b.when)} 2026</div>
      <div class="mb-c no">${b.no}</div>
      <div class="mb-c nm">${esc(b.party)}</div>
      <div class="mb-c due${due.late ? ' late' : ''}">${esc(due.label)}</div>
      <div class="mb-c bal">
        <div>${formatINR(b.amount)}</div>
        ${st.unpaid > 0 && st.key === 'part'
          ? `<div class="mb-owed">(${formatINR(st.unpaid)} unpaid)</div>` : ''}
      </div>
      <div class="mb-c status">
        <span class="mb-pill ${st.key}">${esc(st.label)}</span>
      </div>
      <div class="mb-c auto">${automated && i > 0
        ? `<span class="ico">${icons.clock(9)}</span>Automated Bill` : ''}</div>
      <div class="mb-c menu"><span class="ico">${icons.more(11)}</span><span class="mb-newdot"></span></div>
    </div>`;
  };

  const sortable = label => `${esc(label)} <span class="ico mb-sort">${icons.sliders(8)}</span>`;

  return `
<div class="screen mbscreen">
  ${sidebar(data?.business?.name, 'Sales', 'Sales Invoices')}

  <div class="mb-main">
    <div class="mb-top">
      <div class="mb-title">Sales Invoices</div>
      ${topActions([{ label: 'Reports', icon: 'ledger', kind: 'ghost', menu: true }])}
    </div>

    <div class="mb-stats">
      ${card('Total Sales', formatINR(day.total), 'all', 'total-sales')}
      ${card('Paid', formatINR(paid), 'collect')}
      ${card('Unpaid', formatINR(unpaid), 'pay')}
      ${card('Cancelled', '-', 'all')}
    </div>

    <div class="mb-bar">
      <div class="mb-search"><span class="ico">${icons.search(11)}</span>Search by Invoice No. &amp; Party</div>
      <div class="mb-select" id="change-range">
        <span class="ico">${icons.calendar(10)}</span>Last 365 Days
      </div>
      <!-- The menu hangs off the button, not off the screen: positioned
           against the whole screen it would land under the rail, because the
           rail is part of the screen and the page is not. -->
      <div class="mb-bulk">
        <div class="mb-abtn ghost" id="bulk-actions"><span class="ico">${icons.sliders(10)}</span>Bulk Actions <span class="ico mb-chev">${icons.chevDown(9)}</span></div>
        ${bulk ? `
          <div class="mb-menu">
            <div class="mb-menu-i"><span class="mb-menu-pick" id="bulk-download"><span class="ico">${icons.download(10)}</span>Bulk Download</span></div>
          </div>` : ''}
      </div>
      <div class="mb-abtn primary" id="new-bill">Create Sales Invoice</div>
    </div>

    <div class="mb-head-row sl-dsk-row">
      <div class="mb-c tick" id="select-all">
        <span class="tickbox${allTicked ? ' on' : ''}">${allTicked ? icons.check(9) : ''}</span>
      </div>
      <div class="mb-c date">${sortable('Date')}</div>
      <!-- "Invoice Number" in full, as the app writes it, does not fit the
           column at this size; the app's own column is far wider than this
           one can be beside eight others. -->
      <div class="mb-c no">Invoice No.</div>
      <div class="mb-c nm">Party Name</div>
      <div class="mb-c due">Due In</div>
      <div class="mb-c bal">${sortable('Amount')}</div>
      <div class="mb-c status">Status</div>
      <div class="mb-c auto"></div>
      <div class="mb-c menu"></div>
    </div>
    <div class="mb-rows">${rows.map(row).join('')}</div>
  </div>

  ${downloading ? `
    <div class="gdscrim"></div>
    <div class="gdx-win bdl">
      <div class="gdx-top">
        <div class="gdx-ttl">Invoice Bulk Download</div>
        <span class="gdx-x">${icons.close(10)}</span>
      </div>

      <div class="bdl-body">
        <!-- These two share a panel; Email and Send to CA below it do not. -->
        <div class="bdl-panel">
          <div class="bdl-f">
            <div class="gdx-k">Select Date Range</div>
            <div class="gdx-v" id="bulk-range">
              <span class="grow"><span class="ico">${icons.calendar(10)}</span>Last 7 days</span>
              <span class="ico">${icons.chevDown(10)}</span>
            </div>
          </div>
          <div class="bdl-f">
            <div class="gdx-k">Select Party (Optional)</div>
            <div class="gdx-v" id="bulk-party">
              <span class="grow ell">${esc(data?.party?.name || '')}</span>
              <span class="ico">${icons.close(9)}</span>
            </div>
          </div>
        </div>

        <div class="bdl-f">
          <div class="gdx-k">Email</div>
          <div class="gdx-v" id="bulk-email">
            <span class="grow${typed ? '' : ' ghost'}">${typed ? esc(typed) + '<span class="caret"></span>' : 'Enter Your Email'}</span>
          </div>
        </div>

        <!-- The id is on the box and the words, not on the row behind them:
             the row is the dialog's width and its middle is blank. -->
        <div class="bdl-ca"><span class="bdl-pick" id="send-to-ca"><span class="tickbox"></span>Send to CA</span></div>
      </div>

      <div class="gdx-foot">
        <!-- The rows this screen has ticked, not a number written down. -->
        <div class="bdl-count">${picked} Invoice(s) Selected</div>
        <div class="grow"></div>
        <div class="mb-abtn ghost">Cancel</div>
        <div class="mb-abtn primary${typed ? '' : ' off'}" id="email-invoices">Email</div>
      </div>
    </div>` : ''}

  ${pendingActions()}
</div>`;
}
