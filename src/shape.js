/* Filming the same shot list on a laptop instead of a phone, or the other way.
 *
 * The studio asks which shape the clip is filmed in and passed that answer to
 * the model as an instruction. An instruction is a request, not a guarantee:
 * the script's own UI markers name phone screens, and a shot list came back
 * full of phone screens however the picker was set. Choosing "a laptop" and
 * getting a phone video is the picker not working, whatever the prompt says.
 *
 * So the answer is applied to the recipe here, after the model has written it,
 * where it is a swap rather than a request. The model still gets told - a shot
 * list written in the right shape to begin with keeps more of its actions than
 * one recast afterwards.
 */

import { placedSay } from './say.js';

/* Which laptop screen stands in for which phone screen. Two phone screens can
 * share one laptop screen: a laptop shows the form and the items at once, so
 * create-bill and create-invoice are the same page on a wider screen. */
const ON_A_LAPTOP = {
  home: 'mbb-desktop-dashboard',
  'sales-list': 'mbb-desktop-sales-list',
  'profit-loss': 'mbb-desktop-reports',
  'create-item': 'mbb-desktop-create-item',
  'create-party': 'mbb-desktop-create-party',
  'theme-store': 'mbb-desktop-theme-store',
  'scan-bills': 'mbb-desktop-scan',
  'scan-camera': 'mbb-desktop-scan',
  'scan-reading': 'mbb-desktop-scan-reading',
  'scan-done': 'mbb-desktop-scan-done',
  'share-sheet': 'mbb-desktop-invoice',
  /* The laptop has its own WhatsApp: a browser tab, not somebody's handset. */
  'wa-chat': 'wa-web',
  parties: 'mbb-desktop-parties',
  items: 'mbb-desktop-items',
  /* Both of the phone's godown screens become the one laptop page: it shows
     the locations AND what each holds in a single table, which is the whole
     reason the laptop shape exists. */
  godowns: 'mbb-desktop-godowns',
  'godown-stock': 'mbb-desktop-godowns',
  'create-godown': 'mbb-desktop-create-godown',
  'stock-transfer': 'mbb-desktop-stock-transfer',
  /* A laptop has no separate low-stock page; it is the Items page with the
     filter on, which mbb-desktop-items already does from its own state. */
  'low-stock': 'mbb-desktop-low-stock',
  'create-bill': 'mbb-desktop-create-invoice',
  'create-invoice': 'mbb-desktop-create-invoice',
  'invoice-created': 'mbb-desktop-invoice',
  'bill-open': 'mbb-desktop-invoice',
  'create-purchase': 'mbb-desktop-purchase',
  'mcf-parties': 'mcf-desktop',
  'mcf-party': 'mcf-desktop',
  'mcf-dashboard': 'mcf-desktop-dashboard',
  'mcf-automations': 'mcf-desktop-automations',
  'mcf-attempts': 'mcf-desktop-history',
  'mcf-new-automation': 'mcf-desktop'
};

/* Going back the other way cannot simply reverse the table above, because the
 * laptop screen that stood in for two phone screens has to pick one. It picks
 * the one the laptop screen actually shows. */
const ON_A_PHONE = {
  'mbb-desktop-dashboard': 'home',
  'mbb-desktop-sales-list': 'sales-list',
  'mbb-desktop-reports': 'profit-loss',
  /* The phone has no report DIRECTORY - it goes straight to the report - so
     the page in front of the report folds into the report itself. */
  'mbb-desktop-report-list': 'profit-loss',
  'mbb-desktop-create-item': 'create-item',
  'mbb-desktop-parties': 'parties',
  'mbb-desktop-items': 'items',
  /* Back the other way it is the list of places: a laptop clip recast to a
     phone should open on where the stock is, not on one location's count. */
  'mbb-desktop-godowns': 'godowns',
  'mbb-desktop-create-godown': 'create-godown',
  'mbb-desktop-stock-transfer': 'stock-transfer',
  'mbb-desktop-low-stock': 'low-stock',
  'mbb-desktop-create-invoice': 'create-invoice',
  'mbb-desktop-invoice': 'invoice-created',
  'wa-web': 'wa-chat',
  'mbb-desktop-purchase': 'create-purchase',
  'mcf-desktop': 'mcf-parties',
  'mcf-desktop-dashboard': 'mcf-dashboard',
  'mcf-desktop-automations': 'mcf-automations',
  'mcf-desktop-history': 'mcf-attempts',
  'mbb-desktop-create-party': 'create-party',
  'mbb-desktop-theme-store': 'theme-store'
};

/* What a tap becomes on the other screen. Only where the name differs and the
 * button is genuinely the same button: "Create New Item" and "Create Item" are
 * one button in two widths, but a phone's "Send Reminder" row has no laptop
 * equivalent at all, so a tap on it is dropped rather than aimed at something
 * else. Aiming it elsewhere would put a ripple on the wrong control, which is
 * worse than a beat that simply holds. */
const SAME_BUTTON = {
  'create-new-item': 'create-item',
  'bulk-action': 'bulk-actions',
  /* Billing is the same flow in both shapes - open the form, add items, save -
   * so each beat of it has a button on the other side. The laptop's item
   * catalogue opens in a window rather than filling the screen, which is the
   * only difference a recast has to carry. */
  'add-items': 'add-item',
  'item-search': 'item-search',
  'add-item-0': 'add-item-0',
  'add-item-1': 'add-item-1',
  'party-field': 'add-party',
  'generate-bill': 'save',
  'scan-record': 'upload',
  /* Scan & Record. A laptop has no camera pointed at a bill, so the phone's
   * "Open Camera" becomes the laptop's "Add image from phone" - the same step,
   * done the way a desk does it - and "Upload PDF" stays an upload. */
  'open-camera': 'add-from-phone',
  'upload-pdf': 'upload-file',
  'browse-gallery': 'browse-files',
  'create-purchase': 'save',
  'new-automation': 'setup-automation',
  'turn-on': 'continue',
  /* The dashboard and the sales list carry the same buttons in both shapes. */
  'create-invoice-cta': 'create-sales-invoice',
  'new-bill': 'new-bill',
  'bill-row-0': 'bill-row-0',
  'change-range': 'change-range',
  'net-profit': 'net-profit',
  excel: 'excel',
  /* Create Item carries the same fields in both shapes. */
  'contact-0': 'share-whatsapp',
  'item-name': 'item-name',
  hsn: 'hsn',
  'tab-stock': 'tab-stock',
  batching: 'batching',
  save: 'save',
  'item-row-0': 'item-row-0',
  'party-row-0': 'party-row-0',
  'create-party': 'create-party',
  'low-stock': 'low-stock',
  'setup-automation': 'setup-automation',
  share: 'share',
  /* Sending the bill is one button in two interfaces. */
  send: 'send',
  attachment: 'attach'
};

/* The same table read backwards, for a laptop shot list recast onto a phone. */
const SAME_BUTTON_BACK = Object.fromEntries(
  Object.entries(SAME_BUTTON).map(([phone, laptop]) => [laptop, phone])
);

export function screenOnShape(screen, shape) {
  if (shape === 'laptop') return ON_A_LAPTOP[screen] ?? screen;
  if (shape === 'phone') return ON_A_PHONE[screen] ?? screen;
  return screen;
}

/* A target survives if the new screen has a button of that name, or has the
 * button this one turns into. Anything else is dropped. */
function targetOnShape(target, screen, shape, catalogue) {
  const buttons = catalogue?.[screen] ?? [];
  if (buttons.includes(target)) return target;
  const table = shape === 'phone' ? SAME_BUTTON_BACK : SAME_BUTTON;
  const moved = table[target];
  return moved && buttons.includes(moved) ? moved : null;
}

/* Shots that have no business in a laptop clip at all.
 *
 * wa-attach is the phone's own send sheet - the caption box WhatsApp puts up
 * on a handset before a file goes. A laptop sharing a bill never shows it: it
 * hands the invoice to WhatsApp and that is the end of the owner's part. Left
 * in, a laptop clip cut from the share menu straight to a phone's attach
 * sheet, which says the owner picked his phone up and finished the job there -
 * the opposite of what a video about billing from the counter PC is for.
 *
 * wa-chat is deliberately NOT here, and the difference is whose phone it is.
 * The attach sheet is the sender's. The chat is the CUSTOMER'S, receiving what
 * was sent - true whichever machine sent it, and the payoff the whole sequence
 * is built to reach. */
const NOT_ON_A_LAPTOP = new Set(['wa-attach']);

/* EXPORTED, and called from src/recipe.js on every recipe - not only when a
 * shape is being recast.
 *
 * It lived in here alone and recastShape returns early when the studio has not
 * been told a shape, which is the usual setting. So a shot list that wrote
 * "mbb-desktop-invoice, tap share" and then "mbb-desktop-invoice, tap
 * share-whatsapp" - the obvious way to write two taps on one screen, and what
 * the model does write - was left as two shots. A shot's screen state starts
 * fresh, so the share menu opened at the end of the first shot and was GONE
 * for the whole of the second: the menu never appeared to open, and the ring
 * for WhatsApp landed on the bill behind where it should have been. Joining
 * them is what makes the second tap land on what the first tap opened.
 */
/* Two shots of one screen in a row read as a cut to nowhere - the picture does
 * not change, so the viewer thinks the video has stalled. They only appear
 * because two phone screens became one laptop screen, so they are joined back
 * into a single longer shot with the later shot's actions moved along. */
export function joinRepeats(shots) {
  const joined = [];
  for (const shot of shots) {
    const last = joined[joined.length - 1];
    if (last && last.screen === shot.screen) {
      const offset = last.duration;
      last.actions = [
        ...(last.actions ?? []),
        ...(shot.actions ?? []).map(a => ({ ...a, at: Number((Number(a.at) + offset).toFixed(3)) }))
      ];
      /* What is SAID moves with the actions, by the same offset and for the
       * same reason. It did not, so a help clip whose last two steps sat on
       * one screen lost its final instruction without a word: the shot it
       * belonged to was folded into the one before and the narration went
       * with it. Everything else about a joined shot was carried over - `say`
       * was simply newer than this function, and nothing here was watching
       * for a field it had never heard of. */
      last.say = [
        /* Placed on both sides before the lengths change, because a line
           that was never given a time is spread across its shot - and the
           shot is about to become longer. */
        ...placedSay(last.say, offset),
        ...placedSay(shot.say, shot.duration).map(s => (
          typeof s === 'object' && s !== null && typeof s.text === 'string'
            ? { ...s, at: Number((s.at + offset).toFixed(3)) }
            : s))
      ];
      last.duration = Number((last.duration + shot.duration).toFixed(3));
    } else {
      joined.push({
        ...shot,
        actions: shot.actions ? [...shot.actions] : undefined,
        say: shot.say ? [...shot.say] : undefined
      });
    }
  }
  return joined;
}

/* recipe in, recipe out, alongside the taps that had no equivalent on the other
 * shape so the studio can say so rather than quietly filming less. An empty or
 * unknown shape leaves the recipe alone, which is what "let the script decide"
 * means. */
export function recastShape(recipe, shape, catalogue = {}) {
  if (shape !== 'laptop' && shape !== 'phone') return { recipe, dropped: [] };
  if (!recipe || !Array.isArray(recipe.shots)) return { recipe, dropped: [] };

  const dropped = [];

  const shots = recipe.shots.map(shot => {
    if (shape === 'laptop' && NOT_ON_A_LAPTOP.has(shot.screen)) {
      dropped.push(`the ${shot.screen} shot`);
      return null;
    }
    const screen = screenOnShape(shot.screen, shape);
    if (screen === shot.screen) return shot;

    const actions = (shot.actions ?? []).map(action => {
      if (!action?.target) return action;
      const target = targetOnShape(action.target, screen, shape, catalogue);
      if (!target) {
        dropped.push(`${action.target} on ${shot.screen}`);
        return null;
      }
      return target === action.target ? action : { ...action, target };
    }).filter(Boolean);

    return { ...shot, screen, ...(shot.actions ? { actions } : {}) };
  });

  /* A dropped shot leaves a hole in the list, and joinRepeats reads the one
     before and after as neighbours - which is the point: the share menu and
     the customer's chat become consecutive, as they should be. */
  return { recipe: { ...recipe, shots: joinRepeats(shots.filter(Boolean)) }, dropped };
}

/* The laptop share, written as the phone's by mistake.
 *
 * The model is told the sharing sequence and it is a phone sequence:
 * invoice-created, share-sheet, wa-attach, wa-chat. When the clip is a laptop
 * one it writes mbb-desktop-invoice for the first shot - correctly - and then
 * reaches for share-sheet for the second, because that is what the rule says
 * comes next. The result taps Share on the laptop and CUTS TO A PHONE, and the
 * laptop's own share menu - the thing the tap just opened - is never seen.
 *
 * recastShape fixes this when the studio knows the shape, because share-sheet
 * collapses onto mbb-desktop-invoice and the two shots join. But the picker is
 * often left on "let the script decide", and then nothing recasts anything and
 * the clip renders exactly as written: a laptop, a tap, and a phone.
 *
 * So this runs on every path, picker or no picker. A phone share screen
 * directly after the laptop invoice is folded back into it, and its contact
 * tap becomes the menu's WhatsApp row - which is the same button, because the
 * laptop puts the choice in a menu instead of a sheet.
 */
const LAPTOP_INVOICE = 'mbb-desktop-invoice';
const PHONE_SHARE_STEPS = new Set(['share-sheet', 'wa-attach']);

export function foldLaptopShare(recipe) {
  if (!recipe || !Array.isArray(recipe.shots)) return { recipe, folded: [] };

  const folded = [];
  const shots = [];

  for (const shot of recipe.shots) {
    const last = shots[shots.length - 1];
    const stray = last && last.screen === LAPTOP_INVOICE && PHONE_SHARE_STEPS.has(shot.screen);
    if (!stray) {
      shots.push({ ...shot, actions: shot.actions ? [...shot.actions] : undefined });
      continue;
    }

    folded.push(shot.screen);
    const offset = last.duration;
    const moved = (shot.actions ?? [])
      .map(action => {
        if (!action?.target) return action;
        /* The sheet's contact row and the menu's WhatsApp row are the same
           choice. Everything else on the sheet - Send, the caption box - is a
           step the laptop does not have, so it goes rather than being aimed
           at something that happens to be nearby. */
        if (action.target === 'contact-0') return { ...action, target: 'share-whatsapp' };
        return null;
      })
      .filter(Boolean)
      .map(a => ({ ...a, at: Number((Number(a.at) + offset).toFixed(3)) }));

    last.actions = [...(last.actions ?? []), ...moved];
    last.duration = Number((last.duration + shot.duration).toFixed(3));
  }

  return { recipe: { ...recipe, shots }, folded };
}
