import { esc } from '../src/esc.js';
import { icons } from '../src/icons.js';
import { itemsFor } from './items.js';
import { godownsFor } from './godowns.js';

export const name = 'godown-stock';

/* Stock at one godown - the same shelf, counted at one location.
 *
 * This is the screen the feature is actually FOR. Creating a godown and
 * transferring stock are the steps; seeing that the Transport Nagar shed
 * has forty bags and the shop counter has six is the reason anybody did
 * them. myBillBook's own wholesale page puts it as "view stock value by
 * location" (mybillbook.in/s/billing-software-for-wholesale).
 *
 * The chips across the top switch location, and the quantity column follows
 * - so a clip can stand still and let the numbers change, which is the one
 * thing that cannot be explained in words faster than it can be shown.
 *
 * DISCLOSED: no reference frame exists. The rows are the Items list's rows,
 * which ARE measured from a frame, with the two price columns swapped for
 * the two counts that matter at a location. Check against the app before a
 * support clip goes out.
 *
 * Coordinates are in 390x844 space and are MEASURED.
 */
export const targets = {
  'loc-0': { x: 76, y: 73 },
  'loc-1': { x: 204, y: 73 },
  'transfer-stock': { x: 195, y: 743 },
  'item-row-0': { x: 195, y: 159 },
  'item-row-1': { x: 195, y: 253 },
  'item-row-2': { x: 195, y: 347 },
  'item-row-3': { x: 195, y: 441 },
  'item-row-4': { x: 195, y: 535 }
};

/* Tapping the second location re-counts the list in front of you. */
export const tapEffects = {
  'loc-0': { place: 0 },
  'loc-1': { place: 1 }
};

export const scrolls = true;
export const scrollingTargets = ['item-row-0', 'item-row-1', 'item-row-2', 'item-row-3', 'item-row-4'];

const NAV = [
  ['Dashboard', 'navDashboard'], ['Parties', 'navParties'], ['Items', 'navItems'],
  ['For You', 'navForYou'], ['More', 'navMore']
];

/* How one item's stock divides between the locations.
 *
 * The main location keeps most of it and the rest holds the remainder, which
 * is how a shop with a warehouse actually sits. Deterministic and derived
 * from the item's own stock, so this page and the Items page can appear in
 * the same clip without disagreeing: the two columns here always add back up
 * to the one number there.
 */
export const MAIN_SHARE = 0.7;

export function atPlace(item, place) {
  const stock = Number(item?.stock ?? 90);
  const main = Math.round(stock * MAIN_SHARE * 10) / 10;
  return place === 0 ? main : Math.round((stock - main) * 10) / 10;
}

export function render(data, state) {
  const places = godownsFor(data);
  const place = Number(state?.place ?? 0) === 1 && places.length > 1 ? 1 : 0;
  const here = places[place];

  const all = itemsFor(data);
  const CARD = 94, VISIBLE = 570;
  const room = Math.max(0, all.length * CARD - VISIBLE);
  const scroll = Math.min(room, Math.max(0, Number(state?.scroll ?? 0)));

  const row = (item, i) => {
    const unit = esc(item.unit || 'PCS');
    const mine = atPlace(item, place);
    const total = Number(item.stock ?? 90).toFixed(1);
    return `
      <div class="itcard" id="item-row-${i}">
        <div class="av">${esc(String(item.name || '?').trim().charAt(0).toUpperCase())}</div>
        <div class="info">
          <div class="nm">${esc(item.name)}</div>
          <div class="cols">
            <div><div class="l">At ${esc(here.name)}</div><div class="v">${mine.toFixed(1)} ${unit}</div></div>
            <div><div class="l">All locations</div><div class="v">${total} ${unit}</div></div>
          </div>
        </div>
      </div>`;
  };

  return `
<div class="screen itemsscreen" style="background: var(--mbb-page)">
  <div class="topbar">
    <span class="ico back">${icons.back(24)}</span>
    <div class="ttl">Stock by Godown</div>
    <span class="ico">${icons.search(21)}</span>
  </div>

  <!-- The chips are a fixed width, which the app's filter pills are not.
       A pill that sizes to its text moves when the godown is renamed, and
       the tap coordinate measured for "Transport Nagar Shed" would then put
       the finger beside a chip called "Shed". The one thing on this screen
       a recipe can change is the names, so the one thing that must not
       depend on them is where they sit. -->
  <div class="fpills gdlocs">
    ${places.map((p, i) =>
      `<div class="fp${i === place ? ' sel' : ''}" id="loc-${i}">${esc(p.name)}</div>`).join('')}
  </div>

  <div class="itscroll">
    <div class="itlist" style="transform: translateY(${(-scroll).toFixed(1)}px)">
      ${all.map(row).join('')}
    </div>
  </div>

  <div class="floatbtns">
    <div class="fb create" id="transfer-stock"><span class="ico">${icons.sync(20)}</span>Transfer Stock</div>
  </div>

  <div class="tabnav">
    ${NAV.map(([label, ic], i) => `<div class="${i === 2 ? 'on' : ''}"><span class="ico">${icons[ic](22)}</span>${label}</div>`).join('')}
  </div>
</div>`;
}
