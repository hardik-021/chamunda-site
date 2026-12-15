/* Billing desk – new-bill */
import { CATS } from '../categories.js';
import { catName } from '../i18n.js';
import { store } from '../store.js';
import { $, $$, esc } from '../utils.js';
import { billHTML } from './bill-view.js';
import { openBill } from './bills.js';
import { createBill } from './data.js';
import { savePdfToCloud } from './pdf.js';
import { S, STATUSES, calc, lineAmt, lineName, newDraft, nextNo, noStr, num, rs, today } from './state.js';
import { bt } from './text.js';
import { btoast } from './ui.js';

/* ---------- new bill: form ---------- */
export function renderSteps(){
  $('#bd-status').innerHTML = STATUSES.map(function(s){
    return '<button type="button" data-st="' + s + '" aria-pressed="' + (S.draft.status === s) + '"><span class="bd-dot"></span>' + esc(bt('st_' + s)) + '</button>';
  }).join('');
  $('#bd-dtype').innerHTML = ['pickup', 'delivery'].map(function(d){
    return '<button type="button" data-dt="' + d + '" aria-pressed="' + (S.draft.dtype === d) + '"><span class="bd-dot"></span>' + esc(bt(d)) + '</button>';
  }).join('');
  $('#bd-delbox').hidden = S.draft.dtype !== 'delivery';
}
export function syncForm(){
  $('#bd-name').value = S.draft.customer; $('#bd-phone').value = S.draft.phone; $('#bd-date').value = S.draft.date;
  $('#bd-site').value = S.draft.site; $('#bd-vehicle').value = S.draft.vehicle; $('#bd-due').value = S.draft.due;
  $('#bd-discount').value = S.draft.discount; $('#bd-transport').value = S.draft.transport; $('#bd-gst').value = S.draft.gst;
  $('#bd-paid').value = S.draft.paid; $('#bd-mode').value = S.draft.mode; $('#bd-notes').value = S.draft.notes;
  renderSteps();
}
export function renderCustList(){
  var seen = {}, names = [];
  S.bills.slice().sort(function(a, b){ return a.date < b.date ? 1 : -1; }).forEach(function(b){
    var n = (b.customer || '').trim(), k = n.toLowerCase();
    if (n && !seen[k]){ seen[k] = 1; names.push(n); }
  });
  $('#bd-custlist').innerHTML = names.slice(0, 60).map(function(n){ return '<option value="' + esc(n) + '"></option>'; }).join('');
}
export function renderPicker(){
  var cats = [{id:'all', n:bt('all')}].concat(CATS.map(function(c){ return {id:c.id, n:c[S.lang] || c.en}; }));
  $('#bd-cats').innerHTML = cats.map(function(c){ return '<button type="button" data-c="' + c.id + '" aria-pressed="' + (S.pickCat === c.id) + '">' + esc(c.n) + '</button>'; }).join('');
  var q = S.pickQ.trim().toLowerCase();
  var list = store.products.filter(function(p){
    if (S.pickCat !== 'all' && p.category !== S.pickCat) return false;
    if (!q) return true;
    return (p.name + ' ' + catName(p.category, 'en') + ' ' + catName(p.category, 'gu')).toLowerCase().indexOf(q) > -1;
  });
  var h = list.map(function(p){
    var pr = (p.callForPrice || !p.price) ? esc(bt('enterRate')) : esc(rs(p.price)) + ' / ' + esc(p.unit || 'unit');
    return '<button type="button" class="bd-chip' + (p.stock ? '' : ' off') + '" data-pid="' + esc(p.id) + '"><b>' + esc(p.name) + '</b><small>' + pr + '</small>' +
      (p.stock ? '' : '<em>' + esc(bt('outStock')) + '</em>') + '</button>';
  }).join('');
  if (!list.length) h += '<p class="bd-nomatch">' + esc(bt('noMatch')) + '</p>';
  h += '<button type="button" class="bd-chip dashed" data-pid="custom"><b>+ ' + esc(bt('other')) + '</b><small>' + esc(bt('custom')) + '</small></button>';
  $('#bd-chips').innerHTML = h;
}
export function renderLines(){
  var el = $('#bd-lines');
  if (!S.draft.items.length){ el.innerHTML = '<div class="bd-emptyline">' + esc(bt('noLines')) + '</div>'; return; }
  el.innerHTML = S.draft.items.map(function(l, i){
    var head = l.p === 'custom'
      ? '<input data-f="name" value="' + esc(l.name) + '" placeholder="' + esc(bt('itemName')) + '" aria-label="' + esc(bt('itemName')) + '">'
      : '<strong>' + esc(l.name) + '</strong>';
    return '<div class="bd-line" data-i="' + i + '"><div class="bd-line-head">' + head +
      '<button type="button" class="bd-x" data-act="rm" aria-label="' + esc(bt('remove')) + '" title="' + esc(bt('remove')) + '">&times;</button></div>' +
      '<div class="bd-line-grid">' +
      '<label class="bd-field bd-wide"><span>' + esc(bt('details')) + '</span><input data-f="desc" value="' + esc(l.desc) + '"></label>' +
      '<label class="bd-field"><span>' + esc(bt('qty')) + '</span><input data-f="qty" inputmode="decimal" value="' + esc(l.qty) + '"></label>' +
      '<label class="bd-field"><span>' + esc(bt('unit')) + '</span><input data-f="unit" list="units" value="' + esc(l.unit) + '"></label>' +
      '<label class="bd-field"><span>' + esc(bt('rate')) + '</span><input data-f="rate" inputmode="decimal" value="' + esc(l.rate) + '"></label>' +
      '<div class="bd-amt"><span>' + esc(bt('amount')) + '</span><strong data-amt>' + esc(rs(lineAmt(l))) + '</strong></div>' +
      '</div></div>';
  }).join('');
}
export function draftBill(){
  var del = S.draft.dtype === 'delivery';
  return {
    no:nextNo(), date:S.draft.date || today(), dtype:S.draft.dtype, due:del ? S.draft.due : '',
    customer:S.draft.customer.trim(), phone:S.draft.phone.trim(), site:del ? S.draft.site.trim() : '', vehicle:del ? S.draft.vehicle.trim() : '',
    items:S.draft.items.map(function(l){ return {p:l.p, name:(l.name || '').trim(), cat:l.cat || 'other', desc:(l.desc || '').trim(), qty:num(l.qty), unit:(l.unit || '').trim(), rate:num(l.rate)}; }),
    discount:num(S.draft.discount), transport:num(S.draft.transport), gst:num(S.draft.gst),
    payments:[], status:S.draft.status, notes:S.draft.notes.trim()
  };
}
export function draftPayments(total){
  var paid = Math.min(Math.max(num(S.draft.paid), 0), total);
  return paid > 0 ? [{amt:paid, mode:S.draft.mode, date:S.draft.date || today()}] : [];
}
export function trow(label, val, cls){ return '<div' + (cls ? ' class="' + cls + '"' : '') + '><span>' + esc(label) + '</span><span>' + esc(val) + '</span></div>'; }
export function renderTotals(){
  var b = draftBill(); b.payments = draftPayments(calc(b).total); var c = calc(b);
  $('#bd-totals').innerHTML = trow(bt('subtotal'), rs(c.sub)) +
    (c.disc ? trow(bt('discount'), '− ' + rs(c.disc)) : '') +
    (c.trans ? trow(bt('transport'), rs(c.trans)) : '') +
    (c.rate ? trow(bt('gst', {r:c.rate}), rs(c.gst)) : '') +
    trow(bt('total'), rs(c.total), 'big') +
    (c.paid ? trow(bt('received'), rs(c.paid)) : '') +
    trow(bt('balance'), rs(c.bal), 'due' + (c.bal === 0 ? ' zero' : ''));
}
export function updateDraft(){
  renderTotals();
  var b = draftBill(); b.payments = draftPayments(calc(b).total);
  $('#bd-paper').innerHTML = billHTML(b);
}
export function resetDraft(keepMode){
  S.draft = newDraft(keepMode ? S.draft.mode : 'cash');
  syncForm(); renderLines(); updateDraft();
}

export async function submitBill(e){
  e.preventDefault();
  var bill = draftBill();
  if (!bill.items.length){ btoast(bt('needItem')); return; }
  for (var i = 0; i < bill.items.length; i++){
    if (lineAmt(bill.items[i]) <= 0){
      btoast(bt('fixLine', {n:lineName(bill.items[i])}));
      var row = $$('#bd-lines .bd-line')[i], f = row && $('input[data-f="' + (num(bill.items[i].qty) > 0 ? 'rate' : 'qty') + '"]', row);
      if (f) f.focus();
      return;
    }
  }
  bill.payments = draftPayments(calc(bill).total);
  if (calc(bill).bal > 0 && !bill.customer){ btoast(bt('needName')); $('#bd-name').focus(); return; }
  var btn = $('#bd-save'); btn.disabled = true;
  try {
    var saved = await createBill(bill);
    resetDraft(true); renderCustList();
    openBill(saved.id);
    btoast(bt('savedBill', {no:noStr(saved.no)}));
    savePdfToCloud(saved);
  } catch(err){ console.error(err); btoast(bt('saveFail')); }
  finally { btn.disabled = false; }
}
