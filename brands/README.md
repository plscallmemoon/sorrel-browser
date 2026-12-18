# Brands

A brand is a folder with two files:

* `brand.json`: `name`, `id` (lowercase, no spaces), default `accent` colour (hex), default `search` engine (`google`, `duckduckgo`, `startpage`, `bing`, `ecosia`, `brave`) and an optional `footer` text.
* `logo.png`: square logo, 512 × 512 recommended, transparent background allowed.

Apply a brand before building:

```bash
node scripts/apply-brand.js brands/sorrel
# or your own brand folder anywhere on disk
node scripts/apply-brand.js ../my-private-brand
```

This copies the logo into the app, regenerates the Windows icon (needs Python + Pillow) and updates the product name.
Only add logos you own or are allowed to redistribute. Keep personal brands outside the repository or in `brands/private/` (ignored by git).
