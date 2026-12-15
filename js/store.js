/* Shared data for the whole site: shop details + product list (loaded from Supabase). */
import { sb } from './supabase.js';
import { CONFIG } from './config.js';
import { digits } from './utils.js';

export const store = {
  products: [],
  isOwner: false,
  shop: { name: CONFIG.SHOP_NAME, phone: CONFIG.PHONE, phoneDisplay: CONFIG.PHONE_DISPLAY, address: '', gstin: '' }
};

const fromRow = r => ({
  id: r.id, name: r.name, category: r.category, price: Number(r.price) || 0, unit: r.unit,
  desc: r.description, image: r.image_url, fit: r.image_fit, pos: r.image_pos,
  stock: r.in_stock, callForPrice: r.call_for_price
});

/* Public shop details (name, phone...) from the safe 'shop_public' view. */
export async function loadShop() {
  if (!sb) return;
  const { data } = await sb.from('shop_public').select('*').maybeSingle();
  if (!data) return;
  const s = store.shop;
  s.name = data.name || s.name;
  s.address = data.address || '';
  s.gstin = data.gstin || '';
  if (data.phone) s.phoneDisplay = data.phone;
  s.phone = digits(data.whatsapp || data.phone) || s.phone;
}

export async function loadProducts() {
  if (!sb) { store.products = []; return; }
  const { data, error } = await sb.from('products').select('*')
    .order('sort_order').order('created_at', { ascending: false });
  if (error) throw error;
  store.products = data.map(fromRow);
}
