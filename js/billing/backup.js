/* Billing desk – backup */
import { createBill } from './data.js';
import { S, calc, lineName, noStr, num, today, validBill } from './state.js';
import { bt } from './text.js';
import { btoast, dlFile, renderAll } from './ui.js';

export function csvCell(v){ v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
export function exportCsv(){
  var prefix = S.mode === 'daily' ? S.month : String(S.year);
  var rows = S.bills.filter(function(b){ return b.date.indexOf(prefix) === 0; }).sort(function(a, b){ return a.date < b.date ? -1 : a.date > b.date ? 1 : (+a.no || 0) - (+b.no || 0); });
  var out = [bt('csvHead')];
  rows.forEach(function(b){
    var c = calc(b);
    out.push([noStr(b.no), b.date, b.customer || bt('walkin'), b.phone || '', (b.items || []).map(function(l){ return lineName(l) + ' ' + num(l.qty) + ' ' + (l.unit || ''); }).join('; '), c.total, c.disc, c.paid, c.bal, bt('st_' + b.status)].map(csvCell).join(','));
  });
  dlFile('chamunda-sales-' + prefix + '.csv', '\ufeff' + out.join('\r\n'), 'text/csv;charset=utf-8');
}
export function backup(){
  var data = {app:'chamunda-billing', version:1, exportedAt:new Date().toISOString(), shop:S.shop, bills:S.bills};
  dlFile('chamunda-bills-backup-' + today() + '.json', JSON.stringify(data), 'application/json');
}
export async function restore(file){
  var r = new FileReader();
  r.onload = async function(){
    var obj = null; try { obj = JSON.parse(r.result); } catch(e){}
    if (!obj || obj.app !== 'chamunda-billing' || !Array.isArray(obj.bills)){ btoast(bt('restoreBad')); return; }
    var have = {}, added = 0;
    S.bills.forEach(function(b){ have[b.id] = 1; });
    for (var i = 0; i < obj.bills.length; i++){
      var b = obj.bills[i];
      if (!validBill(b) || have[b.id]) continue;
      try { await createBill(b); added++; } catch(e){ console.error(e); }
    }
    renderAll();
    btoast(added ? bt('restored', {n:added}) : bt('restoreNone'));
  };
  r.readAsText(file);
}
