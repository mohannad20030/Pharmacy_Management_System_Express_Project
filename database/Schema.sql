--For Testing and running again :)
DROP TABLE IF EXISTS orders, employees, customers,
                     medicine_suppliers, suppliers,
                     analgesics, antibiotics, vitamins,
                     medicines, categories CASCADE;

CREATE TABLE categories (
    category_id   SERIAL PRIMARY KEY,
    category_name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE medicines (
    medicine_id   SERIAL PRIMARY KEY,
    medicine_name VARCHAR(100)  NOT NULL UNIQUE,
    price         NUMERIC(10,2) NOT NULL CHECK (price > 0),
    stock         INTEGER       NOT NULL DEFAULT 0 CHECK (stock >= 0),
    expiry_date   DATE          NOT NULL
);

CREATE TABLE analgesics (
    medicine_id INTEGER PRIMARY KEY REFERENCES medicines(medicine_id) ON DELETE CASCADE,
    category_id INTEGER NOT NULL    REFERENCES categories(category_id),
    is_nsaid    BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE antibiotics (
    medicine_id      INTEGER PRIMARY KEY REFERENCES medicines(medicine_id) ON DELETE CASCADE,
    category_id      INTEGER NOT NULL    REFERENCES categories(category_id),
    antibiotic_class VARCHAR(30) NOT NULL
);

CREATE TABLE vitamins (
    medicine_id  INTEGER PRIMARY KEY REFERENCES medicines(medicine_id) ON DELETE CASCADE,
    category_id  INTEGER NOT NULL    REFERENCES categories(category_id),
    vitamin_type VARCHAR(30) NOT NULL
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
    city        VARCHAR(50)
);

CREATE TABLE employees (
    employee_id SERIAL PRIMARY KEY,
    full_name   VARCHAR(100)  NOT NULL,
    role        VARCHAR(20)   NOT NULL DEFAULT 'Cashier' CHECK (role IN ('Pharmacist', 'Cashier', 'Manager')),
    salary      NUMERIC(10,2) NOT NULL CHECK (salary > 0)
);

CREATE TABLE orders (
    order_id    SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES customers(customer_id) ON DELETE SET NULL,
    medicine_id INTEGER NOT NULL REFERENCES medicines(medicine_id),
    employee_id INTEGER NOT NULL REFERENCES employees(employee_id),
    quantity    INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    order_date  DATE    NOT NULL DEFAULT CURRENT_DATE
);
