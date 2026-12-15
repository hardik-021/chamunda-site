/* Billing desk – sales */
import { catName } from '../i18n.js';
import { $, $$, esc } from '../utils.js';
import { MODES, S, calc, fmtDate, lineAmt, nf, num, pad2, r2, rs, today } from './state.js';
import { bt } from './text.js';

/* ---------- sales ---------- */
export const monthLabel = function(m){ return fmtDate(m + '-01', {month:'long', year:'numeric'}); };
export function periodData(){
  var daily = S.mode === 'daily', prefix = daily ? S.month : String(S.year);
  var n = daily ? new Date(+S.month.slice(0, 4), +S.month.slice(5, 7), 0).getDate() : 12, pts = [];
  for (var i = 0; i < n; i++){
    var key = daily ? S.month + '-' + pad2(i + 1) : S.year + '-' + pad2(i + 1);
    pts.push({key:key, label:daily ? String(i + 1) : fmtDate(key + '-01', {month:'short'}), sales:0, received:0, bills:0});
  }
  var idxOf = function(d){ return daily ? +d.slice(8, 10) - 1 : +d.slice(5, 7) - 1; };
  var bills = S.bills.filter(function(b){ return b.date.indexOf(prefix) === 0; });
  bills.forEach(function(b){ var p = pts[idxOf(b.date)]; if (p){ p.sales += calc(b).total; p.bills++; } });
  var pays = [];
  S.bills.forEach(function(b){ (b.payments || []).forEach(function(p){
    if (typeof p.date === 'string' && p.date.indexOf(prefix) === 0){ pays.push(p); var pt = pts[idxOf(p.date)]; if (pt) pt.received += num(p.amt); }
  }); });
  pts.forEach(function(p){ p.sales = r2(p.sales); p.received = r2(p.received); });
  return {daily:daily, prefix:prefix, pts:pts, bills:bills, pays:pays};
}
export function niceScale(max){
  if (max <= 0) return {max:1000, step:250};
  var rough = max / 4, pow = Math.pow(10, Math.floor(Math.log10(rough))), f = rough / pow;
  var m = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10, step = m * pow;
  return {max:Math.ceil(max / step - 1e-9) * step, step:step};
}
export function trimNum(x){ return String(Math.round(x * 10) / 10).replace(/\.0$/, ''); }
export function axisLabel(v, top){
  if (top < 10000) return nf.format(v);
  if (v >= 100000) return trimNum(v / 100000) + 'L';
  if (v >= 1000) return trimNum(v / 1000) + 'K';
  return String(v);
}
export function renderChart(pd){
  var box = $('#bd-chart'); if (!box.clientWidth) return;
  var W = Math.max(300, Math.floor(box.clientWidth)), H = 260, m = {l:48, r:8, t:26, b:28};
  var pw = W - m.l - m.r, ph = H - m.t - m.b, n = pd.pts.length;
  var maxV = Math.max.apply(null, pd.pts.map(function(p){ return p.sales; }).concat([0]));
  var sc = niceScale(maxV), y = function(v){ return m.t + ph - (v / sc.max) * ph; };
  var band = pw / n, bw = Math.max(3, Math.min(24, band - 2)), now = today(), g = '';
  for (var i = 0; i <= Math.round(sc.max / sc.step); i++){
    var v = i * sc.step, yy = Math.round(y(v)) + 0.5;
    g += '<line class="bd-gl" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + yy + '" y2="' + yy + '"/><text class="bd-tick" x="' + (m.l - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + esc(axisLabel(v, sc.max)) + '</text>';
  }
  var step = Math.max(1, Math.ceil((pd.daily ? 24 : 40) / band)), bars = '', xl = '', hits = '', maxI = -1;
  pd.pts.forEach(function(p, i){ if (p.sales > 0 && (maxI < 0 || p.sales > pd.pts[maxI].sales)) maxI = i; });
  pd.pts.forEach(function(p, i){
    var cx = m.l + band * (i + 0.5), x0 = cx - bw / 2, top = y(p.sales), base = m.t + ph, h = base - top;
    if (p.sales > 0 && h >= 1){
      var r = Math.min(4, bw / 2, h);
      bars += '<path class="bd-bar" data-i="' + i + '" d="M' + x0 + ',' + base + 'V' + (top + r) + 'Q' + x0 + ',' + top + ' ' + (x0 + r) + ',' + top + 'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ',' + top + ' ' + (x0 + bw) + ',' + (top + r) + 'V' + base + 'Z"/>';
    }
    if (i % step === 0) xl += '<text class="bd-tick' + (p.key === now ? ' now' : '') + '" x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(p.label) + '</text>';
    hits += '<rect class="bd-hit" data-i="' + i + '" x="' + (m.l + band * i) + '" y="' + m.t + '" width="' + band + '" height="' + ph + '"/>';
  });
  var vl = '';
  if (maxI >= 0){
    var txt = rs(pd.pts[maxI].sales), tw = txt.length * 6.6, cx2 = m.l + band * (maxI + 0.5);
    var lx = Math.min(Math.max(cx2 - tw / 2, m.l), W - m.r - tw);
    vl = '<text class="bd-vlabel" x="' + lx + '" y="' + (y(pd.pts[maxI].sales) - 7) + '">' + esc(txt) + '</text>';
  }
  var total = r2(pd.pts.reduce(function(a, p){ return a + p.sales; }, 0));
  box.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(bt('chartAria', {t:(pd.daily ? monthLabel(S.month) : S.year) + ' ' + rs(total)})) + '">' + g + bars + vl + xl + hits + '</svg><div class="bd-tip" hidden></div>';
  var svg = $('svg', box), tip = $('.bd-tip', box);
  svg.addEventListener('pointermove', function(e){
    var h = e.target.closest('.bd-hit'); if (!h) return;
    var i = +h.dataset.i, p = pd.pts[i];
    $$('.bd-bar', svg).forEach(function(b){ b.classList.toggle('hot', +b.dataset.i === i); });
    tip.innerHTML = '<strong></strong><span class="d"></span><span class="c"></span>';
    $('strong', tip).textContent = rs(p.sales);
    $('.d', tip).textContent = pd.daily ? fmtDate(p.key, {weekday:'short', day:'numeric', month:'short'}) : fmtDate(p.key + '-01', {month:'long'});
    $('.c', tip).textContent = p.bills + ' ' + bt('billsWord');
    tip.hidden = false;
    var tx = Math.min(Math.max(m.l + band * (i + 0.5) - tip.offsetWidth / 2, 0), W - tip.offsetWidth);
    tip.style.left = tx + 'px'; tip.style.top = Math.max(0, y(p.sales) - tip.offsetHeight - 10) + 'px';
  });
  svg.addEventListener('pointerleave', function(){ tip.hidden = true; $$('.bd-bar.hot', svg).forEach(function(b){ b.classList.remove('hot'); }); });
}
export function renderTable(pd){
  var rows = pd.pts.filter(function(p){ return p.sales > 0 || p.received > 0; });
  if (pd.daily) rows = rows.slice().reverse();
  var ts = 0, tr = 0, tb = 0;
  pd.pts.forEach(function(p){ ts += p.sales; tr += p.received; tb += p.bills; });
  var lab = function(p){ return pd.daily ? fmtDate(p.key, {weekday:'short', day:'numeric', month:'short'}) : fmtDate(p.key + '-01', {month:'long'}); };
  $('#bd-table').innerHTML = rows.length
    ? '<table class="bd-dtable"><thead><tr><th>' + esc(pd.daily ? bt('colDay') : bt('colMonth')) + '</th><th>' + esc(bt('colBills')) + '</th><th>' + esc(bt('colSales')) + '</th><th>' + esc(bt('colReceived')) + '</th></tr></thead><tbody>' +
      rows.map(function(p){ return '<tr><td>' + esc(lab(p)) + '</td><td>' + p.bills + '</td><td>' + esc(rs(p.sales)) + '</td><td>' + esc(rs(p.received)) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td>' + esc(bt('totalRow')) + '</td><td>' + tb + '</td><td>' + esc(rs(r2(ts))) + '</td><td>' + esc(rs(r2(tr))) + '</td></tr></tfoot></table>'
    : '<p class="bd-muted" style="padding:16px 0">' + esc(bt('noSales')) + '</p>';
}
export function renderSales(){
  if (S.tab !== 'sales') return;
  var now = today(), mNow = now.slice(0, 7), tSales = 0, mSales = 0, mRec = 0, pending = 0;
  S.bills.forEach(function(b){
    var c = calc(b); pending += c.bal;
    if (b.date === now) tSales += c.total;
    if (b.date.indexOf(mNow) === 0) mSales += c.total;
    (b.payments || []).forEach(function(p){ if (typeof p.date === 'string' && p.date.indexOf(mNow) === 0) mRec += num(p.amt); });
  });
  $('#bd-kpis').innerHTML = [['kToday', tSales, ''], ['kMonth', mSales, ''], ['kReceived', mRec, ''], ['kPending', pending, ' warn']].map(function(k){
    return '<div class="bd-kpi' + k[2] + '"><span>' + esc(bt(k[0])) + '</span><strong>' + esc(rs(r2(k[1]))) + '</strong></div>';
  }).join('');
  $$('#bd-modeSeg button').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.mode === S.mode)); });
  $$('#bd-viewSeg button').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.v === S.view)); });
  $('#bd-period').textContent = S.mode === 'daily' ? monthLabel(S.month) : String(S.year);
  var atNow = S.mode === 'daily' ? S.month >= mNow : S.year >= +mNow.slice(0, 4);
  $('#bd-next').disabled = atNow;
  var pd = periodData(), totS = 0, totB = 0, totR = 0;
  pd.pts.forEach(function(p){ totS += p.sales; totB += p.bills; totR += p.received; });
  $('#bd-stat3').innerHTML = '<div><span>' + esc(bt('sSales')) + '</span><strong>' + esc(rs(r2(totS))) + '</strong></div><div><span>' + esc(bt('sBills')) + '</span><strong>' + totB + '</strong></div><div><span>' + esc(bt('sReceived')) + '</span><strong>' + esc(rs(r2(totR))) + '</strong></div>' +
    '';
  var chartOn = S.view === 'chart';
  $('#bd-chart').hidden = !chartOn; $('#bd-table').hidden = chartOn;
  renderTable(pd);
  if (chartOn) renderChart(pd);

  // by category in the same period; discount, transport and GST are shared out in proportion so the parts add up to sales
  var map = {};
  pd.bills.forEach(function(b){
    var c = calc(b), k = c.sub > 0 ? c.total / c.sub : 0;
    (b.items || []).forEach(function(l){ var key = l.cat || 'other'; map[key] = (map[key] || 0) + lineAmt(l) * k; });
  });
  var keys = Object.keys(map).sort(function(a, b){ return map[b] - map[a]; }), top = keys.length ? map[keys[0]] : 0;
  $('#bd-bycat').innerHTML = keys.length ? keys.map(function(k){
    return '<div class="bd-pbar"><div class="bd-nm"><b>' + esc(catName(k, S.lang)) + '</b><span>' + esc(rs(Math.round(map[k]))) + '</span></div><div class="bd-track"><div class="bd-fill" style="width:' + Math.max(2, top ? map[k] / top * 100 : 0) + '%"></div></div></div>';
  }).join('') : '<p class="bd-muted">' + esc(bt('noSales')) + '</p>';

  var byMode = {}; pd.pays.forEach(function(p){ byMode[p.mode] = (byMode[p.mode] || 0) + num(p.amt); });
  var mk = MODES.filter(function(m){ return byMode[m]; });
  $('#bd-bymode').innerHTML = mk.length ? '<table class="bd-dtable"><tbody>' + mk.map(function(m){ return '<tr><td>' + esc(bt(m)) + '</td><td>' + esc(rs(r2(byMode[m]))) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="bd-muted">' + esc(bt('noSales')) + '</p>';

  // pending money per customer, across all time
  var dm = {};
  S.bills.forEach(function(b){
    var c = calc(b); if (c.bal <= 0) return;
    var key = (String(b.phone || '').replace(/\D/g, '') || (b.customer || '').trim().toLowerCase() || '_walkin');
    var e = dm[key] || (dm[key] = {name:b.customer || bt('walkin'), phone:b.phone || '', bal:0, n:0});
    e.bal += c.bal; e.n++;
  });
  var dl = Object.keys(dm).map(function(k){ return dm[k]; }).sort(function(a, b){ return b.bal - a.bal; }).slice(0, 8);
  $('#bd-dues').innerHTML = dl.length ? '<table class="bd-dtable"><tbody>' + dl.map(function(e){
    return '<tr><td>' + esc(e.name) + (e.phone ? '<br><small class="bd-muted">' + esc(e.phone) + '</small>' : '') + '</td><td>' + esc(rs(r2(e.bal))) + '</td></tr>';
  }).join('') + '</tbody></table>' : '<p class="bd-muted">' + esc(bt('noDues')) + '</p>';
}
export function shift(d){
  if (S.mode === 'daily'){ var y = +S.month.slice(0, 4), m = +S.month.slice(5, 7) + d; if (m < 1){ m = 12; y--; } if (m > 12){ m = 1; y++; } S.month = y + '-' + pad2(m); }
  else S.year += d;
  renderSales();
}
