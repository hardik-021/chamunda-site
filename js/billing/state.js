/* Billing desk – state */
import { store } from '../store.js';
import { $ } from '../utils.js';
import { bt } from './text.js';

export const LKEY = 'ct_bill_lang';
export const TKEY = 'ct_bd_tab';
export const STATUSES = ['booked', 'dispatched', 'delivered'];
export const MODES = ['cash', 'upi', 'bank', 'cheque'];
/* ---------- helpers ---------- */
export const pad2 = function(n){ return (n < 10 ? '0' : '') + n; };
export const ymd = function(d){ return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
export const today = function(){ return ymd(new Date()); };
export const parseYmd = function(s){ var a = s.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); };
export const fmtDate = function(s, o){
  if (!s) return '';
  try { return new Intl.DateTimeFormat(S.lang === 'gu' ? 'gu-IN' : 'en-IN', o || {day:'numeric', month:'short', year:'numeric'}).format(parseYmd(s)); } catch(e){ return s; }
};
export const r2 = function(n){ return Math.round(n * 100) / 100; };
export const nf = new Intl.NumberFormat('en-IN', {maximumFractionDigits:2});
export const rs = function(n){ return '₹' + nf.format(n || 0); };
export const num = function(v){ var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
export const noStr = function(n){ return 'CT-' + String(n).padStart(4, '0'); };
export const lineAmt = function(l){ return r2(Math.max(0, num(l.qty)) * Math.max(0, num(l.rate))); };
export const lineName = function(l){ return (l.name || '').trim() || bt('other'); };
export const validBill = function(b){ return !!(b && typeof b.id === 'string' && Array.isArray(b.items) && typeof b.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.date)); };
export function calc(b){
  var sub = r2((b.items || []).reduce(function(a, l){ return a + lineAmt(l); }, 0));
  var disc = Math.min(Math.max(num(b.discount), 0), sub);
  var trans = Math.max(num(b.transport), 0);
  var taxable = r2(sub - disc + trans);
  var rate = Math.min(Math.max(num(b.gst), 0), 100);
  var gst = r2(taxable * rate / 100);
  var total = r2(taxable + gst);
  var paid = r2((b.payments || []).reduce(function(a, p){ return a + num(p.amt); }, 0));
  paid = Math.min(paid, total);
  return {sub:sub, disc:disc, trans:trans, rate:rate, gst:gst, total:total, paid:paid, bal:r2(total - paid)};
}

/* ---------- state + storage ---------- */
export const S = {
  tab:'products', bills:[], shop:{}, loaded:false, lang:'gu', pickCat:'all', pickQ:'', dlg:null, dlgState:{id:null, mode:'view', armed:false}, draft:null,
  mode:'daily', month:today().slice(0, 7), year:+today().slice(0, 4), view:'chart', q:'', fStatus:'all', fPay:'all'
};
try { S.lang = localStorage.getItem(LKEY) === 'en' ? 'en' : 'gu'; } catch(e){}
if (!Array.isArray(S.bills)) S.bills = [];
S.bills = S.bills.filter(validBill);
try { var savedTab = sessionStorage.getItem(TKEY); if (savedTab) S.tab = savedTab; } catch(e){}
export function shopInfo(){
  var s = S.shop || {};
  return {name:s.name || 'Chamunda Traders', address:s.address || '', phone:s.phone || store.shop.phoneDisplay, gstin:s.gstin || ''};
}
export function getBill(id){ for (var i = 0; i < S.bills.length; i++) if (S.bills[i].id === id) return S.bills[i]; return null; }
export const nextNo = function(){ return S.bills.reduce(function(m, b){ return Math.max(m, +b.no || 0); }, 0) + 1; };

export function newDraft(mode){
  return {customer:'', phone:'', date:today(), dtype:'pickup', site:'', vehicle:'', due:'', items:[],
    discount:'', transport:'', gst:'', paid:'', mode:mode || 'cash', status:'booked', notes:''};
}
S.draft = newDraft();
