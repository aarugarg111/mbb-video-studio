#!/usr/bin/env node
/* Renders one still of every screen, for looking at them all at once.
 *
 * Opens the stage once and mounts each screen in turn rather than launching a
 * browser per screen, which turns four minutes into twenty seconds.
 *
 * Each screen is shown at the moment that says most about it: a filter applied,
 * a sheet open, a form filled. Those are listed below rather than guessed.
 */

import { chromium } from 'playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { join, dirname, extname, normalize, sep } from 'node:path';
import { SCREENS, catalogue } from './screens/index.js';
import { deviceOf } from './src/device.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, 'out', 'gallery');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp'
};

/* A shop, a customer and a day's trade - enough for every screen to have
 * something true to show. All invented. */
const SHOP = {
  video: 'gallery',
  business: { name: 'GUPTA KIRANA STORE', gstin: '09ABCDE1234F1Z5', address: 'Hazratganj, Lucknow' },
  party: { name: 'Rakesh Kumar', phone: '98765 43210', address: 'Aliganj, Lucknow', balance: 6259 },
  invoice: { number: 212, date: '13/10/2026', theme: 'none' },
  items: [
    { name: 'SUGAR 5KG', rate: 310, qty: 2, gst: 5, unit: 'PKT', purchase: 272, stock: 4 },
    { name: 'TATA SALT 1KG', rate: 28, qty: 6, gst: 5, unit: 'PKT', purchase: 24, stock: 8 }
  ],
  brand: { cta: false },
  shots: []
};

/* The collections side: a builder chasing 52 lakh. */
const CASHFLO = {
  ...SHOP,
  business: { name: 'SHREE BALAJI BUILDING MATERIALS' },
  party: { name: 'AGRAWAL CONSTRUCTIONS', balance: 1400000, overdueDays: 68, standby: 3 },
  cashflo: {
    parties: [
      { name: 'SHANTI INFRA PROJECTS', balance: 1150000, overdueDays: 94, standby: 3 },
      { name: 'M R BUILDCON', balance: 900000, overdueDays: 41, standby: 2 },
      { name: 'Deepak Hardware Stores', balance: 760000, overdueDays: 22, standby: 2 },
      { name: 'NAVEEN CEMENT AGENCY', balance: 620000, overdueDays: 0, standby: 0 },
      { name: 'Sunil Traders', balance: 370000, overdueDays: 9, standby: 1 }
    ]
  }
};

/* The wholesale side: bulk goods, kept in two places. */
const WHOLESALE = {
  ...SHOP,
  business: { name: 'BALAJI TRADING COMPANY', gstin: '27ABCDE1234F1Z5', address: 'Transport Nagar, Nagpur' },
  party: { name: 'SHREE KIRANA STORES', phone: '98765 43210', balance: 184000 },
  godowns: [{ name: 'Transport Nagar Shed', address: 'Plot 14, Transport Nagar' }],
  items: [
    { name: 'SUGAR 50KG BAG', rate: 2400, qty: 10, gst: 5, unit: 'BAG', purchase: 2210, stock: 180, category: 'Staples' },
    { name: 'REFINED OIL 15L TIN', rate: 1850, qty: 6, gst: 5, unit: 'TIN', purchase: 1690, stock: 96, category: 'Staples' },
    { name: 'ATTA 50KG BAG', rate: 1650, qty: 8, gst: 5, unit: 'BAG', purchase: 1510, stock: 140, category: 'Staples' }
  ]
};

/* The same wholesaler, with the recurring bills the demo's shop has: that is
   what puts "Automated Bill" on the sales list. */
const WHOLESALE_AUTO = { ...WHOLESALE, sales: { automated: true } };

/* The same wholesaler, with one item filled in the way a shop that uses the
   whole item card fills it: a code, a group, a tax code, a second unit and
   two custom fields. */
const WHOLESALE_ITEM = {
  ...WHOLESALE,
  items: [
    { name: 'SUGAR 50KG BAG', rate: 2400, qty: 10, gst: 5, unit: 'BAG', purchase: 2210,
      stock: 180, lowAt: 20, category: 'Staples', hsn: '1701', unit2: 'KG',
      custom: { Grade: 'M-30', Mill: 'Nagpur', Packing: 'Jute' } },
    ...WHOLESALE.items.slice(1)
  ]
};

const MOMOS = {
  ...SHOP,
  business: { name: 'JHANVI MOMOS CORNER' },
  invoice: { number: 108, date: '13/10/2026', theme: 'none' },
  items: [{ name: 'VEG MOMOS PLATE', rate: 60, qty: 2, gst: 5, unit: 'PLATE', purchase: 26 }]
};

/* screen -> [fixture, the second to show it at, taps that get it there].
 * A state is reached by TAPPING, played past the ripple, rather than poked in
 * from outside: that way the gallery shows a state the renderer can actually
 * produce. */
const T = (target, at = 0.2) => ({ at, do: 'tap', target });

const SHOTS = {
  'home': [SHOP, 1],
  'create-bill': [SHOP, 1],
  'create-invoice': [SHOP, 3, [{ at: 0.4, do: 'addItem', index: 0 }, { at: 1.2, do: 'addItem', index: 1 }]],
  'invoice-created': [SHOP, 1],
  'theme-store': [{ ...SHOP, invoice: { ...SHOP.invoice, theme: 'diwali' } }, 1.8],
  'items': [SHOP, 2.2, [T('low-stock')]],
  'create-item': [SHOP, 2.2, [{ at: 0.3, do: 'type', target: 'item-name', text: 'KAJU 500GM' }, T('batching', 1.2)]],
  'parties': [SHOP, 1],
  /* Godown (Warehouse). The transfer is shown AFTER the tap, because the
     confirmation is the half of that screen worth looking at. */
  'godowns': [WHOLESALE, 1],
  'create-godown': [WHOLESALE, 1.6, [{ at: 0.3, do: 'type', target: 'godown-name', text: 'Transport Nagar Shed' }]],
  'stock-transfer': [WHOLESALE, 1.6, [T('transfer', 0.4)]],
  'godown-stock': [WHOLESALE, 1.6, [T('loc-1', 0.4)]],
  'mbb-desktop-godowns': [WHOLESALE, 1.6, [T('godown-select', 0.4)]],
  'mbb-desktop-party': [WHOLESALE, 1.6, [T('tab-ledger', 0.4)]],
  'mbb-desktop-sales-list': [WHOLESALE_AUTO, 2.6, [T('select-all', 0.3), T('bulk-actions', 1.0), T('bulk-download', 1.6), { at: 2.0, do: 'type', target: 'bulk-email', text: 'ca@example.com' }]],
  'eway-bill': [WHOLESALE, 1],
  'e-invoice': [WHOLESALE, 1],
  'mbb-desktop-create-godown': [WHOLESALE, 1.6, [{ at: 0.3, do: 'type', target: 'godown-name', text: 'Transport Nagar Shed' }]],
  'mbb-desktop-stock-transfer': [WHOLESALE, 1.6, [T('transfer', 0.4)]],
  'scan-bills': [SHOP, 1],
  'scan-camera': [SHOP, 1.2],
  'scan-reading': [SHOP, 1],
  'scan-done': [SHOP, 1],
  'create-purchase': [SHOP, 1],
  'share-sheet': [SHOP, 2, [T('contact-0')]],
  'wa-attach': [SHOP, 1],
  'wa-chat': [SHOP, 1],
  /* Shown AFTER Send, because the bill landing in the chat is the moment the
     whole sharing clip walks toward. */
  'wa-web': [SHOP, 1.6, [T('send', 0.4)]],
  'sales-list': [MOMOS, 2, [T('change-range')]],
  'profit-loss': [MOMOS, 1],
  'mcf-dashboard': [CASHFLO, 1],
  'mcf-parties': [CASHFLO, 1],
  'mcf-party': [CASHFLO, 2.2, [T('pause-calls')]],
  'mcf-automations': [CASHFLO, 1],
  'mcf-tally': [CASHFLO, 2.6],
  'mcf-ai-call': [CASHFLO, 7.8],
  'mcf-ai-ringing': [CASHFLO, 0.5],
  'mcf-new-automation': [CASHFLO, 3.4, [T('lang-hinglish'), T('tone-legal', 1.4), T('turn-on', 2.6)]],
  'tally-receivables': [CASHFLO, 1],
  'mcf-desktop': [CASHFLO, 2.2, [T('setup-automation')]],
  'mbb-desktop-parties': [SHOP, 1],
  'mbb-desktop-item': [WHOLESALE_ITEM, 1.6],
  'mbb-desktop-items': [WHOLESALE, 2.2, [T('select-all', 0.4)]],
  'mbb-desktop-create-invoice': [SHOP, 2.2, [T('upload')]],
  /* Record Payment is this screen's payoff - Unpaid becomes Paid - and the
     two compliance buttons beside it now work too; the IRN beat is
     mbb-desktop-invoice with generate-einvoice tapped. */
  'mbb-desktop-invoice': [SHOP, 2.2, [T('record-payment')]],
  'mbb-desktop-purchase': [SHOP, 2.2, [T('upload')]]
};

function serveRepo() {
  const server = createServer(async (req, res) => {
    const rel = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^[/\\]+/, '');
    const full = join(ROOT, rel);
    if (full !== ROOT && !full.startsWith(ROOT + sep)) return void res.writeHead(403).end();
    try {
      const body = await readFile(full);
      res.writeHead(200, { 'Content-Type': TYPES[extname(full)] || 'application/octet-stream' });
      res.end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () =>
    r({ server, origin: `http://127.0.0.1:${server.address().port}` })));
}

await mkdir(OUT, { recursive: true });
const { server, origin } = await serveRepo();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('pageerror', e => console.error('page error:', e.message));
await page.goto(`${origin}/stage/index.html`, { waitUntil: 'load' });
await page.waitForFunction(() => typeof window.setTime === 'function');

const made = [];
/* Any names on the command line render just those screens, so a screen being
   worked on can be looked at in a second instead of in a minute. */
const only = process.argv.slice(2);
for (const name of Object.keys(catalogue())) {
  if (only.length && !only.includes(name)) continue;
  const [data, at, actions] = SHOTS[name] ?? [SHOP, 1];
  const recipe = { ...data, shots: [{ screen: name, duration: 14, actions: actions ?? [] }] };

  await page.evaluate(r => window.mount(r), recipe);
  await page.evaluate(() => window.stageReady);
  await page.evaluate(t => window.setTime(t), at);

  const file = `${name}.png`;
  await page.screenshot({ path: join(OUT, file), animations: 'disabled' });
  made.push({ name, file, device: deviceOf(SCREENS[name]) });
  process.stdout.write('.');
}

await browser.close();
await new Promise(r => server.close(r));
await writeFile(join(OUT, 'index.json'), JSON.stringify(made, null, 2));
console.log(`\n${made.length} screens -> out/gallery`);
