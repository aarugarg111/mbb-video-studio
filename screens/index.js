import * as home from './home.js';
import * as createBill from './create-bill.js';
import * as createInvoice from './create-invoice.js';
import * as invoiceCreated from './invoice-created.js';
import * as themeStore from './theme-store.js';
import * as items from './items.js';
import * as lowStock from './low-stock.js';
import * as mbbDesktopLowStock from './mbb-desktop-low-stock.js';
import * as parties from './parties.js';
import * as scanBills from './scan-bills.js';
import * as scanCamera from './scan-camera.js';
import * as scanReading from './scan-reading.js';
import * as scanDone from './scan-done.js';
import * as createPurchase from './create-purchase.js';
import * as createItem from './create-item.js';
import * as shareSheet from './share-sheet.js';
import * as waAttach from './wa-attach.js';
import * as waChat from './wa-chat.js';
import * as waWeb from './wa-web.js';
import * as mcfDashboard from './mcf-dashboard.js';
import * as mcfParties from './mcf-parties.js';
import * as mcfParty from './mcf-party.js';
import * as mcfAutomations from './mcf-automations.js';
import * as mcfTally from './mcf-tally.js';
import * as mcfAiCall from './mcf-ai-call.js';
import * as tallyReceivables from './tally-receivables.js';
import * as mcfNewAutomation from './mcf-new-automation.js';
import * as mcfAiRinging from './mcf-ai-ringing.js';
import * as mcfDesktop from './mcf-desktop.js';
import * as mcfAiNoanswer from './mcf-ai-noanswer.js';
import * as mcfAttempts from './mcf-attempts.js';
import * as mcfDesktopHistory from './mcf-desktop-history.js';
import * as mcfDesktopDashboard from './mcf-desktop-dashboard.js';
import * as mcfDesktopAutomations from './mcf-desktop-automations.js';
import * as mbbDesktopDashboard from './mbb-desktop-dashboard.js';
import * as mbbDesktopSalesList from './mbb-desktop-sales-list.js';
import * as mbbDesktopReports from './mbb-desktop-reports.js';
import * as mbbDesktopReportList from './mbb-desktop-report-list.js';
import * as mbbDesktopCreateItem from './mbb-desktop-create-item.js';
import * as billOpen from './bill-open.js';
import * as createParty from './create-party.js';
import * as mbbDesktopCreateParty from './mbb-desktop-create-party.js';
import * as mbbDesktopThemeStore from './mbb-desktop-theme-store.js';
import * as mbbDesktopScan from './mbb-desktop-scan.js';
import * as mbbDesktopScanReading from './mbb-desktop-scan-reading.js';
import * as mbbDesktopScanDone from './mbb-desktop-scan-done.js';
import * as mbbDesktopParties from './mbb-desktop-parties.js';
import * as mbbDesktopItems from './mbb-desktop-items.js';
import * as mbbDesktopItem from './mbb-desktop-item.js';
import * as mbbDesktopCreateInvoice from './mbb-desktop-create-invoice.js';
import * as mbbDesktopInvoice from './mbb-desktop-invoice.js';
import * as mbbDesktopPurchase from './mbb-desktop-purchase.js';
import * as salesList from './sales-list.js';
import * as profitLoss from './profit-loss.js';
/* Godown (Warehouse): multi-location stock, the feature a wholesaler asks
   about first and the catalogue had nothing for. */
import * as godowns from './godowns.js';
import * as createGodown from './create-godown.js';
import * as stockTransfer from './stock-transfer.js';
import * as godownStock from './godown-stock.js';
import * as mbbDesktopGodowns from './mbb-desktop-godowns.js';
import * as mbbDesktopCreateGodown from './mbb-desktop-create-godown.js';
import * as mbbDesktopStockTransfer from './mbb-desktop-stock-transfer.js';
/* One party, opened: the ledger and the transactions behind a name. */
import * as mbbDesktopParty from './mbb-desktop-party.js';
/* The document the transporter carries. */
import * as ewayBill from './eway-bill.js';
import * as eInvoice from './e-invoice.js';

export const SCREENS = {
  [home.name]: home,
  [createBill.name]: createBill,
  [createInvoice.name]: createInvoice,
  [invoiceCreated.name]: invoiceCreated,
  [themeStore.name]: themeStore,
  [items.name]: items,
  [godowns.name]: godowns,
  [createGodown.name]: createGodown,
  [stockTransfer.name]: stockTransfer,
  [godownStock.name]: godownStock,
  [mbbDesktopGodowns.name]: mbbDesktopGodowns,
  [mbbDesktopCreateGodown.name]: mbbDesktopCreateGodown,
  [mbbDesktopStockTransfer.name]: mbbDesktopStockTransfer,
  [mbbDesktopParty.name]: mbbDesktopParty,
  [ewayBill.name]: ewayBill,
  [eInvoice.name]: eInvoice,
  [lowStock.name]: lowStock,
  [mbbDesktopLowStock.name]: mbbDesktopLowStock,
  [parties.name]: parties,
  [scanBills.name]: scanBills,
  [scanCamera.name]: scanCamera,
  [scanReading.name]: scanReading,
  [scanDone.name]: scanDone,
  [createPurchase.name]: createPurchase,
  [createItem.name]: createItem,
  [shareSheet.name]: shareSheet,
  [waAttach.name]: waAttach,
  [waChat.name]: waChat,
  [waWeb.name]: waWeb,
  [mcfDashboard.name]: mcfDashboard,
  [mcfParties.name]: mcfParties,
  [mcfParty.name]: mcfParty,
  [mcfAutomations.name]: mcfAutomations,
  [mcfTally.name]: mcfTally,
  [mcfAiCall.name]: mcfAiCall,
  [tallyReceivables.name]: tallyReceivables,
  [mcfNewAutomation.name]: mcfNewAutomation,
  [mcfAiRinging.name]: mcfAiRinging,
  [mcfDesktop.name]: mcfDesktop,
  [mcfAiNoanswer.name]: mcfAiNoanswer,
  [mcfAttempts.name]: mcfAttempts,
  [mcfDesktopHistory.name]: mcfDesktopHistory,
  [mcfDesktopDashboard.name]: mcfDesktopDashboard,
  [mcfDesktopAutomations.name]: mcfDesktopAutomations,
  [mbbDesktopDashboard.name]: mbbDesktopDashboard,
  [mbbDesktopSalesList.name]: mbbDesktopSalesList,
  [billOpen.name]: billOpen,
  [createParty.name]: createParty,
  [mbbDesktopCreateParty.name]: mbbDesktopCreateParty,
  [mbbDesktopThemeStore.name]: mbbDesktopThemeStore,
  [mbbDesktopScan.name]: mbbDesktopScan,
  [mbbDesktopScanReading.name]: mbbDesktopScanReading,
  [mbbDesktopScanDone.name]: mbbDesktopScanDone,
  [mbbDesktopReportList.name]: mbbDesktopReportList,
  [mbbDesktopReports.name]: mbbDesktopReports,
  [mbbDesktopCreateItem.name]: mbbDesktopCreateItem,
  [mbbDesktopParties.name]: mbbDesktopParties,
  [mbbDesktopItems.name]: mbbDesktopItems,
  [mbbDesktopItem.name]: mbbDesktopItem,
  [mbbDesktopCreateInvoice.name]: mbbDesktopCreateInvoice,
  [mbbDesktopInvoice.name]: mbbDesktopInvoice,
  [mbbDesktopPurchase.name]: mbbDesktopPurchase,
  [salesList.name]: salesList,
  [profitLoss.name]: profitLoss
};

/* The shape src/recipe.js validates against: screen name -> its target names. */
export function catalogue() {
  const out = {};
  for (const [key, mod] of Object.entries(SCREENS)) {
    out[key] = Object.keys(mod.targets);
  }
  return out;
}

/* Which screens have a list long enough to be worth scrolling. A screen says
 * so itself; a recipe that scrolls one that does not would play as a shot
 * where nothing happens, and nothing else would report it. */
export function scrollables() {
  return Object.entries(SCREENS).filter(([, mod]) => mod.scrolls).map(([key]) => key);
}

/* Everywhere a camera may be sent, per screen: the things a finger can press
 * plus the places a screen names only to be looked at. A bill has nothing to
 * press and plenty worth a close-up. */
export function zoomCatalogue() {
  const out = {};
  for (const [key, mod] of Object.entries(SCREENS)) {
    out[key] = [...Object.keys(mod.targets ?? {}), ...Object.keys(mod.zoomPoints ?? {})];
  }
  return out;
}

/* How the studio validates a recipe, in one place.
 *
 * src/recipe.js takes the catalogue and its options from whoever calls it,
 * deliberately: it does no filesystem access and knows nothing about screens.
 * That left every caller assembling the same options by hand, and they
 * drifted - the eval was passing `scrollable` and NOT `zoomable`, so zooms
 * were checked against tap targets alone. The studio allows a zoom to any
 * place a screen names for looking at, so the eval was stricter than the
 * thing it was measuring: it refused a recipe that renders, and reported it
 * as the model inventing a label. A measurement harness that is quietly
 * stricter than production manufactures faults and attributes them.
 *
 * ctaImage is the one thing this cannot know - whether kit/cta/download-now
 * .png is on disk - so it stays with the caller.
 */
export function howToValidate(extra = {}) {
  return { scrollable: scrollables(), zoomable: zoomCatalogue(), needs: screenTimings(), ...extra };
}

/* What each screen needs on the clock, for the screens that need anything.
 *
 * A few screens are an animation rather than a still: the AI call writes a
 * transcript across the shot, the laptop invoice fills itself in after a tap,
 * a phone rings. Cut short, they play as a beat nobody can read - and the
 * clip still renders and still parses, so nothing says a word about it.
 *
 * These numbers were prose in the briefing, which meant they held for as long
 * as the model chose to follow them. A screen declaring its own need can be
 * put in front of the model as data, checked by the validator, and counted by
 * the eval. */
export function screenTimings() {
  const out = {};
  for (const [key, mod] of Object.entries(SCREENS)) {
    if (Number.isFinite(mod.needsSeconds)) out[key] = mod.needsSeconds;
  }
  return out;
}
