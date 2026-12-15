/* Billing desk – whatsapp */
import { calc, fmtDate, lineAmt, lineName, noStr, num, rs, shopInfo } from './state.js';
import { bt } from './text.js';

/* ---------- WhatsApp ---------- */
export function waURL(b){
  var c = calc(b), s = shopInfo();
  var L = ['*' + s.name + '*', bt('billWord') + ' ' + noStr(b.no) + ' · ' + fmtDate(b.date)];
  if (b.customer) L.push(bt('customerL') + ': ' + b.customer);
  L.push('');
  (b.items || []).forEach(function(l, i){ L.push((i + 1) + '. ' + lineName(l) + ': ' + num(l.qty) + ' ' + (l.unit || '') + ' × ' + rs(num(l.rate)) + ' = ' + rs(lineAmt(l))); });
  L.push('');
  if (c.disc) L.push(bt('discount') + ': -' + rs(c.disc));
  if (c.trans) L.push(bt('transport') + ': ' + rs(c.trans));
  if (c.rate) L.push(bt('gst', {r:c.rate}) + ': ' + rs(c.gst));
  L.push('*' + bt('total') + ': ' + rs(c.total) + '*');
  L.push(bt('received') + ': ' + rs(c.paid));
  if (c.bal > 0) L.push('*' + bt('balance') + ': ' + rs(c.bal) + '*');
  if (b.dtype === 'delivery' && b.site) L.push(bt('siteL') + ': ' + b.site);
  L.push(''); L.push(bt('thanks'));
  var ph = String(b.phone || '').replace(/\D/g, '');
  if (ph.length === 10) ph = '91' + ph; else if (ph.length === 11 && ph.charAt(0) === '0') ph = '91' + ph.slice(1);
  return 'https://wa.me/' + ph + '?text=' + encodeURIComponent(L.join('\n'));
}
