# Midhula Farm Hut: homepage (Next.js)

Next.js 14, React, TypeScript, Tailwind. Homepage only, ready for Vercel.

## Run
    npm install
    npm run dev      # http://localhost:3000
    npm run build

## Deploy on Vercel
Push this folder to GitHub, import it at vercel.com, deploy. Set NEXT_PUBLIC_SITE_URL to the final address.

## Real fish photos
1. Put one photo per fish in `incoming/` named after the fish (see the checklist, e.g. `red-tuxedo.jpg`).
2. `python scripts/cutout.py incoming public/photos` removes the background.
3. Redeploy. Fish that have a photo use it automatically in the aquarium, rail and catalogue. The rest keep the illustration.

## Price on/off
`lib/settings.ts`: `showPrices: false` hides every price and shows "Price on enquiry".

Admin panel: built (Supabase). Setup steps are in ADMIN-SETUP.md.
Still to build: orders and sales records, Instagram sync, 360 media, 3D viewer. The admin database is `supabase/admin.sql` (tested locally against a Postgres stand-in; not yet run on a live Supabase project).
