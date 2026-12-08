# Apotheca — Pharmacy Management frontend

A React + TypeScript single-page app for the Express API in the parent folder. It covers sign-in, the dashboard, medicines, categories, suppliers, customers, employees, orders, user accounts and the profile page. What each user sees depends on their role.

The backend is unchanged. Every request and response shape here comes from the route handlers, the DTOs in `dto/` and `docs/swagger.ts`.

## Run it

1. Start the API from the repository root. It runs on `http://localhost:3000`.
2. Start the frontend:

```bash
cd frontend
npm install
cp .env.example .env    # optional: the defaults match the backend
npm run dev             # http://localhost:5173
```

The dev server is pinned to `localhost:5173` (`strictPort`). That is the only origin the API's CORS setup accepts with credentials (`src.ts`). If you open `127.0.0.1:5173` or the app moves to another port, the session cookie is not sent and every request returns 401.

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server with hot reload |
| `npm run build` | Type-checks (strict), then builds to `dist/` |
| `npm run typecheck` | Type-checks only |
| `npm run preview` | Serves the built `dist/` on port 5173 |

### Settings (`.env`)

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000` | API origin |
| `VITE_CURRENCY` | `USD` | Currency used to display prices and salaries |
| `VITE_LOW_STOCK_THRESHOLD` | `10` | Stock at or below this counts as "low" |
| `VITE_NEAR_EXPIRY_DAYS` | `90` | Expiry within this many days counts as "expiring soon" |

The backend defines no rules for low stock or near expiry, so they are frontend settings. The dashboard and the medicines page show the values in use.

## Stack

React 19, React Router 8, TanStack Query 5, React Hook Form with Zod 4, Lucide icons and Geist fonts (self-hosted through Fontsource). Styling uses CSS Modules on top of a single token file. There is no component library and no CSS framework.

## Folder layout

```
src/
  api/          Typed fetch client, one module per resource, query keys
  auth/         AuthProvider (session), route guards, RBAC mirror
  components/
    ui/         Button, Field, Dialog, Combobox, Menu, Toast, Badge, ...
    table/      DataTable (cards on phones), Pagination, toolbar and search
    crud/       Form dialog, row actions, delete flow, detail sheet
    layout/     App shell, sidebar, topbar, mobile tab bar, navigation map
    status/     Stock, expiry and role badges
  hooks/        Paged lists, lookups, media queries, URL pagination
  pages/        One folder per screen
  styles/       tokens.css (design tokens) and global.css
  types/        API models and response envelopes
  utils/        Formatting, inventory rules, error mapping, money input
```

## How it works

### Sessions

- The JWT lives only in the API's HTTP-only `session` cookie. Every request uses `credentials: 'include'`, and the app never reads, stores or decodes the token.
- On load, `GET /api/auth/me` decides whether the user is signed in. While it runs, a loader is shown. If the API cannot be reached, a "server unavailable" screen with a retry button appears instead of the login page.
- Any 401 from a protected endpoint ends the session once: the user goes to `/login` with a "your session expired" notice, then back to the page they were on after signing in again. A guard stops a burst of 401s from causing redirect loops.
- On sign-out and on sign-in, the whole query cache is cleared, so the next person at the counter never sees the previous user's data.

### Roles

`src/auth/permissions.ts` is a copy of the backend's `enums/permissions.ts`. It decides which menu entries, buttons and routes appear. The server still enforces every permission. A route the role cannot use shows an access-denied page, not a broken screen.

**When you change `enums/permissions.ts`, make the same change here.** If the two copies differ, buttons appear for actions that then fail with 403, or features are hidden even though they are allowed.

### Data loading

- **Paging.** Tables use the API's `page` and `limit` (at most 100). The page number and page size are kept in the URL.
- **Search.** The API has no search or filter parameters, so the search box filters only the rows on screen. It always says so ("Searches the 10 medicines on this page").
- **Newest orders first.** The API sorts by ID, ascending. To show the newest orders first, the client reads the total count, fetches the one or two pages that hold the requested rows, and reverses them. Paging stays exact and loads at most two pages.
- **Names for IDs.** Orders contain only IDs. The client loads the full lists of medicines, customers, employees and categories in pages of 100, up to 2,000 rows each. Each list is fetched only if the role may read it. If a role cannot read a list, the screen shows the plain reference (for example "Employee #3").
- **Keeping data current.** Saving or deleting a record also reloads the screens that depend on it. For example, renaming a category reloads medicines, and deleting a customer reloads orders.

### Errors

- The API's error envelope is turned into a typed `ApiError`.
- Zod `details` are shown next to the matching form field.
- When a record is a duplicate (409 with `Key (phone)=…`), the message appears on the field that clashed.
- When a delete is refused because the record is still in use (409), the dialog explains why, for example "This employee has recorded orders".

### Dashboards

Every figure on a dashboard is a count or a sum over records the user is allowed to read. The dashboards invent no trends or revenue. Order values are shown as "estimated", because they use today's list price (see the limitations below).

- **Staff dashboard** (manager, pharmacist, cashier, customer). Key counts, inventory health and recent orders, limited to what the role can read.
- **Control center** (`ADMIN` only). A separate dashboard in `src/pages/dashboard/admin/`, loaded as its own code chunk, so other roles never download it. It contains:
  - **Control band.** Inventory status, quick actions, and the size of every table.
  - **Inventory intelligence.** Units in stock, stock value at list price, low-stock, out-of-stock, expired and expiring counts, stock health and the medicines that need attention.
  - **Orders.** Activity per day, week or month by order date. It has a chart view and a table view, and the chart works with hover, tap and the arrow keys. It also shows top sellers and orders per staff member for the same period, plus the latest orders.
  - **People & access.** Accounts by role, the newest accounts and an employee summary.
  - **"Not shown: needs backend support".** Lists the metrics the API cannot supply (rows 4 and 13–15 below) instead of estimating them.

Every control-center request uses an existing list endpoint, and each one is sent only when the role has that permission. The figures are computed in `src/utils/analytics.ts`. Orders are loaded newest-first, so recent activity stays accurate even past the 2,000-row cap. If any list is larger than the cap, a notice says which figures cover only part of the data.

The single chart colour (`--chart-series`) passed a palette validator for lightness, chroma and 3:1 contrast. The brand petrol `--brand-600` reads too grey for chart marks.

## Design system

All values live in `src/styles/tokens.css`.

- **Colour.** Deep petrol green is the brand colour. Ivory is the page background, charcoal the ink, sage the secondary neutral. Amber means warning, muted red means danger. Status is never shown by colour alone: every status badge also has an icon and a text label.
- **Type.** Geist for text and Geist Mono for IDs and codes. Numbers in columns use tabular figures so they line up. Large standalone figures, such as stat tiles, keep proportional figures.
- **Spacing.** A 4 px grid. Controls are 38 px high on desktop and 44 px on touch screens.
- **Layout.** A collapsible sidebar from 1024 px up, and a slide-out drawer below that. Under 768 px there is a bottom tab bar, tables turn into cards and dialogs open as bottom sheets.
- **Motion.** Short and functional, and turned off when the system asks for reduced motion.

Layouts were checked at 1440, 1280, 1024, 768, 390 and 320 px wide.

## Known backend limitations

These are real gaps in the current API, each with the smallest change that would close it. The frontend works around each one and does not need changes before they land. Once a fix lands, the workaround can be removed.

| # | Limitation | Effect in the UI | Smallest fix |
|---|---|---|---|
| 1 | `PHARMACIST` and `CASHIER` cannot read `employees`, but `POST /api/orders` requires `employee_id`. | These roles cannot pick themselves from a list. They type their employee number, which the browser remembers. A wrong number is reported on the field. | Set `employee_id` on the server from the signed-in user. `employees.user_id` already links them. A smaller alternative is to grant `employees:read` to both roles. |
| 2 | Orders return only IDs. | Names come from bulk lookups (see "Data loading"), which costs extra requests and stops at 2,000 rows per list. | Join medicine, customer and employee names in `GET /api/orders` and `GET /api/orders/:id`. |
| 3 | List endpoints have no search, filter or sort parameters. | Search covers only the current page. | Add `?q=` and `?sort=` to the list routes, starting with medicines and orders. |
| 4 | There are no summary endpoints. | The dashboards load whole lists (medicines, orders, users) to count and group them, which is fine for hundreds of rows but not for tens of thousands. | Add `GET /api/dashboard/summary` that returns the counts from SQL, with the thresholds and date range as query parameters. |
| 5 | Orders neither check nor reduce stock. | The form blocks quantities above stock and expired medicines when creating an order, but stock does not go down after a sale. | Inside one transaction, run `UPDATE medicines SET stock = stock - $qty WHERE medicine_id = $id AND stock >= $qty` and fail with 409 if no row changes. |
| 6 | Orders do not store a sale price. | Order values are estimates based on today's list price and are labelled as such. | Add `unit_price NUMERIC(10,2)` to `orders` and fill it from `medicines.price` when the order is inserted. |
| 7 | Users can only be listed and viewed. Roles cannot be changed, and accounts cannot be disabled or removed. | The Users page is read-only. | Add `PATCH /api/users/:id` for `role`, limited to `ADMIN`. |
| 8 | `medicine_suppliers` has no endpoints. | Suppliers cannot be linked to medicines. The page says so. | Add `GET` and `PUT /api/medicines/:id/suppliers`. |
| 9 | There is no order history per customer. | Customer details show contact information but not past orders. | Add a `customer_id` filter to `GET /api/orders`. |
| 10 | No refresh token, and the JWT lasts 15 minutes by default. | Staff are signed out after 15 minutes, even while active. The app shows "session expired" and brings them back to the same page after they sign in. | Set `JWT_EXPIRES_IN` to a shift length such as `8h`, or add a sliding refresh on `/api/auth/me`. |
| 11 | CORS allows only `http://localhost:5173`. | Previews on other ports or hosts cannot sign in. | Read allowed origins from an environment variable. |
| 12 | IDs come from `SERIAL`, so a failed insert uses up a number. | Order numbers can skip (for example #12, then #14). | Nothing to fix; the gaps are expected. Use a separate counter only if invoices must be numbered without gaps. |
| 13 | No activity or audit log. | The control center cannot show recent operational activity (who changed what, and when). It says so instead. | An `audit_log` table written by each route, read through `GET /api/audit-log` (ADMIN only). |
| 14 | `employees.user_id` and `customers.user_id` exist in the database but are not returned by the API. | The control center cannot tell which staff or customers have a login. | Add `user_id` to the `SELECT` and `RETURNING` lists in `routes/employees.ts` and `routes/customers.ts`. |
| 15 | `users` has no timestamps. | "Newest accounts" is ordered by account number, and sign-ups and sign-ins cannot be dated. | Add `created_at` and `last_login_at` columns to `users`. |
