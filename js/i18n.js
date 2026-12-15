/* Language handling. The site opens in Gujarati; the visitor can switch with the language button. */
import { T, MQ } from './i18n-data.js';
import { CATS } from './categories.js';
import { $, $$ } from './utils.js';

const LANGS = ['en', 'hi', 'gu'];
let lang = 'gu';
const live = {};                       // texts that come from the database (shop address)
export function setLive(k, v) { if (v) live[k] = v; else delete live[k]; }

export const getLang = () => lang;
export function setLang(l) { if (LANGS.includes(l)) lang = l; }

export function t(k) { if (live[k]) return live[k]; return (T[lang] && T[lang][k]) || T.en[k] || k; }

export function catName(id, l) {
  const c = CATS.find(x => x.id === id);
  return c ? (c[l || lang] || c.en) : id;
}

/* Re-writes every fixed text on the page (data-i18n, placeholders, marquee, language button). */
export function applyStatic() {
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
  $$('[data-i18n-ph]').forEach(el => { el.placeholder = t(el.getAttribute('data-i18n-ph')); });
  $('#langCur').textContent = { en: 'EN', hi: 'हिं', gu: 'ગુ' }[lang];
  const mq = (MQ[lang] || MQ.en).map(x => '<span>' + x + '</span><span class="dot">✦</span>').join('');
  $$('.mq-group').forEach(g => { g.innerHTML = mq; });
  $$('#langMenu button').forEach(b => b.classList.toggle('on', b.getAttribute('data-lang') === lang));
}
