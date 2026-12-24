# ABC STORES

A mobile-first storefront for beauty products and fashion accessories, with a WhatsApp cart ordering flow, Supabase backend integration, and an admin workspace.

## Features implemented
- Product catalogue with categories, search, offers filter, and product detail modal with multi-image gallery
- Persistent shopping cart (`localStorage`) with stock-aware quantities, promotion pricing, and WhatsApp order handoff
- Admin authentication (`/admin`) verified against `public.admin_users`
- Full admin CRUD for products, categories, promotions, delivery settings, and store settings
- Supabase Storage upload support (`product-images` bucket) and external image URL support
- PWA manifest, icons, service worker, and opt-in push subscription capture

## Local setup
1. Install Node.js 20+
2. Run `npm install`
3. Copy `.env.example` to `.env.local` and fill in your Supabase project URL and anon key (plus `NEXT_PUBLIC_VAPID_PUBLIC_KEY` if enabling Web Push).
4. Apply the SQL migrations in `supabase/migrations/` in order:
   - `20261224000100_initial_store_schema.sql`
   - `20261224000200_storage_and_triggers.sql`
5. Create an admin user in Supabase Auth and authorize it in SQL:
   ```sql
   insert into public.admin_users (user_id) values ('AUTH_USER_UUID');
   ```
6. Run `npm run dev`

When Supabase environment variables are not configured, the storefront renders sample catalogue data so the UI can be previewed immediately.

## Store settings
- Store: ABC STORES
- WhatsApp: +94757561740
- Currency: LKR
