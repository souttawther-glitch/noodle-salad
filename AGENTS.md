# AGENTS.md

ခေါက်ဆွဲသုပ် is a team food-ordering app built with TanStack Start on Vercel, using Neon Postgres through Drizzle ORM.

## Architecture

- `db/schema.ts`: Drizzle schema. Tables: `shops`, `menu_items`, `addons` (a shop's add-on list, created on their own), `menu_item_addons` (which add-ons a dish offers), `people`, `plans`, `orders` (unique per plan+person), `order_items` (snapshot of name, unit price and chosen add-ons as JSON), and `admin_sessions`.
- `db/index.ts`: Drizzle client (`drizzle-orm/node-postgres`) using `DATABASE_URL`.
- `db/migrations/`: generated migrations. Don't edit applied ones. Run `pnpm exec drizzle-kit generate --name <name>` after schema changes. Deploys run `pnpm db:migrate` before the Vite build.
- `src/lib/api.functions.ts`: **all** server functions (admin auth, CRUD, share-link reads, placing orders). Every admin mutation calls `requireAdmin()`. Prices are always recomputed on the server in `placeOrder`.
- `src/lib/format.ts`: currency (Ks), date helpers, the `useNow` ticking clock, countdown messages (`funnyMessage`), and `dishEmoji`.
- `src/routes/index.tsx`: landing page.
- `src/routes/p/$token.tsx`: public share-link ordering page (name dropdown, dish sheet with multi-select add-ons, cart sheet, everyone's orders).
- `src/routes/admin/index.tsx`: admin login or dashboard (tabs: Plans, Shops & menu, People).
- `src/routes/admin/plans/$planId.tsx`: plan detail with the shop summary, orders by person, and the waiting list.
- `src/components/admin/*`: admin dialogs and panels. `useAction()` wraps a mutation with a toast and `router.invalidate()`.
- `src/components/app/*`: brand mark, status badge, countdown, order card.

## Decisions

- **Admin auth**: the single admin login (`admin` / password set in `api.functions.ts`, as the owner requested) creates a random session token stored in `admin_sessions` and in an httpOnly cookie `kst_admin` that lasts 30 days. This does not use Netlify Identity because there's only one shared admin.
- **Access**: only people with a plan's link can order. The token is random, and there's no public list of plans.
- **Add-ons**: created per shop, separate from dishes. Assign them to dishes that already exist, or leave them unassigned and attach them when a dish is added.
- **Ordering**: one order per person per plan, enforced by a unique index. Names that have already ordered are left out of the dropdown. While a plan is open, anyone with the share link can edit or delete an order. The admin can delete an order too.
- **Status**: `open` accepts orders. `confirmed` and `cancelled` lock ordering, and both can be reopened.
- **Time**: arrival time is stored as a UTC timestamp. The browser converts local date and time input, and all date/time rendering happens after mount so server and client render the same HTML.
- **Live updates**: the share page and admin plan page poll with `router.invalidate()` (15s and 20s).
- The theme lives in `src/styles.css` (cream, chili red, turmeric). Headings use Bricolage Grotesque, body text uses Nunito, and Burmese text uses Noto Sans Myanmar.
