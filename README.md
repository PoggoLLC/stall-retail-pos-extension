# Stall Retail POS Extension

Sell from the catalog, take one or several payments, and keep tiles in sync across devices.

## What It Supports
- Tiles: a built-in actions page plus the staff member's (or shared) pages, loaded through `endpoints.tiles` and cached in `store` for offline use.
- Browsing products, categories and collections, quick find, and barcode scanning through `scan()`.
- Cart with variants, custom items, notes, customer, currency switching, parking and resuming.
- Checkout: in-store or delivery fulfillment, tax from `taxes.calculate`, and split bills (even or custom).
- Payments through `payments.charge`: cash with change, manual, mobile money with OTP, and live charges with verification.

## Layout
- `src/lib`: pure logic (cart, variants, split, tender, tiles, order building).
- `src/data`: host-backed state (carts in `store`, tiles layout, catalog, checkout).
- `src/pages/sell` and `src/pages/checkout`: the two pages.
- `tests/lib.test.ts`: logic tests.

## Routes
- `/extensions/retail-pos/sell`
- `/extensions/retail-pos/checkout`

## Commands
```bash
bun install
bun run test
bun run dev
bun run check
bun run build
```
