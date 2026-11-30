import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { sidebar } from './mbb-desktop-chrome.js';

export const name = 'mbb-desktop-create-godown';

/* Create Godown on a laptop - the phone's two-field form, in a window over
 * the Godowns page.
 *
 * It reads state.typed, like the phone's create-godown and like both create
 * forms beside it, so the same recipe beat works in either shape.
 *
 * DISCLOSED: no reference frame. See screens/create-godown.js.
 */
export const device = 'desktop';
export const url = 'mybillbook.in/app/home/items/godown/create';

export const focus = { x: 360, y: 203, scale: 1 };

/* Coordinates are in the desktop's 720x405 space and are MEASURED. */
export const targets = {
  'godown-name': { x: 360, y: 108 },
  'godown-address': { x: 360, y: 155 },
  'godown-city': { x: 260, y: 202 },
  save: { x: 538, y: 349 }
};

export function render(data, state) {
  const typed = state?.typed ?? '';
  const address = state?.address ?? '';
  const city = state?.city ?? '';

  const field = (label, value, id, wide) => `
    <div class="ci-field ${wide ? 'wide' : ''}" ${id ? `id="${id}"` : ''}>
      <div class="mb-field-k">${esc(label)}</div>
      <div class="mb-field-v">${value || '<span class="mb-blank"></span>'}</div>
    </div>`;

  return `
<div class="screen mbscreen">
  ${sidebar(data?.business?.name, 'Items', 'Godowns')}

  <div class="mb-main">
    <div class="mb-top"><div class="mb-title">Godown (Warehouse)</div></div>
  </div>

  <div class="mb-scrim"></div>
  <div class="ci-win">
    <div class="mb-picker-top">
      <div class="mb-picker-k">Add Godown</div>
      <span class="ico">${icons.close(10)}</span>
    </div>

    <div class="ci-body">
      ${field('Godown Name', typed ? esc(typed) + '<span class="caret"></span>' : '', 'godown-name', true)}
      ${field('Address', address ? esc(address) : '', 'godown-address', true)}
      ${field('City', city ? esc(city) : '', 'godown-city')}

      <div class="ci-note">
        <span class="ico">${icons.info(11)}</span>Stock can be added, sold and transferred separately for each godown.
      </div>
    </div>

    <div class="ci-foot">
      <div class="mb-abtn ghost">Cancel</div>
      <div class="mb-abtn primary" id="save">Save</div>
    </div>
  </div>
</div>`;
}
