/* Owner: add / edit / delete products, upload photos to Supabase Storage. */
import { sb } from './supabase.js';
import { $, esc, safeUrl, money, toast, niceError } from './utils.js';
import { catName } from './i18n.js';
import { CATS } from './categories.js';
import { store, loadProducts } from './store.js';
import { renderAll, thumbHTML } from './catalogue.js';

let editingId = null;
let pending = null;            // new photo waiting to be uploaded: { blob, url }
export const isEditing = () => editingId !== null;

function setPreview(src) {
  const u = (pending && src === pending.url) ? src : safeUrl(src);
  $('#prev').innerHTML = u ? '<img src="' + esc(u) + '" alt="Preview">' : 'No image yet';
}
export function resetForm() {
  $('#pform').reset();
  if (pending) URL.revokeObjectURL(pending.url);
  editingId = null; pending = null;
  $('#fTitle').textContent = 'Add new product';
  $('#fSubmit').textContent = 'Add product';
  $('#fCancel').style.display = 'none';
  $('#fPrice').disabled = false;
  setPreview('');
}
export function renderList() {
  const ps = store.products;
  $('#aCount').textContent = ps.length;
  $('#alist').innerHTML = ps.length ? ps.map(p => {
    const free = p.callForPrice || !p.price;
    return '<div class="row" data-id="' + esc(p.id) + '"><div class="th">' + thumbHTML(p, true) + '</div>'
      + '<div class="inf"><b>' + esc(p.name) + '</b><small>' + esc(catName(p.category, 'en')) + ' · '
      + (free ? 'Call for price' : money(p.price) + ' / ' + esc(p.unit)) + '</small></div><div class="acts">'
      + '<span class="pr">₹ <input type="number" min="0" step="any" value="' + (free ? '' : esc(p.price)) + '" placeholder="price" aria-label="Price">'
      + '<button class="btn btn-ghost btn-sm" type="button" data-act="price">Update price</button></span>'
      + '<label class="sw"><input type="checkbox" data-act="stock" ' + (p.stock ? 'checked' : '') + '> In stock</label>'
      + '<button class="btn btn-ghost btn-sm" type="button" data-act="edit">Edit</button>'
      + '<button class="btn btn-ghost btn-sm danger" type="button" data-act="del">Delete</button></div></div>';
  }).join('') : '<p class="empty">No products yet. Add your first product.</p>';
}
async function refresh() { await loadProducts(); renderList(); renderAll(); }

/* ---- photo helpers: shrink to 900px WebP in the browser, then upload ---- */
function toWebp(file) {
  return new Promise((ok, fail) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const s = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => {
        if (b && b.type === 'image/webp') ok(b);
        else c.toBlob(j => (j ? ok(j) : fail(new Error('image'))), 'image/jpeg', .82);   // older Safari
      }, 'image/webp', .8);
    };
    im.onerror = () => { URL.revokeObjectURL(url); fail(new Error('image')); };
    im.src = url;
  });
}
async function uploadPhoto() {
  const path = crypto.randomUUID() + (pending.blob.type === 'image/webp' ? '.webp' : '.jpg');
  const { error } = await sb.storage.from('product-images').upload(path, pending.blob, { contentType: pending.blob.type, cacheControl: '31536000' });
  if (error) throw error;
  return sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}
function removePhoto(url) {            // deletes the old file only if it is one of ours
  const m = '/object/public/product-images/', i = String(url || '').indexOf(m);
  if (i > -1) sb.storage.from('product-images').remove([decodeURIComponent(url.slice(i + m.length))]).catch(() => {});
}

export function initProductAdmin() {
  $('#fCat').innerHTML = CATS.map(c => '<option value="' + c.id + '">' + esc(c.en) + '</option>').join('');
  $('#fName').maxLength = 120; $('#fUnit').maxLength = 20; $('#fDesc').maxLength = 400;

  $('#fCall').addEventListener('change', e => { $('#fPrice').disabled = e.target.checked; if (e.target.checked) $('#fPrice').value = ''; });
  $('#fFile').addEventListener('change', async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (!/^image\//.test(f.type)) { toast('Please choose an image file'); return; }
    try {
      const blob = await toWebp(f);
      if (pending) URL.revokeObjectURL(pending.url);
      pending = { blob, url: URL.createObjectURL(blob) };
      $('#fUrl').value = ''; setPreview(pending.url);
    } catch (_) { toast('Could not read that image'); }
  });
  $('#fUrl').addEventListener('input', e => {
    const v = e.target.value.trim();
    if (v && pending) { URL.revokeObjectURL(pending.url); pending = null; }
    setPreview(v || (pending && pending.url) || '');
  });
  $('#fCancel').addEventListener('click', resetForm);

  $('#pform').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#fName').value.trim(), cfp = $('#fCall').checked;
    const price = cfp ? 0 : Math.max(0, parseFloat($('#fPrice').value) || 0);
    if (!name) { toast('Enter the product name'); return; }
    if (!cfp && !price) { toast('Enter a price or tick “Call for price”'); return; }
    const typed = $('#fUrl').value.trim();
    if (typed && !pending && !safeUrl(typed)) { toast('Photo link must start with https://'); return; }
    const old = editingId !== null ? store.products.find(p => p.id === editingId) : null;
    const btn = $('#fSubmit'); btn.disabled = true;
    try {
      const image = pending ? await uploadPhoto() : (typed ? safeUrl(typed) : (old ? old.image : ''));
      const row = { name, category: $('#fCat').value, price, unit: $('#fUnit').value.trim() || 'unit',
        description: $('#fDesc').value.trim(), image_url: image, image_fit: $('#fFit').checked,
        in_stock: $('#fStock').checked, call_for_price: cfp };
      const { error } = old ? await sb.from('products').update(row).eq('id', old.id) : await sb.from('products').insert(row);
      if (error) throw error;
      if (old && old.image !== image) removePhoto(old.image);
      toast(old ? 'Product updated' : 'Product added — it is live on the website');
      resetForm(); await refresh();
    } catch (ex) { toast(niceError(ex)); }
    finally { btn.disabled = false; }
  });

  $('#alist').addEventListener('click', async e => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const row = b.closest('.row'), p = store.products.find(x => String(x.id) === row.getAttribute('data-id'));
    if (!p) return;
    const act = b.getAttribute('data-act');
    try {
      if (act === 'price') {
        const v = parseFloat(row.querySelector('input[type=number]').value);
        if (isNaN(v) || v < 0) { toast('Enter a valid price'); return; }
        const { error } = await sb.from('products').update({ price: v, call_for_price: v === 0 }).eq('id', p.id);
        if (error) throw error;
        await refresh(); toast(v === 0 ? 'Set to “Call for price”' : 'Price updated to ' + money(v));
      } else if (act === 'edit') {
        resetForm(); editingId = p.id;
        $('#fName').value = p.name; $('#fCat').value = p.category; $('#fUnit').value = p.unit || '';
        $('#fCall').checked = p.callForPrice; $('#fPrice').disabled = p.callForPrice; $('#fPrice').value = p.callForPrice ? '' : p.price;
        $('#fDesc').value = p.desc || ''; $('#fStock').checked = p.stock; $('#fFit').checked = p.fit;
        $('#fUrl').value = ''; setPreview(p.image);
        $('#fTitle').textContent = 'Edit product'; $('#fSubmit').textContent = 'Save changes'; $('#fCancel').style.display = 'inline-flex';
        $('#pform').scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (act === 'del') {
        if (b.getAttribute('data-armed')) {
          const { error } = await sb.from('products').delete().eq('id', p.id);
          if (error) throw error;
          removePhoto(p.image); await refresh(); toast('Product deleted');
        } else {
          b.setAttribute('data-armed', '1'); b.textContent = 'Tap again to delete';
          setTimeout(() => { if (b.isConnected) { b.removeAttribute('data-armed'); b.textContent = 'Delete'; } }, 3000);
        }
      }
    } catch (ex) { toast(niceError(ex)); }
  });
  $('#alist').addEventListener('change', async e => {
    if (e.target.getAttribute('data-act') !== 'stock') return;
    const id = e.target.closest('.row').getAttribute('data-id'), on = e.target.checked;
    const { error } = await sb.from('products').update({ in_stock: on }).eq('id', id);
    if (error) { toast(niceError(error)); e.target.checked = !on; return; }
    await refresh(); toast(on ? 'Marked in stock' : 'Marked out of stock');
  });
}
