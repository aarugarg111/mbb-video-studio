import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { itemsFor } from './items.js';
import { godownsFor, MAIN } from './godowns.js';

export const name = 'stock-transfer';

/* Transfer Stock - moving goods from one godown to another.
 *
 * Step 7 of myBillBook's own seven: "Move stock between godowns when
 * inventory shifts from one location to another"
 * (mybillbook.in/s/features/godown-management). It is the beat the whole
 * feature is sold on, and the one a wholesaler recognises instantly: the
 * truck comes back from the warehouse and the stock has to follow it in the
 * books.
 *
 * The screen holds four answers - out of where, in to where, what, and how
 * much - and nothing else, because that is all a transfer is.
 *
 * DISCLOSED: no reference frame exists. The fields are the ones the feature
 * page describes; the layout is the app's own form layout, which IS taken
 * from frames. Check it against the app before a support clip goes out.
 *
 * Coordinates are in 390x844 space and are MEASURED.
 */
export const targets = {
  'from-godown': { x: 195, y: 110 },
  'to-godown': { x: 195, y: 210 },
  'item-field': { x: 195, y: 283 },
  quantity: { x: 120, y: 358 },
  transfer: { x: 195, y: 802 }
};

/* Tapping Transfer completes it, and the app says so in a MODAL - a white
 * card over the form with a green tick and "Stock Transferred Successfully".
 *
 * This was an inline green strip under the quantity until the product demo
 * showed otherwise (Billing Software for Wholesalers - Product Demo, at
 * 1:55). The difference matters on camera: a modal stops the screen and is
 * unmissable in a two-second cut, which is exactly why the app uses one. */
/* The confirmation covers the button that summoned it, so the ring is given
 * its moment first - otherwise the ripple is drawn on the card instead of on
 * Transfer Stock, which looks like a finger pressing a message. */
export const dismisses = ['transfer'];

export const tapEffects = {
  transfer: { done: 1 }
};

/* The shot needs long enough to read four fields and then the confirmation.
 * Measured by reading it aloud at the speed a support clip is narrated. */
export const needsSeconds = 5;

export function render(data, state) {
  const places = godownsFor(data);
  const from = places[0]?.name ?? MAIN;
  const to = state?.to ?? places[1]?.name ?? 'Warehouse';
  const done = Number(state?.done ?? 0) > 0;

  /* What is being moved: the recipe's first item, or the first thing on the
     shop's own shelf. Never a name written into this file - a hardware
     wholesaler must not be shown moving groceries. */
  const item = itemsFor(data)[0] ?? {};
  const itemName = item.name || 'Item';
  const unit = esc(item.unit || 'PCS');
  const qty = Number(state?.qty ?? data?.transfer?.quantity ?? 25);

  return `
<div class="screen itemform" style="background: var(--mbb-page)">
  <div class="topbar">
    <span class="ico back">${icons.back(24)}</span>
    <div class="ttl">Transfer Stock</div>
  </div>

  <div class="fl">From Godown<span class="req">*</span></div>
  <div class="inp" id="from-godown">
    <span class="grow">${esc(from)}</span>
    <span class="ico muted">${icons.chevDown(16)}</span>
  </div>

  <!-- Which way the goods are going, drawn between the two fields rather
       than left for the words to carry. On a silent clip this arrow is the
       sentence. -->
  <div class="gdarrow"><span class="ico">${icons.arrowDown(18)}</span></div>

  <div class="fl">To Godown<span class="req">*</span></div>
  <div class="inp" id="to-godown">
    <span class="grow">${esc(to)}</span>
    <span class="ico muted">${icons.chevDown(16)}</span>
  </div>

  <div class="fl">Item<span class="req">*</span></div>
  <div class="inp" id="item-field">
    <span class="grow">${esc(itemName)}</span>
    <span class="ico muted">${icons.search(18)}</span>
  </div>

  <div class="hsnrow">
    <div class="hsn">
      <div class="fl">Quantity</div>
      <div class="inp" id="quantity"><span class="grow">${qty}</span><span class="muted">${unit}</span></div>
    </div>
    <div class="ityp">
      <div class="fl">Date</div>
      <div class="pp"><span class="chip on">Today</span></div>
    </div>
  </div>

  <div class="savebar"><div class="savebtn wide" id="transfer">Transfer Stock</div></div>

  ${done
    ? `<div class="gdscrim"></div>
       <div class="gdmodal">
         <span class="ico gdx">${icons.close(12)}</span>
         <div class="gdtick"><span class="ico">${icons.check(26)}</span></div>
         <div class="gdmsg">Stock Transferred Successfully</div>
         <div class="gdsub2">${qty} ${unit} moved to ${esc(to)}</div>
       </div>`
    : ''}
</div>`;
}
