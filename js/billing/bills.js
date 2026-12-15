/* Billing desk – bills */
import { $, esc } from '../utils.js';
import { billHTML } from './bill-view.js';
import { MODES, S, STATUSES, calc, fmtDate, getBill, lineName, noStr, rs, shopInfo } from './state.js';
import { bt } from './text.js';

/* ---------- bills list ---------- */
export function itemsSummary(b){ var it = b.items || []; if (!it.length) return ''; return lineName(it[0]) + (it.length > 1 ? ' +' + (it.length - 1) : ''); }
export function renderBills(){
  var list = $('#bd-list');
  $('#bd-count').textContent = '';
  if (!S.bills.length){
    list.innerHTML = '<div class="bd-empty"><h3>' + esc(bt('emptyTitle')) + '</h3><p>' + esc(bt('emptyBody')) + '</p></div>';
    return;
  }
  var q = S.q.trim().toLowerCase();
  var rows = S.bills.filter(function(b){
    var c = calc(b);
    if (S.fStatus !== 'all' && b.status !== S.fStatus) return false;
    if (S.fPay === 'due' && !(c.bal > 0)) return false;
    if (S.fPay === 'paid' && c.bal > 0) return false;
    if (q){ var hay = ((b.customer || '') + ' ' + (b.phone || '') + ' ' + noStr(b.no) + ' ' + b.no).toLowerCase(); if (hay.indexOf(q) < 0) return false; }
    return true;
  }).sort(function(a, b){ return a.date < b.date ? 1 : a.date > b.date ? -1 : ((+b.no || 0) - (+a.no || 0)); });
  $('#bd-count').textContent = bt('nBills', {n:rows.length});
  
  list.innerHTML = rows.slice(0, 150).map(function(b){
    var c = calc(b);
    return '<article class="bd-bill" data-id="' + esc(b.id) + '">' +
      '<div class="bd-b-no"><strong>' + esc(noStr(b.no)) + '</strong><small>' + esc(fmtDate(b.date, {day:'numeric', month:'short'})) + '</small></div>' +
      '<div class="bd-b-cust"><strong>' + esc(b.customer || bt('walkin')) + '' + '</strong><span class="bd-s">' + esc(itemsSummary(b)) + '</span></div>' +
      '<div class="bd-b-amt"><strong>' + esc(rs(c.total)) + '</strong></div>' +
      '<div class="bd-b-bal">' + (c.bal > 0 ? '<span class="bd-tag due">' + esc(bt('balance')) + ' ' + esc(rs(c.bal)) + '</span>' : '<span class="bd-tag paid">&#10003; ' + esc(bt('fPaid')) + '</span>') + '</div>' +
      '<div class="bd-b-st"><select data-act="status" aria-label="' + esc(bt('status')) + '">' + STATUSES.map(function(s){ return '<option value="' + s + '"' + (b.status === s ? ' selected' : '') + '>' + esc(bt('st_' + s)) + '</option>'; }).join('') + '</select></div>' +
      '<div class="bd-b-act"><button type="button" class="btn btn-ghost btn-sm" data-act="view">' + esc(bt('view')) + '</button>' +
      (c.bal > 0 ? '<button type="button" class="btn btn-ghost btn-sm" data-act="pay">' + esc(bt('receivePay')) + '</button>' : '') + '</div></article>';
  }).join('') + '';
}

/* ---------- dialogs ---------- */
export function openBill(id){ S.dlgState = {id:id, mode:'view', armed:false}; renderDialog(); if (!S.dlg.open) S.dlg.showModal(); }
export function renderDialog(){
  var b = getBill(S.dlgState.id);
  if (!b){ if (S.dlg.open) S.dlg.close(); return; }
  var c = calc(b);
  var head = '<div class="bd-dlg-head"><h3 id="bdDlgTitle">' + esc(bt('billWord')) + ' ' + esc(noStr(b.no)) + '</h3><button type="button" class="btn btn-ghost btn-sm" data-act="close">' + esc(bt('close')) + '</button></div>';
  if (S.dlgState.mode === 'pay'){
    S.dlg.innerHTML = '<div class="bd-dlg-in">' + head +
      '<div><strong>' + esc(b.customer || bt('walkin')) + '</strong><div class="bd-muted">' + esc(bt('balance')) + ': <b>' + esc(rs(c.bal)) + '</b></div></div>' +
      '<div class="bd-row2"><label class="bd-field"><span>' + esc(bt('amtReceived')) + '</span><input id="bd-pay-amt" type="text" inputmode="decimal" value="' + esc(c.bal) + '"></label>' +
      '<label class="bd-field"><span>' + esc(bt('payMode')) + '</span><select id="bd-pay-mode">' + MODES.map(function(m){ return '<option value="' + m + '">' + esc(bt(m)) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="bd-dlg-actions"><button type="button" class="btn btn-primary" data-act="paySave">' + esc(bt('save')) + '</button><button type="button" class="btn btn-ghost" data-act="payCancel">' + esc(bt('cancel')) + '</button></div></div>';
    return;
  }
  S.dlg.innerHTML = '<div class="bd-dlg-in">' + head + '<div style="overflow:auto">' + billHTML(b) + '</div>' +
    '<div class="bd-dlg-actions">' +
    '<button type="button" class="btn btn-primary" data-act="pdf">' + esc(bt('savePdf')) + '</button>' +
    '<button type="button" class="btn btn-ghost" data-act="img">' + esc(bt('saveImg')) + '</button>' +
    (b.pdfPath ? '<button type="button" class="btn btn-ghost" data-act="savedPdf">' + esc(bt('openSaved')) + '</button>' : '') +
      '<button type="button" class="btn btn-ghost" data-act="wa">' + esc(bt('sendWa')) + '</button>' +
    (c.bal > 0 ? '<button type="button" class="btn btn-ghost" data-act="payOpen">' + esc(bt('receivePay')) + '</button>' : '') +
    '<button type="button" class="btn btn-ghost" data-act="dup">' + esc(bt('duplicate')) + '</button>' +
    '<button type="button" class="btn btn-ghost danger-t" data-act="del">' + esc(S.dlgState.armed ? bt('delSure') : bt('del')) + '</button></div></div>';
}
export function openShop(){
  S.dlgState = {id:null, mode:'shop', armed:false};
  var s = shopInfo();
  S.dlg.innerHTML = '<div class="bd-dlg-in"><div class="bd-dlg-head"><h3 id="bdDlgTitle">' + esc(bt('shopBtn')) + '</h3><button type="button" class="btn btn-ghost btn-sm" data-act="close">' + esc(bt('close')) + '</button></div>' +
    '<label class="bd-field"><span>' + esc(bt('shopName')) + '</span><input id="bd-s-name" type="text" maxlength="80" value="' + esc(s.name) + '"></label>' +
    '<label class="bd-field"><span>' + esc(bt('shopAddr')) + '</span><input id="bd-s-addr" type="text" maxlength="160" value="' + esc(s.address) + '"></label>' +
    '<div class="bd-row2"><label class="bd-field"><span>' + esc(bt('shopPhone')) + '</span><input id="bd-s-phone" type="tel" maxlength="30" value="' + esc(s.phone) + '"></label>' +
    '<label class="bd-field"><span>' + esc(bt('gstin')) + '</span><input id="bd-s-gstin" type="text" maxlength="20" value="' + esc(s.gstin) + '"></label></div>' +
    '<div class="bd-dlg-actions"><button type="button" class="btn btn-primary" data-act="shopSave">' + esc(bt('save')) + '</button></div></div>';
  S.dlg.showModal();
}
