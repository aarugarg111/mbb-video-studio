import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { itemsFor } from './items.js';
import { godownsFor, MAIN } from './godowns.js';
import { sidebar } from './mbb-desktop-chrome.js';

export const name = 'mbb-desktop-stock-transfer';

/* Transfer Stock on a laptop - the same four answers as the phone's form, in
 * a window over the Godowns page, which is how this app opens its forms on a
 * desktop.
 *
 * It reads the same state the phone's stock-transfer does - state.done once
 * the transfer is made - so one recipe beat works in both shapes.
 *
 * DISCLOSED: no reference frame. See screens/stock-transfer.js.
 */
export const device = 'desktop';
export const url = 'mybillbook.in/app/home/items/godown/transfer';

export const focus = { x: 360, y: 203, scale: 1 };

/* Coordinates are in the desktop's 720x405 space and are MEASURED. */
export const targets = {
  'from-godown': { x: 260, y: 108 },
  'to-godown': { x: 461, y: 108 },
  'item-field': { x: 360, y: 155 },
  quantity: { x: 260, y: 202 },
  transfer: { x: 518, y: 349 }
};

export const tapEffects = {
  transfer: { done: 1 }
};

export const needsSeconds = 5;

export function render(data, state) {
  const places = godownsFor(data);
  const from = places[0]?.name ?? MAIN;
  const to = state?.to ?? places[1]?.name ?? 'Warehouse';
  const done = Number(state?.done ?? 0) > 0;

  const item = itemsFor(data)[0] ?? {};
  const unit = esc(item.unit || 'PCS');
  const qty = Number(state?.qty ?? data?.transfer?.quantity ?? 25);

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
      <div class="mb-picker-k">Transfer Stock</div>
      <span class="ico">${icons.close(10)}</span>
    </div>

    <div class="ci-body">
      ${field('From Godown', esc(from), 'from-godown')}
      ${field('To Godown', esc(to), 'to-godown')}
      ${field('Item', esc(item.name || 'Item'), 'item-field', true)}
      ${field('Quantity', `${qty} ${unit}`, 'quantity')}
      ${field('Date', 'Today')}
      ${done ? `
        <div class="ci-note">
          <span class="ico">${icons.check(11)}</span>${qty} ${unit} moved to ${esc(to)}
        </div>` : ''}
    </div>

    <div class="ci-foot">
      <div class="mb-abtn ghost">Cancel</div>
      <div class="mb-abtn primary" id="transfer">${done ? 'Transferred' : 'Transfer Stock'}</div>
    </div>
  </div>
</div>`;
}
