import { esc } from '../src/esc.js';
import { summarise, taxableOf } from '../src/money.js';
import { invoiceOf } from '../src/invoice.js';

export const name = 'e-invoice';

/* The e-Invoice - the bill as the GST portal signed it.
 *
 * The invoice screen can now generate one and show the IRN; this is the
 * document that IRN belongs to, and the beat a GST-compliance script ends
 * on: the QR, the acknowledgement number, and the goods as the portal has
 * them.
 *
 * COPIED from the product demo in Downloads at 2:21. The recording is 4K, so
 * cropping and enlarging that frame makes the page legible, and these
 * headings are read off it rather than remembered:
 *
 *   1.e-Invoice Details   IRN (64 characters, wrapped over two lines),
 *                         Ack. No, Ack. Date
 *   2.Transaction Details Supply Type Code, Document No, Place of Supply,
 *                         Document Type, Document Date
 *   3.Party Details       Supplier and Recipient, each GSTIN, name, address
 *   4.Goods Details       Sno, Product Description, HSN Code, Qty, Unit,
 *                         Unit Price (Rs), Discount (Rs), Taxable Amount(Rs)
 *                         then a strip: Taxable Amt, CGST Amt, SGST Amt,
 *                         IGST Amt, CESS Amt, State CESS Amt, Discount,
 *                         Total Inv. Amt
 *
 * Note what the real one does with HSN codes: 1905 for biscuits, 1806 for
 * chocolate, 2005 for crisps. The studio gives each item the code its own
 * recipe states and falls back to one code for everything, which is honest
 * about not knowing rather than inventing six plausible ones.
 */
export const device = 'desktop';
export const url = 'mybillbook.in/app/home/vouchers/sales_invoice/einvoice';

export const focus = { x: 360, y: 203, scale: 1 };

/* A document: nothing to press, places worth a close-up instead. */
export const targets = {};

export const zoomPoints = {
  irn: { x: 360, y: 87 },
  'ack-no': { x: 120, y: 101 },
  'party-details': { x: 360, y: 215 },
  'goods-details': { x: 360, y: 278 },
  'tax-strip': { x: 360, y: 305 }
};

export const needsSeconds = 4;

const inr = n => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* The 64-character IRN the portal returns.
 *
 * Derived from the business and the invoice number rather than random, so
 * the same clip shows the same IRN in every frame - and so the one on the
 * invoice screen and the one on this document are the same string. */
export function irnFor(data) {
  const seed = `${data?.business?.gstin ?? ''}|${invoiceOf(data ?? {}).number ?? 1}`;
  let a = 0x811c9dc5;
  const out = [];
  for (let i = 0; i < 64; i++) {
    a ^= seed.charCodeAt(i % seed.length) + i * 31;
    a = (a * 0x01000193) >>> 0;
    /* Mixed down from the high bits as well: taking the low four alone
       produced runs of zeros, and an IRN with 0000000 in it reads as a
       rendering fault rather than as a signature. */
    /* >>> 0 before the remainder: XOR hands back a SIGNED 32-bit integer, a
       negative one indexes nothing, and the join silently dropped those
       characters - the IRN came out 36 long instead of 64. */
    out.push('0123456789abcdef'[((a ^ (a >>> 13)) >>> 0) % 16]);
  }
  return out.join('');
}

export function ackFor(data) {
  const seed = Number(invoiceOf(data ?? {}).number ?? 1) || 1;
  return String(162626000000000 + seed * 4444);
}

export function render(data, state) {
  const items = (data?.items ?? []).slice(0, 6);
  const sums = summarise(data?.items ?? []);
  const inv = invoiceOf(data ?? {});
  const business = data?.business ?? {};
  const party = data?.party ?? {};
  const irn = irnFor(data);

  const row = (item, i) => `
    <tr>
      <td>${i + 1}</td>
      <td class="l">${esc(item.name)}</td>
      <td>${esc(String(item.hsn ?? '1905'))}</td>
      <td>${Number(item.qty ?? 1).toFixed(1)}</td>
      <td>${esc(item.unit || 'PCS')}</td>
      <td class="r">${inr(item.rate)}</td>
      <td class="r">0</td>
      <td class="r">${inr(taxableOf(item))}</td>
    </tr>`;

  return `
<div class="screen ewbscreen">
  <div class="ewb einv">
    <div class="ewb-head">
      <div class="einv-who">
        <div class="einv-gstin">${esc(business.gstin || '09BSNPC2383N3Z5')}</div>
        <div class="einv-name">${esc(business.name || 'Business')}</div>
        <div>${esc(business.address || '')}</div>
      </div>
      <!-- The signed QR. A plain block, like the e-Way Bill's: a scannable
           code on a demonstration document leads somewhere real. -->
      <div class="ewb-qr"></div>
    </div>

    <div class="einv-sec">1.e-Invoice Details</div>
    <div class="einv-box">
      <div class="einv-irn" id="irn"><b>IRN:</b> ${esc(irn.slice(0, 32))}<br><span class="einv-irn2">${esc(irn.slice(32))}</span></div>
      <div id="ack-no"><b>Ack. No:</b> ${esc(ackFor(data))}</div>
      <div><b>Ack. Date:</b> ${esc(inv.date ?? '19/11/2026')}</div>
    </div>

    <div class="einv-sec">2.Transaction Details</div>
    <div class="einv-box two">
      <div><b>Supply Type Code:</b> B2B</div>
      <div><b>Document No:</b> CB/SL/25-26/${esc(String(inv.number))}</div>
      <div><b>Place of Supply:</b> ${esc(String(data?.invoice?.placeOfSupply ?? 'KARNATAKA')).toUpperCase()}</div>
      <div><b>Document Date:</b> ${esc(inv.date ?? '19/11/2026')}</div>
      <div><b>Document Type:</b> Tax Invoice</div>
    </div>

    <div class="einv-sec">3.Party Details</div>
    <div class="einv-parties" id="party-details">
      <div class="einv-party">
        <b>Supplier</b>
        <div>GSTIN : ${esc(business.gstin || '09BSNPC2383N3Z5')}</div>
        <div class="einv-strong">${esc(business.name || 'Business')}</div>
        <div>${esc(business.address || '')}</div>
      </div>
      <div class="einv-party">
        <b>Recipient</b>
        <div>Name : <span class="einv-strong">${esc(party.name || 'Party')}</span></div>
        <div>GSTIN : ${esc(party.gstin || '-')}</div>
        <div>${esc(party.address || '')}</div>
      </div>
    </div>

    <div class="einv-sec">4.Goods Details</div>
    <table class="ewb-tbl" id="goods-details">
      <tr>
        <th>Sno</th><th class="l">Product Description</th><th>HSN Code</th><th>Qty</th>
        <th>Unit</th><th class="r">Unit Price (Rs)</th><th class="r">Discount (Rs)</th>
        <th class="r">Taxable Amount(Rs)</th>
      </tr>
      ${items.map(row).join('')}
    </table>

    <table class="ewb-tbl einv-tax" id="tax-strip">
      <tr>
        <th>Taxable Amt</th><th>CGST Amt</th><th>SGST Amt</th><th>IGST Amt</th>
        <th>CESS Amt</th><th>State CESS Amt</th><th>Discount</th><th>Total Inv. Amt</th>
      </tr>
      <tr>
        <td>${inr(sums.taxable)}</td>
        <td>${inr(sums.cgst)}</td>
        <td>${inr(sums.sgst)}</td>
        <td>0</td><td>0</td><td>0</td><td>0</td>
        <td><b>${inr(sums.total)}</b></td>
      </tr>
    </table>
  </div>
</div>`;
}
