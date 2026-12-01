import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { itemsFor } from './items.js';
import { godownsFor, MAIN } from './godowns.js';
import { atPlace } from './godown-stock.js';
import { sidebar } from './mbb-desktop-chrome.js';
import { dateOf, longDate } from './mbb-desktop-create-invoice.js';

export const name = 'mbb-desktop-stock-transfer';

/* Transfer Stock on a laptop - the dialog the Godown Management page opens
 * when a ticked row's Transfer Stock is pressed.
 *
 * REBUILT. The first version was invented from the phone's form: From
 * Godown, To Godown, Item, Quantity, Date, in a window the width of the
 * page. The product demo in Downloads, "Billing Software for Wholesalers -
 * Product Demo (Long Form)", shows the real one at 1:54, and it is a small
 * centred dialog that asks a different set of questions in a different
 * order:
 *
 *   Transfer Parle-G Biscuits                              x
 *   Date *              19 Nov 2026                        v
 *   Transfer From *     Bangalore Godown
 *   Current Stock: 125 BOX
 *   Set Quantity *      5                                BOX
 *   Transfer To *       Chennai Godown                     v
 *                                       Cancel   [Transfer]
 *
 * The ITEM is not a field - it is in the title, because the transfer starts
 * from a row that already named it. "Current Stock" under Transfer From is
 * what makes the quantity answerable, and the unit sits in its own grey box
 * at the end of the quantity field rather than beside the number. The button
 * says Transfer, not Transfer Stock.
 *
 * It reads the same state the phone's stock-transfer does - state.done once
 * the transfer is made - so one recipe beat works in both shapes.
 *
 * DISCLOSED: the recording is zoomed on the dialog, so its CONTENTS are
 * certain and its width on a full page is not; it is drawn the width of the
 * confirmation that follows it, which the un-zoomed frame at 1:55 does show.
 */
export const device = 'desktop';
export const url = 'mybillbook.in/app/home/items/godown/transfer';

export const focus = { x: 360, y: 203, scale: 1 };

/* Coordinates are in the desktop's 720x405 space and are MEASURED. */
export const targets = {
  'transfer-date': { x: 360, y: 120 },
  'from-godown': { x: 360, y: 172 },
  quantity: { x: 360, y: 241 },
  'to-godown': { x: 360, y: 293 },
  transfer: { x: 448, y: 340 }
};

/* The confirmation covers the button that summoned it, so the ring is given
 * its moment first - otherwise the ripple is drawn on the card instead of on
 * Transfer, which looks like a finger pressing a message. */
export const dismisses = ['transfer'];

export const tapEffects = {
  transfer: { done: 1 }
};

export const needsSeconds = 5;

/* What the dialog is moving, and out of how much.
 *
 * Both figures come from the recipe's own first item and its own godowns, so
 * the clip's Godown Management page and this dialog cannot disagree about
 * what is on the shelf. */
export function transferOf(data, state) {
  const places = godownsFor(data ?? {});
  const item = itemsFor(data ?? {})[0] ?? {};
  return {
    item,
    unit: item.unit || 'PCS',
    from: places[0]?.name ?? MAIN,
    to: state?.to ?? places[1]?.name ?? 'Warehouse',
    /* The main godown's share of the item's stock - the same split the
       Godown Management page shows in its Stock QTY column. */
    stock: atPlace(item, 0),
    qty: Number(state?.qty ?? data?.transfer?.quantity ?? 25)
  };
}

export function render(data, state) {
  const { item, unit, from, to, stock, qty } = transferOf(data, state);
  const done = Number(state?.done ?? 0) > 0;

  const field = (label, value, id, after) => `
    <div class="gdx-f">
      <div class="gdx-k">${esc(label)} <i>*</i></div>
      <div class="gdx-v"${id ? ` id="${id}"` : ''}>
        <span class="grow">${value}</span>
        ${after ?? ''}
      </div>
    </div>`;

  return `
<div class="screen mbscreen">
  ${sidebar(data?.business?.name, 'Items', 'Godowns')}

  <div class="mb-main">
    <div class="mb-top"><div class="mb-title">Godown Management</div></div>
  </div>

  <div class="gdscrim"></div>

  <!-- The item is the title, not a field: the transfer started from its row. -->
  <div class="gdx-win">
    <div class="gdx-top">
      <div class="gdx-ttl">Transfer ${esc(item.name || 'Item')}</div>
      <span class="gdx-x">${icons.close(10)}</span>
    </div>

    <div class="gdx-body">
      ${field('Date', `<span class="ico">${icons.calendar(10)}</span>${esc(longDate(dateOf(data?.invoice?.date)))}`, 'transfer-date', `<span class="ico">${icons.chevDown(10)}</span>`)}
      ${field('Transfer From', esc(from), 'from-godown')}
      <div class="gdx-cur">Current Stock: ${stock.toFixed(0)} ${esc(unit)}</div>
      ${field('Set Quantity', String(qty), 'quantity', `<span class="gdx-unit">${esc(unit)}</span>`)}
      ${field('Transfer To', esc(to), 'to-godown', `<span class="ico">${icons.chevDown(10)}</span>`)}
    </div>

    <div class="gdx-foot">
      <div class="mb-abtn ghost">Cancel</div>
      <div class="mb-abtn primary" id="transfer">Transfer</div>
    </div>
  </div>

  <!-- The app's own confirmation: a card over everything with a green tick
       and one line, and nothing else. It does not repeat what moved. -->
  ${done
    ? `<div class="gdscrim"></div>
       <div class="gdmodal">
         <div class="gdx-top"><div class="gdx-ttl"></div><span class="gdx-x">${icons.close(10)}</span></div>
         <div class="gdmodal-b">
           <div class="gdtick"><span class="ico">${icons.check(22)}</span></div>
           <div class="gdmsg">Stock Transferred Successfully</div>
         </div>
       </div>`
    : ''}
</div>`;
}
