# Chamunda Traders (`chamunda-site`)

Website, product catalogue, and owner billing portal for **Chamunda Traders** — a construction materials supplier (cement, PUF roofing sheets, stone aggregate, sand, and related materials).

Built with vanilla HTML, CSS, and ES modules (`<script type="module">`), with [Supabase](https://supabase.com/) for database, authentication, and file storage.

## Features

### Customer Website (`#top`, `#products`)
- **Multilingual interface:** Opens in Gujarati (`gu`) with instant switching between Gujarati, Hindi (`hi`), and English (`en`) (`js/i18n.js`, `js/i18n-data.js`).
- **Product catalogue:** Category cards and filterable product listing (`cement`, `roofing`, `aggregate`, `sand`, `other`) with live search (`#q`) and unit pricing / "Call for price" support (`js/catalogue.js`).
- **Direct owner contact:** One-tap phone call (`tel:`), WhatsApp inquiry links (`wa.me`), and a contact modal (`#modal`).

### Owner Portal & Billing Desk (`#admin`)
- **Owner authentication:** Email/password login via Supabase Auth (`js/auth.js`), gated by access to `shop_settings`.
- **Product management (`js/admin-products.js`):** Create, edit, and delete products; update prices and stock status inline; resize uploaded images in-browser to WebP and store them in the `product-images` Supabase Storage bucket.
- **Billing desk (`js/billing/`):** Lazy-loaded only after owner login, with Gujarati/English switching:
  - **New bill:** Customer details, pickup/delivery details (site, vehicle, due date), catalogue or custom line items, discount, transport, GST, advance/payments, and live bill preview.
  - **Bills:** Filter by search, status, or payment; generate bill PDFs (`js/billing/pdf.js`) stored in the `bill-pdfs` bucket; share via WhatsApp (`js/billing/whatsapp.js`).
  - **Sales & Backup:** Daily/monthly KPIs, chart/table views, category and payment-mode breakdowns, pending dues, CSV export, JSON backup/restore (`js/billing/backup.js`), and shop details editor.

## Project Structure

```text
├── index.html            # Main page, product catalogue, and owner/billing UI
├── css/
│   ├── main.css          # Storefront and admin styles
│   └── billing.css       # Billing desk styles
├── js/
│   ├── config.js         # Supabase URL/anon key and fallback shop details
│   ├── supabase.js       # Supabase client initialization
│   ├── store.js          # Public shop & product loaders
│   ├── categories.js     # Product category definitions
│   ├── i18n.js / i18n-data.js
│   ├── catalogue.js      # Public product rendering & contact modal
│   ├── auth.js           # Owner authentication
│   ├── admin-products.js # Product CRUD & image upload
│   ├── main.js           # App entry point & routing
│   └── billing/          # Billing, PDF, sales analytics, backup & WhatsApp
├── images/               # Hero, logo, Open Graph, and category images
├── vercel.json           # Vercel security/cache headers
├── _headers              # Netlify security/cache headers
├── site.webmanifest      # Web app manifest and icons
├── robots.txt
└── sitemap.xml
```

## Running Locally

Because `index.html` loads `js/main.js` as an ES module, serve the project over HTTP instead of opening `index.html` directly via `file://`:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/` in your browser.

## Configuration & Deployment

1. **Supabase & shop settings (`js/config.js`):**
   - Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` (only the public anon key — never place a `service_role` key in client code).
   - Set fallback `SHOP_NAME`, `PHONE`, and `PHONE_DISPLAY`.
   - If Supabase is not configured, the UI still loads locally with an empty catalogue (`sb = null` in `js/supabase.js`).
2. **Domain & metadata:**
   - Replace `YOUR-DOMAIN.com` and placeholder address fields (`YOUR CITY`, `000000`) in `index.html`, `robots.txt`, and `sitemap.xml`.
3. **Static hosting:**
   - Ready to deploy as a static site on **Vercel** (`vercel.json`) or **Netlify** (`_headers`), with CSP, framing, and image caching headers preconfigured.
