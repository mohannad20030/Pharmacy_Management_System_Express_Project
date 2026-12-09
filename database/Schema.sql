--For Testing and running again :)
DROP TABLE IF EXISTS refresh_tokens, users, orders, employees, customers,
                     medicine_suppliers, suppliers,
                     medicines, categories CASCADE;

-- Login accounts for the API (authentication)
CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'CUSTOMER'
                  CHECK (role IN ('ADMIN', 'MANAGER', 'PHARMACIST', 'CASHIER', 'CUSTOMER'))
);

-- Refresh tokens: let a user get a new access token without logging in again.
-- Only a hash of the token is stored. revoked_at is set when the token is used, or on logout.
CREATE TABLE refresh_tokens (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT        NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE categories (
    category_id   SERIAL PRIMARY KEY,
    category_name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE medicines (
    medicine_id   SERIAL PRIMARY KEY,
    medicine_name VARCHAR(100)  NOT NULL UNIQUE,
    price         NUMERIC(10,2) NOT NULL CHECK (price > 0),
    stock         INTEGER       NOT NULL DEFAULT 0 CHECK (stock >= 0),
    expiry_date   DATE          NOT NULL,
    category_id   INTEGER       REFERENCES categories(category_id) ON DELETE SET NULL
);

CREATE TABLE suppliers (
    supplier_id   SERIAL PRIMARY KEY,
    supplier_name VARCHAR(100) NOT NULL UNIQUE,
    phone         VARCHAR(20)  NOT NULL UNIQUE
);

CREATE TABLE medicine_suppliers (
    medicine_id INTEGER REFERENCES medicines(medicine_id) ON DELETE CASCADE,
    supplier_id INTEGER REFERENCES suppliers(supplier_id) ON DELETE CASCADE,
    PRIMARY KEY (medicine_id, supplier_id)
);

CREATE TABLE customers (
    customer_id SERIAL PRIMARY KEY,
    full_name   VARCHAR(100) NOT NULL,
    phone       VARCHAR(20)  NOT NULL UNIQUE,
    email       VARCHAR(100) UNIQUE,
    city        VARCHAR(50),
    user_id     INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL  -- optional login account
);

CREATE TABLE employees (
    employee_id SERIAL PRIMARY KEY,
    full_name   VARCHAR(100)  NOT NULL,
    role        VARCHAR(20)   NOT NULL DEFAULT 'Cashier' CHECK (role IN ('Pharmacist', 'Cashier', 'Manager')),
    salary      NUMERIC(10,2) NOT NULL CHECK (salary > 0),
    user_id     INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL  -- optional login account
);

CREATE TABLE orders (
    order_id    SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES customers(customer_id) ON DELETE SET NULL,
    medicine_id INTEGER NOT NULL REFERENCES medicines(medicine_id),
    employee_id INTEGER NOT NULL REFERENCES employees(employee_id),
    quantity    INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    order_date  DATE    NOT NULL DEFAULT CURRENT_DATE
);
