/* One Supabase client for the whole site. Pinned version, loaded from jsDelivr. */
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm';
import { CONFIG } from './config.js';

export const configured =
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(CONFIG.SUPABASE_URL) &&
  CONFIG.SUPABASE_ANON_KEY.length > 40;

export const sb = configured
  ? createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
    })
  : null;

/* Public bucket URL for an uploaded product photo (path inside 'product-images'). */
export function productImageUrl(path) {
  return sb ? sb.storage.from('product-images').getPublicUrl(path).data.publicUrl : '';
}
