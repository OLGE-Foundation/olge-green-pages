# Green Pages for WordPress

`olge-green-pages/` is the plugin that draws the directory inside an ol-ge.org page with the shortcode `[olge_green_pages]`. It has no build step.

- Data lives in Supabase, in the private schema `gp` (`supabase/migrations`, `supabase/seed.sql`). WordPress calls one function, `public.gp_api`, with a secret token. The token's SHA-256 is stored in `gp.config` under `token_sha256`, and the token itself only in the WordPress option `olge_gp_settings`. Browsers never see it.
- Two daily jobs run through WP-Cron: `olge_gp_daily_finder` (new organisations from Wikidata) and `olge_gp_keep_awake` (a query, so the free Supabase project is not paused).
- Listings, opportunities, categories, analytics and settings are under **Green Pages** in the WordPress admin.
- `tests/e2e.js` runs the whole flow in a browser against a test site. `PART=layout` checks the page widths.
