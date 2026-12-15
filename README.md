# ခေါက်ဆွဲသုပ် — Team Food Orders

A friendly, mobile-first food ordering app for an office lunch run. An admin sets up shops, menus and teammates, creates a plan with an arrival time, and shares a private link. Teammates open the link, pick their name from a dropdown, choose dishes and any number of optional add-ons, and see everyone else's orders plus a live countdown until the food arrives.

## Features

- **Admin kitchen** (`/admin`, username `admin`): shops, dishes with prices, optional add-ons per dish, bulk entry for people, and plans.
- **Plans**: name, date, and arrival time. Each one gets its own share link and can be confirmed, cancelled, reopened, edited or deleted.
- **Share link ordering** (`/p/<token>`): pick your name (it disappears from the list after you order), add multiple dishes with multiple add-ons, add a note, and place the order.
- **Shared view**: everyone sees who ordered what, the group total, and who is still deciding. The list refreshes every 15 seconds.
- **Countdown**: shows minutes and seconds with funny messages before and after the food arrives.
- **Shop summary**: totals per dish and add-on combination, which can be copied as text for Viber or Telegram.

## Tech

- TanStack Start (React 19) with server functions, on Netlify
- Netlify Database (Postgres) with Drizzle ORM
- Tailwind CSS 4 and shadcn/ui components
- Images generated once and served through Netlify Image CDN

## Run locally

```bash
pnpm install
netlify dev
```

Database migrations live in `netlify/database/migrations/` and are applied automatically on deploy. After changing `db/schema.ts`, run `npx drizzle-kit generate --name <change_name>`.
