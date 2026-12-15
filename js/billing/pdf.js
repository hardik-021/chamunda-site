/* Billing desk – pdf */
import { backup } from './backup.js';
import { payModes } from './bill-view.js';
import { renderDialog } from './bills.js';
import { downloadSavedPdf, uploadBillPdf } from './data.js';
import { S, calc, fmtDate, lineAmt, lineName, noStr, num, rs, shopInfo } from './state.js';
import { bt } from './text.js';
import { btoast, dlFile } from './ui.js';

/* ---------- save as PDF / image / CSV / backup ---------- */
export function wrapText(ctx, text, maxW){
  var words = String(text).split(/\s+/), lines = [], cur = '';
  words.forEach(function(w){
    var test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width <= maxW || !cur) cur = test; else { lines.push(cur); cur = w; }
  });
  if (cur) lines.push(cur);
  return lines.length ? lines : [''];
}
export function paintBill(ctx, W, b, draw){
  var M = 90, c = calc(b), s = shopInfo(), y = M, ink = '#1a1c2c', soft = '#5C677D', rule = '#cfd5de', del = b.dtype === 'delivery';
  var UI = '"Inter","Noto Sans Gujarati",system-ui,sans-serif', DISP = '"Barlow Condensed","Noto Sans Gujarati","Arial Narrow",sans-serif';
  function T(text, x, yy, size, weight, color, align, fam){
    ctx.font = weight + ' ' + size + 'px ' + (fam || UI); ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
    if (draw) ctx.fillText(text, x, yy);
  }
  function line(yy, color, w){ if (draw){ ctx.strokeStyle = color; ctx.lineWidth = w || 2; ctx.beginPath(); ctx.moveTo(M, yy); ctx.lineTo(W - M, yy); ctx.stroke(); } }
  var R = W - M;
  ctx.font = '800 66px ' + DISP;
  var sh = wrapText(ctx, s.name, 640);
  sh.forEach(function(ln, i){ T(ln, M, y + 54 + i * 70, 66, 800, ink, 'left', DISP); });
  var shEnd = y + 54 + (sh.length - 1) * 70;
  T(bt('billWord'), R, y + 52, 50, 800, ink, 'right', DISP);
  T(bt('billNo') + ' ' + noStr(b.no), R, y + 96, 30, 500, soft, 'right');
  T(fmtDate(b.date), R, y + 134, 30, 500, soft, 'right');
  y = shEnd + 14;
  var sub = [s.address, s.phone].filter(Boolean).join('  ·  ');
  if (sub){ ctx.font = '400 28px ' + UI; wrapText(ctx, sub, 640).forEach(function(ln){ y += 38; T(ln, M, y, 28, 400, soft); }); }
  if (s.gstin){ y += 38; T(bt('gstinL') + ': ' + s.gstin, M, y, 28, 400, soft); }
  y = Math.max(y, M + 150) + 22; line(y, ink, 4); y += 48;
  T(bt('customerL'), M, y, 26, 500, soft); T(b.customer || bt('walkin'), M, y + 46, 40, 700, ink);
  if (b.phone) T(b.phone, R, y + 46, 32, 500, ink, 'right');
  y += 46;
  if (del && b.site){ ctx.font = '400 27px ' + UI; wrapText(ctx, bt('siteL') + ': ' + b.site, W - 2 * M).forEach(function(ln){ y += 38; T(ln, M, y, 27, 400, soft); }); }
  y += 38; line(y, rule, 2); y += 54;
  var cQty = M + 690, cRate = M + 880;
  T(bt('itemCol'), M, y, 26, 600, soft); T(bt('qty'), cQty, y, 26, 600, soft, 'right'); T(bt('rate').replace(' (₹)', ''), cRate, y, 26, 600, soft, 'right'); T(bt('amount'), R, y, 26, 600, soft, 'right');
  y += 16; line(y, rule, 2);
  (b.items || []).forEach(function(l){
    y += 50;
    ctx.font = '600 32px ' + UI;
    var nm = wrapText(ctx, lineName(l), 560);
    nm.forEach(function(ln, i){ T(ln, M, y + i * 42, 32, 600, ink); });
    T(num(l.qty) + ' ' + (l.unit || ''), cQty, y, 30, 400, ink, 'right');
    T(rs(num(l.rate)), cRate, y, 30, 400, ink, 'right');
    T(rs(lineAmt(l)), R, y, 32, 600, ink, 'right');
    var yy = y + (nm.length - 1) * 42;
    if (l.desc){ ctx.font = '400 26px ' + UI; wrapText(ctx, l.desc, 560).forEach(function(ln){ yy += 36; T(ln, M, yy, 26, 400, soft); }); }
    y = yy + 18; line(y, rule, 1);
  });
  y += 56;
  function tot(label, val, size, weight, color){ T(label, M + 520, y, size, weight, color); T(val, R, y, size, weight, color, 'right'); y += size + 20; }
  tot(bt('subtotal'), rs(c.sub), 30, 400, soft);
  if (c.disc) tot(bt('discount'), '− ' + rs(c.disc), 30, 400, soft);
  if (c.trans) tot(bt('transport'), rs(c.trans), 30, 400, soft);
  if (c.rate) tot(bt('gst', {r:c.rate}), rs(c.gst), 30, 400, soft);
  if (draw){ ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(M + 520, y - 26); ctx.lineTo(R, y - 26); ctx.stroke(); }
  y += 6; tot(bt('total'), rs(c.total), 40, 700, ink);
  tot(bt('received'), rs(c.paid), 30, 400, soft);
  tot(bt('balance'), rs(c.bal), 34, 700, ink);
  y += 24; line(y, rule, 2); y += 50;
  var foot = del ? bt('delivery') + (b.due ? ': ' + fmtDate(b.due) : '') + (b.vehicle ? '  ·  ' + bt('vehicleL') + ' ' + b.vehicle : '') : bt('pickup');
  T(foot, M, y, 28, 400, soft); y += 42;
  var pm = payModes(b);
  if (pm){ T(bt('modeL') + ': ' + pm, M, y, 28, 400, soft); y += 42; }
  if (b.notes){ ctx.font = '400 28px ' + UI; wrapText(ctx, b.notes, W - 2 * M).forEach(function(ln){ T(ln, M, y, 28, 400, soft); y += 40; }); }
  y += 24; T(bt('thanks'), M, y, 32, 600, ink);
  return y + M;
}
export function renderBillCanvas(b){
  var fonts = Promise.resolve();
  if (document.fonts && document.fonts.load){
    var sample = 'ગુજરાતી Abc 123 ₹';
    fonts = Promise.all([
      document.fonts.load('400 30px "Inter"', sample), document.fonts.load('600 30px "Inter"', sample), document.fonts.load('700 30px "Inter"', sample),
      document.fonts.load('500 30px "Noto Sans Gujarati"', sample), document.fonts.load('700 30px "Noto Sans Gujarati"', sample),
      document.fonts.load('800 40px "Barlow Condensed"', 'Abc 123')
    ]).catch(function(){});
  }
  return fonts.then(function(){
    var W = 1240, probe = document.createElement('canvas').getContext('2d');
    var H = Math.max(1754, Math.ceil(paintBill(probe, W, b, false)));
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    paintBill(ctx, W, b, true);
    return cv;
  });
}
export function blobOf(cv, type, q){ return new Promise(function(res, rej){ cv.toBlob(function(bl){ bl ? res(bl) : rej(new Error('blob')); }, type, q); }); }
export function pdfFromJpeg(jpeg, w, h){
  var enc = new TextEncoder(), parts = [], offs = [], len = 0;
  var push = function(d){ var b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); len += b.length; };
  var PW = 419.53, PH = Math.round(PW * h / w * 100) / 100;
  push('%PDF-1.4\n');
  var obj = function(n, body, stream){ offs[n] = len; push(n + ' 0 obj\n' + body); if (stream){ push('\nstream\n'); push(stream); push('\nendstream'); } push('\nendobj\n'); };
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
  obj(4, '<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>', jpeg);
  var cs = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
  obj(5, '<< /Length ' + cs.length + ' >>', cs);
  var xr = len, x = 'xref\n0 6\n0000000000 65535 f \n';
  for (var i = 1; i <= 5; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
  push(x + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF');
  return new Blob(parts, {type:'application/pdf'});
}
export function saveBillFile(b, kind){
  var base = 'chamunda-bill-' + String(b.no).padStart(4, '0');
  return renderBillCanvas(b).then(function(cv){
    if (kind === 'img') return blobOf(cv, 'image/png').then(function(bl){ dlFile(base + '.png', bl); });
    return blobOf(cv, 'image/jpeg', 0.92).then(function(bl){ return bl.arrayBuffer(); }).then(function(buf){
      var pdf = new Blob([pdfFromJpeg(new Uint8Array(buf), cv.width, cv.height)], {type:'application/pdf'});
        dlFile(base + '.pdf', pdf);
        if (!b.pdfPath) uploadBillPdf(b, pdf).catch(function(){});
    });
  }).catch(function(){ btoast(bt('dlFail')); });
}

export function makePdfBlob(b){
  return renderBillCanvas(b).then(function(cv){
    return blobOf(cv, 'image/jpeg', 0.92).then(function(bl){ return bl.arrayBuffer(); }).then(function(buf){
      return new Blob([pdfFromJpeg(new Uint8Array(buf), cv.width, cv.height)], {type:'application/pdf'});
    });
  });
}
/* after a bill is saved: make its PDF and keep it in the private Supabase bucket */
export function savePdfToCloud(b){
  return makePdfBlob(b).then(function(pdf){ return uploadBillPdf(b, pdf); }).then(function(){ if (S.dlg && S.dlg.open && S.dlgState.id === b.id && S.dlgState.mode === 'view') renderDialog(); })
    .catch(function(e){ console.error(e); btoast(bt('pdfCloudFail')); });
}
/* open an old bill's saved PDF from any phone or computer */
export function openSavedPdf(b){
  return downloadSavedPdf(b.pdfPath).then(function(blob){ dlFile('chamunda-bill-' + String(b.no).padStart(4, '0') + '.pdf', blob); })
    .catch(function(){ btoast(bt('dlFail')); });
}
