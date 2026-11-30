import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';

export const name = 'create-godown';

/* Create Godown - naming a second place where stock is kept.
 *
 * Step 4 of myBillBook's own seven: "Add godown or warehouse names and
 * addresses for your stock locations"
 * (mybillbook.in/s/features/godown-management). Those two fields are the
 * whole form, which is the point of it - a wholesaler who has just been told
 * the feature exists is two taps from using it.
 *
 * DISCLOSED: no reference frame exists. The fields are the two the feature
 * page names; the layout is create-item's and create-party's, which ARE
 * taken from frames. Check it against the app before a support clip made
 * from it goes to a customer.
 *
 * Coordinates are in 390x844 space and are MEASURED.
 */
export const targets = {
  'godown-name': { x: 195, y: 110 },
  'godown-address': { x: 195, y: 183 },
  'godown-phone': { x: 195, y: 256 },
  save: { x: 195, y: 802 }
};

export function render(data, state) {
  /* What the shop has typed so far, the same way create-party reads it, so a
     recipe types into this form with the ordinary `type` action. */
  const typed = state?.typed ?? '';
  const address = state?.address ?? '';

  return `
<div class="screen itemform" style="background: var(--mbb-page)">
  <div class="topbar">
    <span class="ico back">${icons.back(24)}</span>
    <div class="ttl">Create Godown</div>
  </div>

  <div class="fl">Godown Name<span class="req">*</span></div>
  <!-- Empty until something is typed, like create-party's name field. A
       greyed example sitting at the left of the box is ink at the left and
       nothing in the middle, and the studio's own target audit calls that
       what it is: a ring that lands beside the words instead of on them. -->
  <div class="inp" id="godown-name"><span class="${typed ? '' : 'muted'}">${typed ? esc(typed) + '<span class="caret"></span>' : ''}</span></div>

  <div class="fl">Address</div>
  <div class="inp" id="godown-address"><span class="${address ? 'grow' : 'grow muted'}">${address ? esc(address) : 'Optional'}</span></div>

  <div class="fl">Contact Number</div>
  <div class="inp" id="godown-phone">
    <!-- An invented number, like every other number in this studio. The
         recordings these screens were built from hold real ones and not one
         of them is in the code. -->
    <span class="grow muted">98765 43210</span>
    <span class="ico muted">${icons.person(20)}</span>
  </div>

  <!-- Why a second location changes anything, said once on the screen that
       creates it. Without this the form is two boxes and a button, and a
       clip has to explain in narration what the app could say itself. -->
  <div class="gdnote">
    <span class="ico">${icons.info(16)}</span>
    <span>Stock can be added, sold and transferred separately for each godown.</span>
  </div>

  <div class="savebar"><div class="savebtn wide" id="save">Save Godown</div></div>
</div>`;
}
