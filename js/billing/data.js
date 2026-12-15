/* Billing desk – data */
import { store } from '../store.js';
import { sb } from '../supabase.js';
import { $, digits } from '../utils.js';
import { S, today } from './state.js';

const SEL = '*, bill_items(*), payments(*)';
const isUuid = v => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v || '');

/* database row  ->  the bill shape used by the billing screens */
export function fromRow(r) {
  return {
    id: r.id, no: r.bill_no, date: r.bill_date, dtype: r.delivery_type, due: r.due_date || '',
    customer: r.customer_name, phone: r.customer_phone, site: r.site, vehicle: r.vehicle,
    items: (r.bill_items || []).slice().sort(function (a, b) { return (a.position || 0) - (b.position || 0); }).map(function (i) {
      return { p: i.product_id || 'custom', name: i.name, cat: i.category, desc: i.description || '', qty: Number(i.qty), unit: i.unit, rate: Number(i.rate) };
    }),
    discount: Number(r.discount), transport: Number(r.transport), gst: Number(r.gst_rate),
    payments: (r.payments || []).slice().sort(function (a, b) { return a.created_at < b.created_at ? -1 : 1; }).map(function (p) {
      return { id: p.id, amt: Number(p.amount), mode: p.mode, date: p.paid_on };
    }),
    status: r.status, notes: r.notes, pdfPath: r.pdf_path || '', createdAt: r.created_at
  };
}

export async function reloadBill(id) {
  var r = await sb.from('bills').select(SEL).eq('id', id).single();
  if (r.error) throw r.error;
  var nb = fromRow(r.data), i = S.bills.findIndex(function (x) { return x.id === id; });
  if (i > -1) S.bills[i] = nb; else S.bills.push(nb);
  S.bills.sort(function (a, b) { return (b.no || 0) - (a.no || 0); });
  return nb;
}

/* shop details + every bill (loaded in pages of 500) */
export async function loadAll() {
  var s = await sb.from('shop_settings').select('*').eq('id', 1).maybeSingle();
  if (s.error) throw s.error;
  S.shop = s.data ? { name: s.data.name, address: s.data.address, phone: s.data.phone, gstin: s.data.gstin } : {};
  var all = [], from = 0, size = 500;
  for (;;) {
    var r = await sb.from('bills').select(SEL).order('bill_no', { ascending: false }).range(from, from + size - 1);
    if (r.error) throw r.error;
    all = all.concat(r.data);
    if (r.data.length < size) break;
    from += size;
  }
  S.bills = all.map(fromRow);
  S.loaded = true;
}

/* one call saves the bill, its items and payments; the server works out the totals */
export async function createBill(b) {
  var payload = {
    bill_date: b.date, customer_name: b.customer, customer_phone: b.phone, delivery_type: b.dtype,
    site: b.site, vehicle: b.vehicle, due_date: b.due || null, discount: b.discount, transport: b.transport,
    gst_rate: b.gst, status: b.status, notes: b.notes,
    items: b.items.map(function (l) {
      return { product_id: isUuid(l.p) ? l.p : null, name: l.name, category: l.cat, description: l.desc, qty: l.qty, unit: l.unit, rate: l.rate };
    }),
    payments: (b.payments || []).map(function (p) { return { amount: p.amt, mode: p.mode, paid_on: p.date }; })
  };
  var r = await sb.rpc('create_bill', { p: payload });
  if (r.error) throw r.error;
  return reloadBill(r.data.id);
}

export async function addPayment(id, amt, mode) {
  var r = await sb.from('payments').insert({ bill_id: id, amount: amt, mode: mode, paid_on: today() });
  if (r.error) throw r.error;
  return reloadBill(id);
}

export async function setStatus(id, status) {
  var r = await sb.from('bills').update({ status: status }).eq('id', id);
  if (r.error) throw r.error;
}

export async function removeBill(id) {
  var b = S.bills.find(function (x) { return x.id === id; });
  var r = await sb.from('bills').delete().eq('id', id);
  if (r.error) throw r.error;
  if (b && b.pdfPath) sb.storage.from('bill-pdfs').remove([b.pdfPath]).catch(function () {});
  S.bills = S.bills.filter(function (x) { return x.id !== id; });
}

export async function saveShop(o) {
  var d = digits(o.phone), wa = d.length === 10 ? '91' + d : d;
  var r = await sb.from('shop_settings').update({ name: o.name, address: o.address, phone: o.phone, whatsapp: wa.slice(0, 15), gstin: o.gstin }).eq('id', 1);
  if (r.error) throw r.error;
  S.shop = o;
  var s = store.shop;                       // the public website uses the new details too
  s.name = o.name || s.name; s.address = o.address; s.gstin = o.gstin;
  if (o.phone) s.phoneDisplay = o.phone;
  if (wa) s.phone = wa;
}

/* PDF copy in the private bucket 'bill-pdfs' (file name = bill id; the path is kept in bills.pdf_path) */
export async function uploadBillPdf(b, blob) {
  var path = b.id + '.pdf';
  var up = await sb.storage.from('bill-pdfs').upload(path, blob, { contentType: 'application/pdf', upsert: true });
  if (up.error) throw up.error;
  var r = await sb.from('bills').update({ pdf_path: path }).eq('id', b.id);
  if (r.error) throw r.error;
  b.pdfPath = path;
}
export async function downloadSavedPdf(path) {
  var r = await sb.storage.from('bill-pdfs').download(path);
  if (r.error) throw r.error;
  return r.data;
}
