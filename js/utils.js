/* Small helpers used everywhere. */
export const $ = (s, r) => (r || document).querySelector(s);
export const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

/* Escape text before it goes into HTML. Use esc() on EVERY value that came from a user or the database. */
export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"'`]/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c]));
}

/* Only allow safe image addresses: site images, or https links. Blocks javascript: and data: tricks. */
export function safeUrl(u) {
  u = String(u || '').trim();
  if (/^images\/[\w.\-\/]+$/.test(u)) return u;
  return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : '';
}

export const money = n => '₹' + Number(n || 0).toLocaleString('en-IN');
export const digits = s => String(s || '').replace(/\D/g, '');
export const telLink = phone => 'tel:+' + digits(phone);
export const waLink = (phone, text) =>
  'https://wa.me/' + digits(phone) + (text ? '?text=' + encodeURIComponent(text) : '');

export function debounce(fn, ms = 200) {
  let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

let toastTimer;
export function toast(msg) {
  const el = $('#toast'); if (!el) return;
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* Friendly message from a Supabase / network error (never shows technical details to customers). */
export function niceError(e) {
  const m = String((e && e.message) || e || '');
  if (/Invalid login/i.test(m)) return 'Wrong email or password.';
  if (/Failed to fetch|network/i.test(m)) return 'No internet connection. Please try again.';
  if (/row-level security|permission|not allowed/i.test(m)) return 'You are not allowed to do this. Please log in again.';
  return 'Something went wrong. Please try again.';
}
