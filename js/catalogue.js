/* Public website: category cards, filter chips, product grid, contact pop-up. */
import { $, $$, esc, safeUrl, money, waLink, telLink } from './utils.js';
import { t, catName, getLang } from './i18n.js';
import { CATS, EMOJI } from './categories.js';
import { store } from './store.js';

export const filter = { cat: 'all', q: '' };

/* Fade-in when scrolled into view */
const io = ('IntersectionObserver' in window)
  ? new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: .12 })
  : null;
export function reveal(root) {
  $$('.reveal:not(.in)', root).forEach(el => (io ? io.observe(el) : el.classList.add('in')));
}

export function thumbHTML(p, whiteBg) {
  const u = safeUrl(p.image);
  if (u) return '<img src="' + esc(u) + '" alt="" loading="lazy" referrerpolicy="no-referrer" data-cat="' + esc(p.category) + '"'
    + (p.fit ? ' style="object-fit:contain' + (whiteBg ? ';background:#fff' : '') + '"' : '') + '>';
  return '<span>' + (EMOJI[p.category] || '🧱') + '</span>';
}
function picHTML(p) {
  const u = safeUrl(p.image);
  if (u) return '<img src="' + esc(u) + '" alt="' + esc(p.name) + '" loading="lazy" referrerpolicy="no-referrer" data-cat="'
    + esc(p.category) + '" style="object-fit:' + (p.fit ? 'contain' : 'cover') + ';object-position:' + esc(p.pos || '50% 50%') + '">';
  return '<div class="ph"><span>' + (EMOJI[p.category] || '🧱') + '</span></div>';
}
function priceHTML(p) {
  if (p.callForPrice || !p.price) return '<span class="price call">' + esc(t('call_price')) + '</span>';
  return '<span class="price">' + money(p.price) + ' <small>/ ' + esc(p.unit || 'unit') + '</small></span>';
}

function renderCats() {
  const lang = getLang();
  $('#cats').innerHTML = CATS.filter(c => c.img).map((c, i) => {
    const n = store.products.filter(p => p.category === c.id).length;
    return '<div class="reveal" style="transition-delay:' + (i * 70) + 'ms"><button class="cat' + (c.fit ? ' fit' : '')
      + '" type="button" data-cat="' + c.id + '"><img src="' + esc(c.img) + '" alt="" loading="lazy" data-cat="' + c.id + '"'
      + (c.fit ? ' style="object-fit:contain"' : '') + '><span class="arrow">→</span><span class="info"><span class="ct">'
      + esc(c[lang] || c.en) + '</span><small>' + n + ' ' + esc(t('items')) + '</small></span></button></div>';
  }).join('');
  reveal($('#cats'));
}
export function renderChips() {
  const lang = getLang();
  $('#chips').innerHTML = '<button class="chip' + (filter.cat === 'all' ? ' on' : '') + '" type="button" data-cat="all">'
    + esc(t('all')) + '</button>' + CATS.map(c => '<button class="chip' + (filter.cat === c.id ? ' on' : '')
    + '" type="button" data-cat="' + c.id + '">' + esc(c[lang] || c.en) + '</button>').join('');
}
export function renderProducts() {
  const q = filter.q.trim().toLowerCase();
  const list = store.products.filter(p => {
    if (filter.cat !== 'all' && p.category !== filter.cat) return false;
    if (!q) return true;
    return (p.name + ' ' + (p.desc || '') + ' ' + catName(p.category, 'en') + ' ' + catName(p.category, 'hi') + ' '
      + catName(p.category, 'gu')).toLowerCase().includes(q);
  });
  const grid = $('#grid');
  if (!list.length) { grid.innerHTML = '<p class="empty" style="grid-column:1/-1">' + esc(t('no_results')) + '</p>'; return; }
  grid.innerHTML = list.map((p, i) =>
    '<div class="cw reveal" style="transition-delay:' + ((i % 6) * 60) + 'ms"><article class="card"><div class="pic'
    + ((p.fit && p.image) ? ' fit' : '') + '">' + picHTML(p) + '<span class="badge">' + esc(catName(p.category))
    + '</span><span class="stock ' + (p.stock ? 'ok' : 'no') + '">' + esc(p.stock ? t('in_stock') : t('out_stock'))
    + '</span></div><div class="body"><h3>' + esc(p.name) + '</h3><p class="d">' + esc(p.desc || '') + '</p><div class="foot">'
    + priceHTML(p) + '<button class="btn btn-primary btn-sm" type="button" data-contact="' + esc(p.id) + '">'
    + esc(t('contact')) + '</button></div></div></article></div>').join('');
  reveal(grid);
}
export function renderAll() { renderCats(); renderChips(); renderProducts(); }

/* ---- contact pop-up (WhatsApp / call) ---- */
export function openContact(id) {
  const p = id ? store.products.find(x => String(x.id) === String(id)) : null;
  const shop = store.shop;
  let msg, prod = '';
  if (p) {
    const free = p.callForPrice || !p.price;
    msg = 'Hello ' + shop.name + ', I am interested in "' + p.name + '"' + (free ? '' : ' (' + money(p.price) + ' / ' + p.unit + ')')
      + '. Please share availability and delivery details.';
    prod = '<div class="mp"><div class="th">' + thumbHTML(p, true) + '</div><div><b>' + esc(p.name) + '</b><small>'
      + (free ? esc(t('call_price')) : money(p.price) + ' / ' + esc(p.unit)) + '</small></div></div>';
  } else {
    msg = 'Hello ' + shop.name + ', I need a rate for some construction material.';
  }
  $('#mTitle').textContent = t('modal_title');
  $('#mProd').innerHTML = prod;
  $('#mWa').href = waLink(shop.phone, msg);
  $('#mCall').href = telLink(shop.phone);
  $('#modal').classList.add('open');
}
export function closeContact() { $('#modal').classList.remove('open'); }
