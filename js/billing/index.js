/* Billing desk – index */
import { store } from '../store.js';
import { $, $$ } from '../utils.js';
import { backup, exportCsv, restore } from './backup.js';
import { openBill, openShop, renderBills, renderDialog } from './bills.js';
import { addPayment, loadAll, removeBill, saveShop, setStatus } from './data.js';
import { renderLines, renderPicker, renderSteps, resetDraft, submitBill, syncForm, updateDraft } from './new-bill.js';
import { openSavedPdf, saveBillFile } from './pdf.js';
import { periodData, renderChart, renderSales, shift } from './sales.js';
import { LKEY, S, calc, getBill, lineAmt, newDraft, num, r2, rs } from './state.js';
import { bt } from './text.js';
import { applyBT, btoast, renderAll, showTab } from './ui.js';
import { waURL } from './whatsapp.js';

export function bind(){
  S.dlg = document.getElementById('bdDlg');
  $('#bdTabs').addEventListener('click', function(e){ var b = e.target.closest('button[data-bd]'); if (b) showTab(b.dataset.bd); });
  $('#bdLang').addEventListener('click', function(e){
    var b = e.target.closest('button[data-l]'); if (!b || b.dataset.l === S.lang) return;
    S.lang = b.dataset.l; try { localStorage.setItem(LKEY, S.lang); } catch(x){}
    applyBT(); renderSteps(); showTab(S.tab);
    if (S.dlg.open){ if (S.dlgState.mode === 'shop') openShop(); else renderDialog(); }
  });
  $('#bdShopBtn').addEventListener('click', openShop);

  [['bd-name', 'customer'], ['bd-phone', 'phone'], ['bd-date', 'date'], ['bd-site', 'site'], ['bd-vehicle', 'vehicle'], ['bd-due', 'due'],
   ['bd-discount', 'discount'], ['bd-transport', 'transport'], ['bd-gst', 'gst'], ['bd-paid', 'paid'], ['bd-notes', 'notes']].forEach(function(p){
    document.getElementById(p[0]).addEventListener('input', function(e){ S.draft[p[1]] = e.target.value; updateDraft(); });
  });
  $('#bd-name').addEventListener('change', function(){
    var n = S.draft.customer.trim().toLowerCase(); if (!n) return;
    var prev = S.bills.slice().sort(function(a, b){ return a.date < b.date ? 1 : -1; }).filter(function(b){ return (b.customer || '').trim().toLowerCase() === n; })[0];
    if (!prev) return;
    if (!S.draft.phone && prev.phone) S.draft.phone = prev.phone;
    if (S.draft.dtype === 'delivery' && !S.draft.site && prev.site) S.draft.site = prev.site;
    syncForm(); updateDraft();
  });
  $('#bd-mode').addEventListener('change', function(e){ S.draft.mode = e.target.value; updateDraft(); });
  $('#bd-status').addEventListener('click', function(e){ var b = e.target.closest('button[data-st]'); if (b){ S.draft.status = b.dataset.st; renderSteps(); } });
  $('#bd-dtype').addEventListener('click', function(e){ var b = e.target.closest('button[data-dt]'); if (b){ S.draft.dtype = b.dataset.dt; renderSteps(); updateDraft(); } });
  $('#bd-psearch').addEventListener('input', function(e){ S.pickQ = e.target.value; renderPicker(); });
  $('#bd-cats').addEventListener('click', function(e){ var b = e.target.closest('button[data-c]'); if (b){ S.pickCat = b.dataset.c; renderPicker(); } });
  $('#bd-chips').addEventListener('click', function(e){
    var b = e.target.closest('button[data-pid]'); if (!b) return;
    var p = b.dataset.pid === 'custom' ? null : store.products.filter(function(x){ return String(x.id) === b.dataset.pid; })[0];
    S.draft.items.push(p
      ? {p:p.id, name:p.name, cat:p.category, desc:'', qty:'1', unit:p.unit || 'unit', rate:(p.callForPrice || !p.price) ? '' : String(p.price)}
      : {p:'custom', name:'', cat:'other', desc:'', qty:'1', unit:'unit', rate:''});
    renderLines(); updateDraft();
    var last = $$('#bd-lines .bd-line').pop(), f = last && $(p ? 'input[data-f="qty"]' : 'input[data-f="name"]', last);
    if (f){ f.focus(); f.select(); }
  });
  $('#bd-lines').addEventListener('input', function(e){
    var row = e.target.closest('.bd-line'); if (!row || !e.target.dataset.f) return;
    var l = S.draft.items[+row.dataset.i]; l[e.target.dataset.f] = e.target.value;
    $('[data-amt]', row).textContent = rs(lineAmt(l)); updateDraft();
  });
  $('#bd-lines').addEventListener('click', function(e){
    var b = e.target.closest('[data-act="rm"]'); if (!b) return;
    S.draft.items.splice(+b.closest('.bd-line').dataset.i, 1); renderLines(); updateDraft();
  });
  $('#bd-clear').addEventListener('click', function(){ resetDraft(false); });
  $('#bdForm').addEventListener('submit', submitBill);

  $('#bd-q').addEventListener('input', function(e){ S.q = e.target.value; renderBills(); });
  $('#bd-fstatus').addEventListener('change', function(e){ S.fStatus = e.target.value; renderBills(); });
  $('#bd-fpay').addEventListener('change', function(e){ S.fPay = e.target.value; renderBills(); });
  $('#bd-list').addEventListener('click', function(e){
    var act = e.target.closest('[data-act]'); if (!act) return;
    var row = act.closest('.bd-bill'); if (!row) return;
    if (act.dataset.act === 'view') openBill(row.dataset.id);
    if (act.dataset.act === 'pay'){ openBill(row.dataset.id); S.dlgState.mode = 'pay'; renderDialog(); }
  });
  $('#bd-list').addEventListener('change', function(e){
    var s = e.target.closest('select[data-act="status"]'); if (!s) return;
    var b = getBill(s.closest('.bd-bill').dataset.id); if (!b) return;
    var prevSt = b.status; b.status = s.value;
      setStatus(b.id, s.value).catch(function(){ b.status = prevSt; s.value = prevSt; btoast(bt('saveFail')); });
  });

  S.dlg.addEventListener('close', function(){ S.dlgState.id = null; });
  S.dlg.addEventListener('click', function(e){
    if (e.target === S.dlg){ S.dlg.close(); return; }
    var a = e.target.closest('[data-act]'); if (!a) return;
    var act = a.dataset.act, b = getBill(S.dlgState.id);
    if (act === 'close') S.dlg.close();
    else if (act === 'pdf' && b) saveBillFile(b, 'pdf');
      else if (act === 'savedPdf' && b) openSavedPdf(b);
    else if (act === 'img' && b) saveBillFile(b, 'img');
    else if (act === 'wa' && b) window.open(waURL(b), '_blank', 'noopener');
    else if (act === 'payOpen'){ S.dlgState.mode = 'pay'; renderDialog(); }
    else if (act === 'payCancel'){ S.dlgState.mode = 'view'; renderDialog(); }
    else if (act === 'paySave' && b){
      var amt = r2(num($('#bd-pay-amt').value)), c = calc(b);
      if (amt <= 0) return;
      amt = Math.min(amt, c.bal);
      addPayment(b.id, amt, $('#bd-pay-mode').value).then(function(){ S.dlgState.mode = 'view'; renderDialog(); renderAll(); btoast(bt('paySaved')); })
          .catch(function(){ btoast(bt('saveFail')); });
    }
    else if (act === 'dup' && b){
      S.draft = newDraft(S.draft.mode);
      S.draft.customer = b.customer || ''; S.draft.phone = b.phone || ''; S.draft.dtype = b.dtype || 'pickup'; S.draft.site = b.site || ''; S.draft.vehicle = b.vehicle || '';
      S.draft.transport = b.transport ? String(b.transport) : ''; S.draft.gst = b.gst ? String(b.gst) : ''; S.draft.notes = b.notes || '';
      S.draft.items = (b.items || []).map(function(l){ return {p:l.p, name:l.name || '', cat:l.cat || 'other', desc:l.desc || '', qty:String(l.qty), unit:l.unit || '', rate:String(l.rate)}; });
      S.dlg.close(); showTab('new'); syncForm(); renderLines(); updateDraft();
    }
    else if (act === 'del' && b){
      if (!S.dlgState.armed){
        S.dlgState.armed = true; renderDialog();
        setTimeout(function(){ if (S.dlgState.armed){ S.dlgState.armed = false; if (S.dlg.open && S.dlgState.mode === 'view') renderDialog(); } }, 4000);
        return;
      }
      removeBill(b.id).then(function(){ S.dlg.close(); renderAll(); }).catch(function(){ btoast(bt('saveFail')); });
    }
    else if (act === 'shopSave'){
      var shopNew = {name:$('#bd-s-name').value.trim(), address:$('#bd-s-addr').value.trim(), phone:$('#bd-s-phone').value.trim(), gstin:$('#bd-s-gstin').value.trim()};
        saveShop(shopNew).then(function(){ S.dlg.close(); updateDraft(); btoast(bt('shopSaved')); }).catch(function(){ btoast(bt('saveFail')); });
    }
  });

  $('#bd-modeSeg').addEventListener('click', function(e){ var b = e.target.closest('button[data-mode]'); if (b){ S.mode = b.dataset.mode; renderSales(); } });
  $('#bd-viewSeg').addEventListener('click', function(e){ var b = e.target.closest('button[data-v]'); if (b){ S.view = b.dataset.v; renderSales(); } });
  $('#bd-prev').addEventListener('click', function(){ shift(-1); });
  $('#bd-next').addEventListener('click', function(){ shift(1); });
  $('#bd-csv').addEventListener('click', exportCsv);
  $('#bd-backupBtn').addEventListener('click', backup);
  $('#bd-restoreBtn').addEventListener('click', function(){ $('#bd-restoreFile').click(); });
  $('#bd-restoreFile').addEventListener('change', function(e){ var f = e.target.files && e.target.files[0]; if (f) restore(f); e.target.value = ''; });
  if (window.ResizeObserver){
    var lastW = 0;
    new ResizeObserver(function(en){
      var w = Math.floor(en[0].contentRect.width);
      if (w && w !== lastW){ lastW = w; if (S.tab === 'sales' && S.view === 'chart') renderChart(periodData()); }
    }).observe($('#bd-chart'));
  }
}

var started = false;
/* called when the owner opens the panel: loads bills + shop details from Supabase the first time */
export async function onOpen(){
  if (!started){ started = true; bind(); syncForm(); renderLines(); }
  applyBT();
  if (!S.loaded){
    try { await loadAll(); } catch(e){ console.error(e); btoast(bt('loadFail')); }
  }
  showTab(S.tab);
}
