# Pharmacy Management System - Frontend Development Report

## 1. Project overview

The backend is an Express 5 REST API with PostgreSQL, JWT cookie authentication, Zod request validation, and role-based access control (RBAC). It is written in TypeScript.

- API base URL: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api-docs`
- Recommended frontend URL: `http://localhost:5173`
- Frontend origin: configured for Vite in the CORS settings
- API response format: JSON

The backend can support a React/Vite single-page application. No frontend framework is currently included in the project.

## 2. Technology stack

### Backend

- Node.js and Express 5
- TypeScript
- PostgreSQL
- Zod 4
- JSON Web Tokens
- HTTP-only cookies
- Argon2 password hashing
- Swagger UI

### Suggested frontend

- React with TypeScript
- Vite
- React Router
- TanStack Query or React Query
- React Hook Form
- Zod
- A component library such as MUI, Ant Design, or shadcn/ui

## 3. Authentication

### Login

`POST /api/auth/login`

```json
{
  "email": "mo@test.com",
  "password": "secret123"
}
```

On success, the server sets an HTTP-only `session` cookie. The frontend should not read or store this cookie manually.

Frontend requests must include credentials:

```ts
fetch("http://localhost:3000/api/auth/me", {
  credentials: "include",
});
```

### Current-user session

`GET /api/auth/me`

Use this endpoint when the application starts to determine whether the user is logged in.

```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Mohannad",
    "email": "mo@test.com",
    "role": "ADMIN"
  }
}
```

### Register

`POST /api/auth/register`

Required fields:

- `name`
- `email`
- `password`

Registration does not automatically log the user in. The frontend can redirect to the login page after successful registration.

### Logout

`POST /api/auth/logout`

The backend clears the session cookie. The frontend should then clear local auth state and redirect to login.

## 4. Roles and permissions

| Role | Available access |
|---|---|
| `ADMIN` | Full resource access, including users |
| `MANAGER` | Full pharmacy operations; no user-account access |
| `PHARMACIST` | Medicines, customers, and orders; limited supplier access |
| `CASHIER` | Read categories and medicines, manage customers, create/read orders |
| `CUSTOMER` | Read categories and medicines |

Hide unavailable controls in the UI using the `role` returned by `/api/auth/me`. The backend independently enforces permissions, so frontend hiding is not a security boundary.

Frontend permission matrix:

| Permission | ADMIN | MANAGER | PHARMACIST | CASHIER | CUSTOMER |
|---|---|---|---|---|---|
| Categories create/update/delete | Yes | Yes | create/update | No | No |
| Medicines create/update/delete | Yes | Yes | create/update | No | No |
| Suppliers create/update/delete | Yes | Yes | No | No | No |
| Customers create/update/delete | Yes | Yes | create/update | create/update | No |
| Employees create/update/delete | Yes | Yes | No | No | No |
| Orders create/update/delete | Yes | Yes | create/read | create/read | No |
| Users read | Yes | No | No | No | No |

## 5. API endpoints

### Authentication

| Method | Endpoint | Authentication |
|---|---|---|
| `POST` | `/api/auth/register` | Public |
| `POST` | `/api/auth/login` | Public |
| `GET` | `/api/auth/me` | Required |
| `POST` | `/api/auth/logout` | Public |

### Users

| Method | Endpoint | Access |
|---|---|---|
| `GET` | `/api/users?page=1&limit=10` | `ADMIN` |
| `GET` | `/api/users/:id` | The user or `ADMIN` |

### Resources

The following resources support list, detail, create, update, and delete operations:

| Resource | Base endpoint |
|---|---|
| Categories | `/api/categories` |
| Medicines | `/api/medicines` |
| Suppliers | `/api/suppliers` |
| Customers | `/api/customers` |
| Employees | `/api/employees` |
| Orders | `/api/orders` |

Standard operations:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/<resource>?page=1&limit=10` | Paginated list |
| `GET` | `/api/<resource>/:id` | Single record |
| `POST` | `/api/<resource>` | Create |
| `PUT` | `/api/<resource>/:id` | Replace/update |
| `DELETE` | `/api/<resource>/:id` | Delete |

## 6. Request bodies

### Category

```json
{
  "category_name": "Antihistamines"
}
```

### Medicine

```json
{
  "medicine_name": "Aspirin",
  "price": 4.25,
  "stock": 50,
  "expiry_date": "2028-01-31",
  "category_id": 1
}
```

`category_id` is optional and may be `null`.

### Supplier

```json
{
  "supplier_name": "Medco",
  "phone": "+961 1 700 800"
}
```

### Customer

```json
{
  "full_name": "Rami Saad",
  "phone": "+961 70 999 000",
  "email": "rami@gmail.com",
  "city": "Saida"
}
```

Email and city are optional.

### Employee

```json
{
  "full_name": "Ali Hamdan",
  "role": "Pharmacist",
  "salary": 1100
}
```

Role defaults to `Cashier`.

### Order

```json
{
  "customer_id": 1,
  "medicine_id": 1,
  "employee_id": 2,
  "quantity": 2,
  "order_date": "2026-12-05"
}
```

`customer_id` may be omitted or `null` for a walk-in customer.

## 7. Response conventions

### Success

Create/update responses:

```json
{
  "success": true,
  "message": "Medicine created.",
  "data": {}
}
```

List responses:

```json
{
  "success": true,
  "data": [],
  "pagination": {
    "total": 10,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

### Error

```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "details": [
      {
        "field": "price",
        "message": "price must be greater than 0"
      }
    ]
  }
}
```

Frontend handling recommendations:

- `400`: show field-level validation or request errors
- `401`: clear auth state and redirect to login
- `403`: show an access-denied state
- `404`: show a not-found state
- `409`: show duplicate or dependency conflict messages
- `500`: show a generic retryable error

## 8. Important frontend data rules

- PostgreSQL `NUMERIC` values such as `price` and `salary` are returned as strings. Convert them with `Number(...)` only for calculations, and preserve strings in display/input models where appropriate.
- Pagination starts at `page=1`. The default page size is `10`, and the maximum is `100`.
- The API requires integer IDs and positive quantities.
- Dates are `YYYY-MM-DD` strings.
- Create and update forms should send all required fields; update endpoints expect the complete request schema.
- The backend is CORS-configured for `http://localhost:5173` and supports credentials.
- The backend does not currently provide search or filtering parameters. Start with server pagination and add local search or request future API parameters.
- The frontend can cache a category or customer list for select inputs, but should invalidate it after create/update/delete operations.

## 9. Suggested screen structure

### Public pages

- Login
- Registration
- Optional medicine catalogue

### Protected shell

- App navigation
- Current user information
- Logout
- Role-aware menu items

### Dashboard

- Medicine count
- Low-stock medicines
- Expired or near-expiry medicines
- Recent orders
- Registered customer count
- Quick actions based on role

### Main management pages

- Medicines: table, create/edit form, delete confirmation
- Categories: table and create/edit form
- Suppliers: table and create/edit form
- Customers: table and create/edit form
- Employees: table and create/edit form
- Orders: table, order form, customer optional selection
- Users: paginated table for administrators
- Profile: current account details

## 10. Recommended React structure

```text
src/
  api/
    client.ts
    auth.ts
    categories.ts
    medicines.ts
    suppliers.ts
    customers.ts
    employees.ts
    orders.ts
    users.ts
  auth/
    AuthProvider.tsx
    ProtectedRoute.tsx
  components/
    layout/
    forms/
    tables/
    ui/
  pages/
    auth/
    dashboard/
    medicines/
    categories/
    suppliers/
    customers/
    employees/
    orders/
    users/
  types/
  utils/
  App.tsx
  main.tsx
```

## 11. Frontend implementation plan

1. Create a Vite React + TypeScript project on port `5173`.
2. Implement a typed API client with `credentials: "include"`.
3. Add centralized error parsing for the backend response shape.
4. Implement a user session provider using `/api/auth/me`.
5. Add login and registration pages.
6. Create a protected application layout and role-aware navigation.
7. Build reusable pagination, table, form, alert, loading, and delete-confirmation components.
8. Implement categories and medicines first.
9. Implement suppliers and customers.
10. Implement employees and orders.
11. Implement the administrator users page.
12. Add dashboard metrics only after the CRUD pages are stable.
13. Test every role against the backend permission matrix.

## 12. Development checks

- The API and frontend must run together:
  - API: `http://localhost:3000`
  - Frontend: `http://localhost:5173`
- Run the backend with:
  - `npx tsx watch src.ts`
- Swagger documentation:
  - `http://localhost:3000/api-docs`
- Browser fetch and Axios requests must use credential/cookie support.
- A `401` should trigger session refresh or logout, not an infinite retry loop.
- Every mutation should invalidate or refresh affected TanStack Query caches.
- Production CORS and cookie settings will need environment-aware updates, especially if frontend and API use different domains.

## 13. Existing backend priorities before or during frontend development

- Medicine create/update currently accepts JSON numbers only, while order fields now accept numeric strings.
- Swagger and the error handler provide useful frontend contracts.
- The backend has no refresh-token endpoint; frontend session handling is tied to the cookie lifetime.
- The default JWT lifetime is 15 minutes unless `JWT_EXPIRES_IN` is configured.
- Add a search/filter API before implementing large-table server-side search.
- Review the medicine Zod date syntax with Zod 4 if TypeScript diagnostics expose a compatibility warning.

## 14. Database model summary

### Core entities

- `users`
- `categories`
- `medicines`
- `suppliers`
- `medicine_suppliers`
- `customers`
- `employees`
- `orders`

### Relationships

- Customers and employees may optionally link to users.
- Medicines belong to an optional category.
- Suppliers have a many-to-many relationship with medicines.
- Orders reference one medicine and one employee.
- Orders may reference an optional customer.
- Deleting a customer sets its orders' `customer_id` to `null`.
- Deleting an employee with existing orders is restricted.
