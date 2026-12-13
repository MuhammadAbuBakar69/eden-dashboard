# edenrobe — Store Analytics & Role-Based Dashboard

Production-ready Shopify store analytics, order management, financial ledger, and role-based user access dashboard built with **React 19**, **Vite 8**, **Recharts**, and **Supabase**.

## Features

- **Live Supabase Store Integration**:
  - Fast indexed queries across `shopify_orders` (30,000+ orders), `shopify_order_items`, and `shopify_customers`, with realtime `postgres_changes` updates and server-side search across all orders.
  - Pakistani Rupees (`PKR` / `Rs.`, `K`, `Lac`, `Cr`) formatting with `Asia/Karachi` (`PKT`) Today vs. Yesterday KPI comparisons, plus optional `USD` toggle in Settings.
- **Drag-and-Drop Customization**:
  - **Drag & Drop Logo**: Drop any PNG/SVG/JPG/WebP onto the sidebar logo header (or in Settings) to rebrand instantly, or reset to the default **edenrobe** logo.
  - **Customize Widget Mode**: Drag and drop KPI cards and dashboard sections to reorder (with accessible keyboard move controls and show/hide toggles).
- **Role-Based Access Control (RBAC)**:
  - **Admin**: Unrestricted access to all views, financial analytics, API configuration, drag-and-drop customization, and **Users & Roles** management.
  - **Finance User**: Full access to financial KPIs, Income/Expense analytics, Transactions ledger, and CSV exports.
  - **Order Manager**: Access to the Order List, 30,000+ Supabase order search, delivery addresses, fulfillment updates, and product stock.
  - **Custom Roles**: Create users with preset roles or 12 granular permission toggles and preview any user's exact view in 1 click.

## Setup & Environment

1. Copy `.env.example` to `.env` if deploying with custom Supabase credentials (defaults are pre-configured):

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://jcecwitwpuxufixfdyae.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_ISk9ADPsqyeNbkaKaoFoYQ_ooiWD8Ug
```

2. Install dependencies and run locally:

```bash
npm install
npm run dev
```

3. Lint and build for production:

```bash
npm run lint
npm run build
npm run preview
```

4. Deploy to Vercel / Netlify / static hosting (`vercel.json` SPA rewrites included).
