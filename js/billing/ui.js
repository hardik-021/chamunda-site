/* Billing desk – ui */
import { $, $$, esc } from '../utils.js';
import { renderBills } from './bills.js';
import { renderCustList, renderLines, renderPicker, updateDraft } from './new-bill.js';
import { renderSales } from './sales.js';
import { MODES, S, STATUSES, TKEY } from './state.js';
import { bt } from './text.js';

/* ---------- small UI helpers ---------- */
var tTimer;
export function btoast(msg){
  var el = $('#bdToast'); el.textContent = msg; el.hidden = false;
  try { if (el.showPopover && !el.matches(':popover-open')) el.showPopover(); } catch(e){}
  clearTimeout(tTimer);
  tTimer = setTimeout(function(){
    el.hidden = true;
    try { if (el.hidePopover && el.matches(':popover-open')) el.hidePopover(); } catch(e){}
  }, 3600);
}
export function dlFile(name, data, mime){
  try {
    var blob = (data instanceof Blob) ? data : new Blob([data], {type:mime || 'text/plain'});
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(url); a.remove(); }, 1500);
    btoast(bt('dlSaved'));
  } catch(e){ btoast(bt('dlFail')); }
}
export function applyBT(){
  $$('#panelBox [data-bt]').forEach(function(el){ el.textContent = bt(el.getAttribute('data-bt')); });
  $$('#panelBox [data-bt-ph]').forEach(function(el){ el.setAttribute('placeholder', bt(el.getAttribute('data-bt-ph'))); });
  $$('#panelBox [data-bt-aria]').forEach(function(el){ el.setAttribute('aria-label', bt(el.getAttribute('data-bt-aria'))); });
  $$('#bdLang button').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.l === S.lang)); });
  $('#bd-mode').innerHTML = MODES.map(function(m){ return '<option value="' + m + '">' + esc(bt(m)) + '</option>'; }).join('');
  $('#bd-mode').value = S.draft.mode;
  $('#bd-fstatus').innerHTML = '<option value="all">' + esc(bt('fStatusAll')) + '</option>' + STATUSES.map(function(s){ return '<option value="' + s + '">' + esc(bt('st_' + s)) + '</option>'; }).join('');
  $('#bd-fstatus').value = S.fStatus;
  $('#bd-fpay').innerHTML = '<option value="all">' + esc(bt('fPayAll')) + '</option><option value="due">' + esc(bt('fDue')) + '</option><option value="paid">' + esc(bt('fPaid')) + '</option>';
  $('#bd-fpay').value = S.fPay;
}
export function showTab(tab){
  if (['products', 'new', 'bills', 'sales'].indexOf(tab) < 0) tab = 'products';
  S.tab = tab;
  try { sessionStorage.setItem(TKEY, tab); } catch(e){}
  $$('#bdTabs button').forEach(function(b){ if (b.dataset.bd === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  $('#bd-view-products').hidden = tab !== 'products';
  ['new', 'bills', 'sales'].forEach(function(x){ $('#bd-view-' + x).hidden = x !== tab; });
  $('#bdTools').hidden = tab === 'products';
  $('#bdKeep').hidden = tab === 'products';
  if (tab === 'new'){ renderPicker(); renderLines(); renderCustList(); updateDraft(); }
  if (tab === 'bills') renderBills();
  if (tab === 'sales') renderSales();
}

export function renderAll(){ renderCustList(); if (S.tab === 'bills') renderBills(); if (S.tab === 'sales') renderSales(); if (S.tab === 'new') updateDraft(); }
