import test from 'node:test';
import assert from 'node:assert/strict';
import { SCREENS } from '../screens/index.js';
import { invoiceFileName } from '../src/invoice.js';

/* Sharing a bill and chasing a bill are two different messages.
 *
 * The laptop WhatsApp screen sent one message for both: myBillBook's
 * payment-pending wording, every time, whatever the clip was doing. So a clip
 * where the owner made a bill and shared it with the customer ended by
 * telling that customer their payment was overdue - seconds after the bill
 * was written. It rendered perfectly and said the wrong thing.
 *
 * What the laptop app really does when a fresh bill is shared: it attaches
 * the invoice PDF, and the owner can put a line of their own words with it.
 * The reminder - a link and the pending wording - is the other flow, weeks
 * later, and a clip now has to ask for it.
 */

const SHOP = {
  business: { name: 'SHREE TRADING CO' },
  party: { name: 'Rajesh Kumar' },
  invoice: { number: 104 },
  items: [{ name: 'Parle-G', qty: 10, rate: 76, gst: 0 }]
};

const draw = (data, state) => SCREENS['wa-web'].render(data, state ?? {});

test('sharing a bill attaches the bill, and says nothing about pending payment', () => {
  const html = draw(SHOP);
  assert.ok(!/pending/i.test(html),
    'a bill made a moment ago is not overdue, so the word should not appear');
  assert.ok(html.includes(invoiceFileName(SHOP)),
    `the PDF should be named the way the app names it, got ${html.match(/[\w]+_sales_invoice_[\w]+\.pdf/) ?? 'no file at all'}`);
});

test('the PDF is named exactly as the phone names it', () => {
  /* One function, two screens: a clip that shares from a phone and a clip
     that shares from a laptop cannot disagree about the file. */
  const laptop = draw(SHOP);
  const phone = SCREENS['wa-chat'].render(SHOP, {});
  const name = invoiceFileName(SHOP);
  assert.ok(laptop.includes(name) && phone.includes(name));
});

test('the words beside the bill are the recipe\'s when it writes them', () => {
  const html = draw({ ...SHOP, whatsapp: { message: 'Bhai, bill bhej diya' } });
  assert.ok(html.includes('Bhai, bill bhej diya'));
});

test('a reminder clip still sends the link and the pending wording', () => {
  const html = draw({ ...SHOP, whatsapp: { reminder: true } });
  assert.ok(/pending/i.test(html), 'this is the flow that chases a payment');
  assert.ok(html.includes('mybillbook.in/cpp/invoice'), 'a reminder sends a link, not a PDF');
  assert.ok(!html.includes(invoiceFileName(SHOP)), 'and no attachment');
});

test('the bill is attached before Send is pressed, not conjured by pressing it', () => {
  /* The composer is already loaded when the tab opens - myBillBook puts it
     there - and the owner's last act is Send. */
  const waiting = draw(SHOP, { sent: 0 });
  const sent = draw(SHOP, { sent: 1 });
  assert.ok(waiting.includes(invoiceFileName(SHOP)), 'waiting in the composer');
  assert.ok(sent.includes(invoiceFileName(SHOP)), 'and delivered in the chat');
});
