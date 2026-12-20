# Brindle Admin: E-commerce Dashboard

An admin panel for a fictional home-goods store. It covers the things real store back-offices need: analytics, product management with validation, order processing and role-based permissions.

**Live demo:** https://luckygod555.github.io/brindle-shop-admin/. Pick any role on the sign-in screen, no password needed.

> Brindle is a fictional brand. All products, orders and customers are generated demo data.

![Dashboard](docs/dashboard-light.png)

## Features

**Dashboard**
- KPI cards (revenue, orders, average order value, customers) with change versus the previous period
- Revenue area chart and sales-by-category donut (Recharts)
- 7 / 30 / 90-day range switch, recent orders, low-stock alerts

**Products**
- TanStack Table with sorting, pagination, search and filters by category, status and stock
- Create and edit in a modal form: React Hook Form + Zod, inline errors, SKU format and uniqueness checks
- Single and bulk delete with confirmation, export of the filtered list to CSV
- Deep link from the dashboard: `/products?stock=low`

**Orders**
- Status tabs with live counts, search by order number, customer or email, period filter
- Side drawer with order details and a status change, toast notifications

**Roles and permissions**
| | Admin | Manager | Viewer |
|---|:-:|:-:|:-:|
| View dashboard, products, orders | ✓ | ✓ | ✓ |
| Create / edit products | ✓ | ✓ | |
| Delete products | ✓ | | |
| Change order status | ✓ | ✓ | |
| See team page | ✓ | ✓ | |
| Invite members / change roles | ✓ | | |

Permissions live in one matrix (`src/lib/permissions.ts`). The UI hides actions a role can't perform, and protected pages show an access-denied state. The last admin can't be demoted.

**Also**
- Dark / light theme, responsive layout with a mobile drawer menu
- Accessible native `<dialog>` modals (focus trap, Esc to close), keyboard-friendly controls, `aria-sort` on table headers
- Data persists in `localStorage`; *Reset demo data* in the user menu restores the original dataset

## Screenshots

| Products | Product form validation |
|---|---|
| ![Products](docs/products.png) | ![Product form](docs/product-form.png) |

| Order details | Dark theme |
|---|---|
| ![Order details](docs/order-details.png) | ![Dark theme](docs/dashboard-dark.png) |

<p align="center"><img src="docs/mobile.png" alt="Mobile layout" width="300" /></p>

## Tech stack

| | |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 |
| Tables | TanStack Table v8 |
| Charts | Recharts |
| State | Zustand (with `persist`) |
| Forms | React Hook Form + Zod |
| UI details | lucide-react icons, sonner toasts, next-themes, date-fns |

## Getting started

Requirements: Node.js 20.9+ and pnpm (or npm).

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Production build: `pnpm build && pnpm start`.

## Project structure

```
src/
  app/
    login/                # role picker
    (admin)/              # signed-in area, shared AppShell layout
      dashboard/ products/ orders/ team/
  components/             # shell (sidebar, header), data-table, ui primitives, status badges
  lib/
    seed.ts               # deterministic demo-data generator (products, ~800 orders, team)
    store.ts              # Zustand store + actions, persisted to localStorage
    permissions.ts        # role → action matrix
```

### Why there is no backend

The demo has to work as a public link with zero setup, so data is generated in the browser and stored locally. The store's actions (`addProduct`, `setOrderStatus`, …) are the only place that mutates data, so swapping them for API calls (REST, tRPC or Supabase) wouldn't touch the UI components.

## Deploy

The app is exported as static files and published to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`. The same code also deploys to Vercel with no changes: the Pages settings switch on only when `GITHUB_PAGES=true`.
