/* Billing desk – bill-view */
import { esc } from '../utils.js';
import { trow } from './new-bill.js';
import { calc, fmtDate, lineAmt, lineName, noStr, num, rs, shopInfo } from './state.js';
import { bt } from './text.js';

/* ---------- the bill (paper) ---------- */
export function payModes(b){
  var seen = {}, out = [];
  (b.payments || []).forEach(function(p){ if (p.mode && !seen[p.mode]){ seen[p.mode] = 1; out.push(bt(p.mode)); } });
  return out.join(', ');
}
export function billHTML(b){
  var c = calc(b), s = shopInfo(), del = b.dtype === 'delivery';
  var rows = (b.items || []).map(function(l){
    return '<tr><td>' + esc(lineName(l)) + (l.desc ? '<small>' + esc(l.desc) + '</small>' : '') + '</td><td>' + esc(num(l.qty)) + ' ' + esc(l.unit || '') + '</td><td>' + esc(rs(num(l.rate))) + '</td><td>' + esc(rs(lineAmt(l))) + '</td></tr>';
  }).join('');
  var pm = payModes(b);
  var sub = [s.address, s.phone].filter(Boolean).join(' · ');
  return '<article class="bd-paper">' +
    '<div class="bd-p-head"><div><div class="bd-p-shop">' + esc(s.name) + '</div>' + (sub ? '<div class="bd-p-sub">' + esc(sub) + '</div>' : '') + (s.gstin ? '<div class="bd-p-sub">' + esc(bt('gstinL')) + ': ' + esc(s.gstin) + '</div>' : '') + '</div>' +
    '<div class="bd-p-meta"><div class="bd-p-title">' + esc(bt('billWord')) + '</div><div>' + esc(bt('billNo')) + ' ' + esc(noStr(b.no)) + '</div><div>' + esc(fmtDate(b.date)) + '</div></div></div>' +
    '<div class="bd-p-cust"><div><span>' + esc(bt('customerL')) + '</span><br><strong>' + esc(b.customer || bt('walkin')) + '</strong>' + (del && b.site ? '<br><small>' + esc(bt('siteL')) + ': ' + esc(b.site) + '</small>' : '') + '</div>' + (b.phone ? '<div>' + esc(b.phone) + '</div>' : '') + '</div>' +
    '<div class="bd-tablewrap"><table class="bd-p-table"><thead><tr><th>' + esc(bt('itemCol')) + '</th><th>' + esc(bt('qty')) + '</th><th>' + esc(bt('rate').replace(' (₹)', '')) + '</th><th>' + esc(bt('amount')) + '</th></tr></thead><tbody>' +
    (rows || '<tr><td colspan="4" class="bd-p-empty">' + esc(bt('noLines')) + '</td></tr>') + '</tbody></table></div>' +
    '<div class="bd-p-totals">' + trow(bt('subtotal'), rs(c.sub)) +
    (c.disc ? trow(bt('discount'), '− ' + rs(c.disc)) : '') + (c.trans ? trow(bt('transport'), rs(c.trans)) : '') + (c.rate ? trow(bt('gst', {r:c.rate}), rs(c.gst)) : '') +
    trow(bt('total'), rs(c.total), 't') + trow(bt('received'), rs(c.paid)) + trow(bt('balance'), rs(c.bal), 'b') + '</div>' +
    '<div class="bd-p-foot">' + (del ? '<div>' + esc(bt('delivery')) + (b.due ? ': ' + esc(fmtDate(b.due)) : '') + (b.vehicle ? ' · ' + esc(bt('vehicleL')) + ' ' + esc(b.vehicle) : '') + '</div>' : '<div>' + esc(bt('pickup')) + '</div>') +
    (pm ? '<div>' + esc(bt('modeL')) + ': ' + esc(pm) + '</div>' : '') + (b.notes ? '<div>' + esc(b.notes) + '</div>' : '') +
    '<div class="thanks">' + esc(bt('thanks')) + '</div></div></article>';
}
