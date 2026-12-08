// Record shapes exactly as the API returns them (routes/*.ts SELECT columns).
// NUMERIC columns (price, salary) arrive as strings; DATE columns arrive as 'YYYY-MM-DD'.

export const USER_ROLES = ['ADMIN', 'MANAGER', 'PHARMACIST', 'CASHIER', 'CUSTOMER'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface Category {
  category_id: number;
  category_name: string;
}

export interface Medicine {
  medicine_id: number;
  medicine_name: string;
  price: string;
  stock: number;
  expiry_date: string;
  category_id: number | null;
}

export interface Supplier {
  supplier_id: number;
  supplier_name: string;
  phone: string;
}

export interface Customer {
  customer_id: number;
  full_name: string;
  phone: string;
  email: string | null;
  city: string | null;
}

export const EMPLOYEE_ROLES = ['Pharmacist', 'Cashier', 'Manager'] as const;
export type EmployeeRole = (typeof EMPLOYEE_ROLES)[number];

export interface Employee {
  employee_id: number;
  full_name: string;
  role: EmployeeRole;
  salary: string;
}

export interface Order {
  order_id: number;
  customer_id: number | null;
  medicine_id: number;
  employee_id: number;
  quantity: number;
  order_date: string;
}

// ---------- Request bodies (dto/*_request.ts) ----------

export interface CategoryInput {
  category_name: string;
}

export interface MedicineInput {
  medicine_name: string;
  price: number;
  stock: number;
  expiry_date: string;
  category_id: number | null;
}

export interface SupplierInput {
  supplier_name: string;
  phone: string;
}

export interface CustomerInput {
  full_name: string;
  phone: string;
  email: string | null;
  city: string | null;
}

export interface EmployeeInput {
  full_name: string;
  role: EmployeeRole;
  salary: number;
}

export interface OrderInput {
  customer_id: number | null;
  medicine_id: number;
  employee_id: number;
  quantity: number;
  order_date: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}
