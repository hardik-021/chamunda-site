/* Owner login with Supabase Auth (email + password). Only the account saved as owner can open the panel. */
import { sb } from './supabase.js';
import { $, toast, niceError } from './utils.js';
import { store } from './store.js';
import { renderList, resetForm, isEditing } from './admin-products.js';

/* The database only returns shop_settings to the real owner, so this proves ownership. */
export async function refreshOwner() {
  store.isOwner = false;
  if (!sb) return;
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return;
  const { data, error } = await sb.from('shop_settings').select('id').maybeSingle();
  store.isOwner = !error && !!data;
}

export function renderAdmin() {
  const on = store.isOwner;
  $('#loginBox').style.display = on ? 'none' : 'block';
  $('#panelBox').style.display = on ? 'block' : 'none';
  $('#logoutBtn').style.display = on ? 'inline-flex' : 'none';
  if (on) {
    renderList();
    if (!isEditing()) resetForm();
    /* the billing desk is loaded only for the owner, so customers never download it */
    import('./billing/index.js').then(m => m.onOpen()).catch(() => {});
  }
}

export function initAuth() {
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#loginErr'), btn = e.target.querySelector('button[type=submit]');
    err.textContent = '';
    if (!sb) { err.textContent = 'The website is not connected to Supabase yet.'; return; }
    btn.disabled = true;
    try {
      const { error } = await sb.auth.signInWithPassword({ email: $('#loginEmail').value.trim(), password: $('#loginPass').value });
      if (error) throw error;
      await refreshOwner();
      if (!store.isOwner) { await sb.auth.signOut(); err.textContent = 'This account is not the shop owner.'; return; }
      $('#loginPass').value = '';
      renderAdmin(); toast('Welcome, owner 👋');
    } catch (ex) { err.textContent = niceError(ex); }
    finally { btn.disabled = false; }
  });
  $('#logoutBtn').addEventListener('click', async () => {
    if (sb) await sb.auth.signOut();
    store.isOwner = false; renderAdmin(); toast('Logged out');
  });
  if (sb) sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') { store.isOwner = false; renderAdmin(); } });
}
