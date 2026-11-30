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
  'godown-city': { x: 195, y: 256 },
  save: { x: 195, y: 802 }
};

export function render(data, state) {
  /* What the shop has typed so far, the same way create-party reads it, so a
     recipe types into this form with the ordinary `type` action. */
  const typed = state?.typed ?? '';
  const address = state?.address ?? '';
  const city = state?.city ?? '';

  return `
<div class="screen itemform" style="background: var(--mbb-page)">
  <div class="topbar">
    <span class="ico back">${icons.back(24)}</span>
    <div class="ttl">Add Godown</div>
  </div>

  <div class="fl">Godown Name<span class="req">*</span></div>
  <!-- Empty until something is typed, like create-party's name field. A
       greyed example sitting at the left of the box is ink at the left and
       nothing in the middle, and the studio's own target audit calls that
       what it is: a ring that lands beside the words instead of on them. -->
  <div class="inp" id="godown-name"><span class="${typed ? '' : 'muted'}">${typed ? esc(typed) + '<span class="caret"></span>' : ''}</span></div>

  <div class="fl">Address</div>
  <div class="inp" id="godown-address"><span class="${address ? 'grow' : 'grow muted'}">${address ? esc(address) : 'Optional'}</span></div>

  <!-- City, not a phone number. The app's own Add Godown dialog asks for
       the name, the street address and the city - see the screenshots named
       in godowns.js. -->
  <div class="fl">City</div>
  <div class="inp" id="godown-city"><span class="${city ? 'grow' : 'grow muted'}">${city ? esc(city) : 'Select city'}</span><span class="ico muted">${icons.chevDown(16)}</span></div>

  <!-- Why a second location changes anything, said once on the screen that
       creates it. Without this the form is two boxes and a button, and a
       clip has to explain in narration what the app could say itself. -->
  <div class="gdnote">
    <span class="ico">${icons.info(16)}</span>
    <span>Stock can be added, sold and transferred separately for each godown.</span>
  </div>

  <div class="savebar"><div class="savebtn wide" id="save">Save</div></div>
</div>`;
}
