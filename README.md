# 💊 Pharmacy Management System API

A RESTful backend for managing a pharmacy: medicines, categories, suppliers, customers, employees and orders, with secure login and role-based permissions.

Built with **Node.js, Express, TypeScript and PostgreSQL** as an Express.js mini project.

---

## 📖 Project description

This API is the backend of a pharmacy management system. It lets pharmacy staff:

- 💊 manage **medicines** (price, stock, expiry date, category)
- 🗂️ organize medicines into **categories**
- 🚚 keep track of **suppliers**
- 🧑‍🤝‍🧑 store **customers** (including walk-in customers with no account)
- 👩‍⚕️ manage **employees** (pharmacists, cashiers, managers)
- 🧾 record **orders** (which customer bought which medicine, from which employee)

Every route is protected with **JWT authentication** stored in an **HttpOnly cookie**, and every action is checked against a **role-based permission table (RBAC)**.

The database design comes from our earlier SQL project (Pharmacy Management System) and was extended with a `users` table for authentication.

---

## ✨ Features

- 🔐 **Authentication**: register, login, logout and current user, with hashed passwords (argon2) and JWT in an HttpOnly cookie
- 👥 **Role-Based Access Control**: 5 roles, 25 permissions, one `authorize()` middleware
- 📦 **Full CRUD** for 6 entities, all under `/api/...`
- 📄 **Pagination** on every "get all" endpoint (`?page=&limit=`)
- ✅ **Validation** of bodies, route parameters and query parameters with **Zod**
- ⚠️ **Central error handling** with one consistent JSON error format
- 📚 **Swagger documentation** at `/api-docs`, with "Try it out" for every endpoint
- 🐳 **Docker** database that sets itself up with the schema and sample data

---

## 🛠️ Technologies used

| | Technology | Used for |
|---|---|---|
| 🟢 | **Node.js** | runtime |
| 🚂 | **Express 5** | web framework |
| 🔷 | **TypeScript** (run with `tsx`) | typed JavaScript |
| 🐘 | **PostgreSQL 16** | database |
| 🐳 | **Docker Compose** | runs the database |
| 🔑 | **jsonwebtoken** | JWT tokens |
| 🧂 | **argon2** | password hashing |
| 🛡️ | **Zod** | request validation |
| 🍪 | **cookie-parser**, **cors** | cookies and the frontend connection |
| 📚 | **swagger-ui-express** | API documentation page |
| ⚙️ | **dotenv** | environment variables |

---

## 📁 Project structure

```
Pharmacy_DB_Backend/
├── 📄 src.ts                 # app entry point: middleware, routes, error handler
├── ⚙️ config/
│   └── database.ts           # PostgreSQL connection pool
├── 🐘 database/
│   ├── Schema.sql            # tables, keys and constraints
│   └── Data.sql              # sample data
├── 🛡️ dto/                   # Zod validation rules for each request
├── 🏷️ enums/
│   ├── user_role.ts          # the 5 roles
│   └── permissions.ts        # the RBAC table (role -> permissions)
├── 🚧 middleware/
│   ├── authenticate.ts       # checks the JWT cookie
│   ├── authorize.ts          # checks the role's permissions
│   └── error_handler.ts      # central error handling
├── 🛣️ routes/                # one file per resource (auth, users, medicines, ...)
├── 📚 docs/
│   └── swagger.ts            # OpenAPI description for /api-docs
├── 📮 postman/               # Postman collection (sample requests with tests)
├── 🗺️ ERD Pharmacy DBMS.png  # database diagram
├── 🧪 Pharmacy API Postman Tests.txt  # full list of manual tests
├── 🐳 docker-compose.yml
├── 🔒 .env.example
└── 📦 package.json
```

---

## 🚀 Setup instructions

### 1️⃣ Requirements
- [Node.js](https://nodejs.org/) 20 or newer
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (running)
- Git

### 2️⃣ Clone and install
```bash
git clone https://github.com/mohannad20030/Pharmacy_Management_System_Express_Project.git
cd Pharmacy_Management_System_Express_Project
npm install
```

### 3️⃣ Environment variables
Copy `.env.example` to a new file named `.env`:
```bash
cp .env.example .env
```
Then open `.env` and set your own `JWT_SECRET` (a long random string):
```env
DATABASE_URL=postgres://mohannad:12wqasxz@localhost:5433/pharmacy_db
JWT_SECRET=replace-with-a-long-random-string
JWT_EXPIRES_IN=15m
```

💡 Generate a secret with:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> ⚠️ `.env` is in `.gitignore` and must never be pushed to GitHub.

---

## 🐘 Database setup

The database runs in Docker and **sets itself up automatically**.

```bash
docker compose up -d
```

On the first start, Docker creates the `pharmacy_db` database and runs:
1. `database/Schema.sql`: creates the 8 tables
2. `database/Data.sql`: inserts the sample data

✅ Check that it worked (you should see 8 tables):
```bash
docker compose exec db psql -U mohannad -d pharmacy_db -c "\dt"
```

### 🗃️ Tables
| Table | Description |
|---|---|
| `users` | login accounts (name, email, hashed password, role) |
| `categories` | medicine categories |
| `medicines` | medicines with price, stock, expiry date and category |
| `suppliers` | medicine suppliers |
| `medicine_suppliers` | which supplier provides which medicine (many-to-many) |
| `customers` | customers, optionally linked to a user account |
| `employees` | staff with a role and salary, optionally linked to a user account |
| `orders` | sales: customer (optional), medicine, employee, quantity, date |

### 🗺️ ERD

![ERD](ERD%20Pharmacy%20DBMS.png)

You can also [view the diagram on drawDB](https://www.drawdb.app/editor/diagrams/3269dd9c-0446-4d66-bc6b-daeaca7bcbc8)

### 🔄 Reset the database
Deletes all data and reloads the schema and sample data:
```bash
docker compose down -v
docker compose up -d
```

---

## ▶️ Running the server

```bash
npx tsx watch src.ts
```

The API runs at **http://localhost:3000** and restarts automatically when you save a file.

---

## 📚 API documentation (Swagger)

Open **http://localhost:3000/api-docs** in your browser.

- 📋 every endpoint, grouped by resource, with its body, parameters and responses
- 🔒 a lock icon on endpoints that need a login
- 👥 the roles allowed to use each endpoint
- ▶️ **Try it out** to send real requests

💡 To log in on the page: open **POST /api/auth/login** → **Try it out** → send your email and password. The browser keeps the cookie, so the locked endpoints then work.

---

## 🔗 API endpoints

Base URL: `http://localhost:3000`

### 🔐 Auth
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/auth/register` | create an account | 🌍 public |
| `POST` | `/api/auth/login` | log in (sets the `session` cookie) | 🌍 public |
| `GET` | `/api/auth/me` | get the logged-in user | 🔒 logged in |
| `POST` | `/api/auth/logout` | log out (clears the cookie) | 🌍 public |

### 👤 Users
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/users` | list users (paginated) | ADMIN |
| `GET` | `/api/users/:id` | get one user | the user themself, or ADMIN |

### 📦 Resources
Each resource has the same 5 endpoints:

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/<resource>?page=1&limit=10` | list (paginated) |
| `GET` | `/api/<resource>/:id` | get one |
| `POST` | `/api/<resource>` | create |
| `PUT` | `/api/<resource>/:id` | update (send all fields) |
| `DELETE` | `/api/<resource>/:id` | delete |

| Resource | Endpoint | Body fields (POST / PUT) |
|---|---|---|
| 🗂️ Categories | `/api/categories` | `category_name` |
| 💊 Medicines | `/api/medicines` | `medicine_name`, `price`, `stock`, `expiry_date`, `category_id`? |
| 🚚 Suppliers | `/api/suppliers` | `supplier_name`, `phone` |
| 🧑‍🤝‍🧑 Customers | `/api/customers` | `full_name`, `phone`, `email`?, `city`? |
| 👩‍⚕️ Employees | `/api/employees` | `full_name`, `role`?, `salary` |
| 🧾 Orders | `/api/orders` | `customer_id`?, `medicine_id`, `employee_id`, `quantity`, `order_date` |

`?` = optional. **36 endpoints in total.**

### 📝 Example
```http
POST /api/medicines
Content-Type: application/json

{
  "medicine_name": "Aspirin",
  "price": 4.25,
  "stock": 50,
  "expiry_date": "2028-01-31",
  "category_id": 1
}
```
```json
{
  "success": true,
  "message": "Medicine created.",
  "data": {
    "medicine_id": 11,
    "medicine_name": "Aspirin",
    "price": "4.25",
    "stock": 50,
    "expiry_date": "2028-01-31",
    "category_id": 1
  }
}
```

---

## 🔐 Authentication explanation

1. 📝 **Register**: `POST /api/auth/register` validates the name, email and password, checks that the email is not taken (`409` if it is), hashes the password with **argon2**, and saves the user with the default role `CUSTOMER`. The password is never stored or returned in plain text.

2. 🔑 **Login**: `POST /api/auth/login` finds the user by email and checks the password against the stored hash. A wrong email and a wrong password give the **same** `401` message, so nobody can guess which emails exist.

3. 🍪 **Token in a cookie**: on success, the server creates a **JWT** containing the user's id, signed with `JWT_SECRET` and expiring after `JWT_EXPIRES_IN` (15 minutes by default). It's stored in an **HttpOnly** cookie called `session`:
   - `httpOnly`: JavaScript in the browser can't read it (protects against XSS)
   - `sameSite: 'lax'`: other websites can't send it in hidden requests (protects against CSRF)
   - `secure` in production: only sent over HTTPS

4. 🚧 **Protected routes**: the `authenticate` middleware reads the cookie and verifies the JWT on every request:
   - no cookie → `401 Please log in`
   - expired token → `401 Your session has expired, please log in again`
   - fake or edited token → `401 Invalid session, please log in again`
   - valid → `req.userId` is set and the request continues

5. 👥 **Permissions**: the `authorize('permission')` middleware then checks the user's role (see below). Not allowed → `403`.

6. 🚪 **Logout**: `POST /api/auth/logout` clears the cookie.

---

## 👥 Roles and permissions (RBAC)

New accounts are `CUSTOMER`. Roles are defined in `enums/user_role.ts`, and the permission table in `enums/permissions.ts`.

| Permission | 👑 ADMIN | 🧑‍💼 MANAGER | 👩‍⚕️ PHARMACIST | 💵 CASHIER | 🧑 CUSTOMER |
|---|:---:|:---:|:---:|:---:|:---:|
| Read categories and medicines | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create / update categories and medicines | ✅ | ✅ | ✅ | ❌ | ❌ |
| Delete categories and medicines | ✅ | ✅ | ❌ | ❌ | ❌ |
| Read suppliers | ✅ | ✅ | ✅ | ❌ | ❌ |
| Create / update / delete suppliers | ✅ | ✅ | ❌ | ❌ | ❌ |
| Read / create / update customers | ✅ | ✅ | ✅ | ✅ | ❌ |
| Delete customers | ✅ | ✅ | ❌ | ❌ | ❌ |
| Employees (all actions) | ✅ | ✅ | ❌ | ❌ | ❌ |
| Read / create orders | ✅ | ✅ | ✅ | ✅ | ❌ |
| Update / delete orders | ✅ | ✅ | ❌ | ❌ | ❌ |
| List users | ✅ | ❌ | ❌ | ❌ | ❌ |

Every route uses it like this:
```ts
router.post('/', authenticate, authorize('medicines:create'), async (req, res) => { ... });
```

A denied request returns:
```json
{ "success": false, "error": { "message": "Access denied", "details": { "role": "CASHIER", "required": "orders:delete" } } }
```

🛠️ Change a user's role (for testing):
```bash
docker compose exec db psql -U mohannad -d pharmacy_db -c "UPDATE users SET role='ADMIN' WHERE email='you@example.com'"
```
Valid roles: `ADMIN`, `MANAGER`, `PHARMACIST`, `CASHIER`, `CUSTOMER`. The change applies on the next request.

---

## 📄 Pagination

Every "get all" endpoint accepts:

| Query | Default | Rules |
|---|---|---|
| `page` | `1` | whole number ≥ 1 |
| `limit` | `10` | whole number between 1 and 100 |

```http
GET /api/medicines?page=2&limit=3
```
```json
{
  "success": true,
  "data": [ { "medicine_id": 4, "...": "..." }, { "medicine_id": 5 }, { "medicine_id": 6 } ],
  "pagination": { "total": 10, "page": 2, "limit": 3, "totalPages": 4 }
}
```

---

## ✅ Validation

All incoming data is validated with **Zod** (`dto/` folder) **before** touching the database:
- 📥 **request bodies**: required fields, data types, formats (email, `YYYY-MM-DD` dates), min/max lengths and values
- 🔢 **route parameters**: `:id` must be a whole number greater than 0
- 🔎 **query parameters**: `page` and `limit`

Invalid data returns `400` with a list of the fields that failed:
```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "details": [ { "field": "price", "message": "price must be greater than 0" } ]
  }
}
```

---

## ⚠️ Error handling

All errors go through one central middleware (`middleware/error_handler.ts`) and use the same format:
```json
{ "success": false, "error": { "message": "...", "details": "..." } }
```

| Code | Meaning | Example |
|---|---|---|
| `200` | ✅ OK | read, update or delete worked |
| `201` | 🆕 Created | new record saved |
| `400` | ❌ Bad request | validation failed, or a referenced id doesn't exist |
| `401` | 🔒 Unauthorized | not logged in, wrong credentials, expired session |
| `403` | 🚫 Forbidden | your role doesn't have this permission |
| `404` | 🔍 Not found | no record with that id, or unknown URL |
| `409` | ⚔️ Conflict | duplicate value, or a record still used by others |
| `500` | 💥 Server error | unexpected error (logged in the terminal) |

Database errors are translated automatically, for example:
- duplicate email or medicine name → `409`
- `medicine_id: 99` in an order → `400 A referenced record does not exist`
- deleting a medicine that has orders → `409`

---

## 🧪 Testing

### 📮 Postman collection
The file `postman/Pharmacy_API.postman_collection.json` has **27 sample requests with 34 automatic checks**: auth and access checks, then get all / create / delete for every table.

1. Start the database and the server:
   ```bash
   docker compose up -d
   npx tsx watch src.ts
   ```
2. In Postman, press **Ctrl+O** (Import) and choose the collection file.
3. **First time only:** open folder **2. Login as admin**, send **Register the admin account**, then make that account an ADMIN:
   ```bash
   docker compose exec db psql -U mohannad -d pharmacy_db -c "UPDATE users SET role='ADMIN' WHERE email='mo@test.com'"
   ```
4. Click the collection → **Run** → **Start run**. All checks should pass ✅

Each table folder creates a record and deletes it again, so the collection can be run many times. Postman keeps the login cookie automatically.

### 📝 Manual tests
`Pharmacy API Postman Tests.txt` lists every endpoint with the body to send and the expected result (89 tests), including error and permission cases.

### 📚 Swagger
Use **Try it out** at http://localhost:3000/api-docs.

💡 Start each test session from a clean database:
```bash
docker compose down -v
docker compose up -d
npx tsx src.ts
```

---

## 👨‍💻 Team

| Member | Main contributions |
|---|---|
| **Mohannad Kaddoura** | database, auth, categories, medicines, orders, Swagger, RBAC |
| **Hassan Abo Naaj** | ERD, suppliers, customers, employees |

---

<p align="center">Made with 💊 and ☕ for The Digital Hub</p>
