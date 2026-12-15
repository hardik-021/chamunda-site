/* Start-up file: connects all modules, handles page views (home / products / admin), menus and effects. */
import { sb } from './supabase.js';
import { $, $$, toast, waLink, telLink } from './utils.js';
import { t, setLang, getLang, applyStatic, catName, setLive } from './i18n.js';
import { EMOJI } from './categories.js';
import { store, loadShop, loadProducts } from './store.js';
import { filter, renderAll, renderChips, renderProducts, reveal, openContact, closeContact } from './catalogue.js';
import { initAuth, refreshOwner, renderAdmin } from './auth.js';
import { initProductAdmin } from './admin-products.js';

/* ---- shop details on the page (name, phone, buttons) ---- */
function applyShop() {
  const s = store.shop;
  $$('[data-shop-name]').forEach(el => { el.textContent = s.name; });
  setLive('addr_v', s.address);
  $('#phoneTxt').textContent = s.phoneDisplay;
  $('#ctaCall').href = telLink(s.phone);
  $('#ctaWa').href = waLink(s.phone, 'Hello ' + s.name + ', I need a rate for some construction material.');
}
function applyLang() { applyStatic(); renderAll(); }

/* ---- views: home / products page / owner area (kept in the #hash like the demo) ---- */
const currentView = () => document.body.classList.contains('admin-mode') ? 'admin'
  : document.body.classList.contains('page-products') ? 'products' : 'home';
const viewFromHash = () => location.hash === '#admin' ? 'admin' : location.hash === '#products' ? 'products' : 'home';
function setView(view, push) {
  document.body.classList.toggle('admin-mode', view === 'admin');
  document.body.classList.toggle('page-products', view === 'products');
  if (view === 'admin') renderAdmin();
  if (view === 'products') { renderChips(); renderProducts(); reveal($('#grid')); }
  window.scrollTo(0, 0);
  if (push) {
    try {
      const want = view === 'home' ? '' : '#' + view;
      if (location.hash !== want) history.pushState(null, '', view === 'home' ? location.pathname + location.search : want);
    } catch (_) {}
  }
}
window.addEventListener('popstate', () => setView(viewFromHash(), false));
window.addEventListener('hashchange', () => setView(viewFromHash(), false));

/* ---- clicks ---- */
function setLangMenu(open) {
  $('#langMenu').classList.toggle('open', open);
  $('#langBtn').setAttribute('aria-expanded', open ? 'true' : 'false');
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (a) {
    const h = a.getAttribute('href'); e.preventDefault();
    if (h === '#admin') { setView('admin', true); return; }
    if (h === '#products') { filter.cat = 'all'; filter.q = ''; $('#q').value = ''; setView('products', true); return; }
    const wasHome = currentView() === 'home';
    if (!wasHome) setView('home', true);
    const el = h.length > 1 ? document.getElementById(h.slice(1)) : null, beh = wasHome ? 'smooth' : 'auto';
    if (h === '#top' || !el) window.scrollTo({ top: 0, behavior: beh }); else el.scrollIntoView({ behavior: beh, block: 'start' });
    return;
  }
  const cb = e.target.closest('[data-contact]');
  if (cb) { openContact(cb.getAttribute('data-contact')); return; }
  const cat = e.target.closest('.cat');
  if (cat) { filter.cat = cat.getAttribute('data-cat'); filter.q = ''; $('#q').value = ''; setView('products', true); return; }
  const chip = e.target.closest('.chip');
  if (chip) { filter.cat = chip.getAttribute('data-cat'); renderChips(); renderProducts(); return; }
  if (e.target === $('#modal')) closeContact();
  if (!e.target.closest('.langwrap')) setLangMenu(false);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeContact(); setLangMenu(false); } });
$('#mClose').addEventListener('click', closeContact);
$('#mCopy').addEventListener('click', () => {
  let ok = false;
  try { if (navigator.clipboard) { navigator.clipboard.writeText(store.shop.phoneDisplay); ok = true; } } catch (_) {}
  toast(ok ? t('copied') : store.shop.phoneDisplay);
});
$('#q').addEventListener('input', e => { filter.q = e.target.value; renderProducts(); });
$('#langBtn').addEventListener('click', e => { e.stopPropagation(); setLangMenu(!$('#langMenu').classList.contains('open')); });
$('#langMenu').addEventListener('click', e => {
  const b = e.target.closest('button[data-lang]'); if (!b) return;
  setLang(b.getAttribute('data-lang')); setLangMenu(false); applyLang();
});

/* a photo that fails to load falls back to an emoji tile */
document.addEventListener('error', e => {
  const im = e.target;
  if (!im || im.tagName !== 'IMG' || !im.hasAttribute('data-cat')) return;
  const box = im.closest('.pic');
  if (box) { im.replaceWith(Object.assign(document.createElement('div'), { className: 'ph', innerHTML: '<span>' + (EMOJI[im.getAttribute('data-cat')] || '🧱') + '</span>' })); }
  else im.style.visibility = 'hidden';
}, true);

/* ---- looks: card tilt + hero glow (mouse only), sticky nav ---- */
if (window.matchMedia && window.matchMedia('(hover:hover)').matches) {
  const grid = $('#grid');
  grid.addEventListener('mousemove', e => {
    const c = e.target.closest('.card'); if (!c) return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    c.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg'); c.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
  });
  grid.addEventListener('mouseout', e => {
    const c = e.target.closest('.card');
    if (c && !c.contains(e.relatedTarget)) { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); }
  });
  $('#hero').addEventListener('mousemove', function (e) {
    const r = this.getBoundingClientRect();
    this.style.setProperty('--mx', (e.clientX - r.left) + 'px'); this.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
  $('#glow').style.left = 'var(--mx,70%)';
}
window.addEventListener('scroll', () => $('#nav').classList.toggle('scrolled', window.scrollY > 20), { passive: true });
document.addEventListener('touchstart', () => {}, { passive: true });   // button press animation on iPhone

/* ---- start ---- */
async function boot() {
  $('#yr').textContent = new Date().getFullYear();
  initProductAdmin(); initAuth();
  applyShop(); applyLang(); reveal(document); setView(viewFromHash(), false);   // page shows at once
  try { await Promise.all([loadShop(), loadProducts()]); }
  catch (_) { toast('Could not load products. Please check your internet.'); }
  applyShop(); applyLang();
  await refreshOwner();                                                            // keeps the owner logged in after refresh
  if (currentView() === 'admin') renderAdmin();
}
boot();
