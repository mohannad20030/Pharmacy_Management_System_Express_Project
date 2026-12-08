import { lazy, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router';
import { GuestOnly, RequireAuth, RequirePermission } from './auth/ProtectedRoute';
import type { Permission } from './auth/permissions';
import { AppShell } from './components/layout/AppShell';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { NotFoundPage, RouteErrorPage } from './pages/system/SystemPages';

// Pages inside the app are split into their own chunks and load on first visit.
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage'));
const MedicinesPage = lazy(() => import('./pages/medicines/MedicinesPage'));
const CategoriesPage = lazy(() => import('./pages/categories/CategoriesPage'));
const SuppliersPage = lazy(() => import('./pages/suppliers/SuppliersPage'));
const CustomersPage = lazy(() => import('./pages/customers/CustomersPage'));
const EmployeesPage = lazy(() => import('./pages/employees/EmployeesPage'));
const OrdersPage = lazy(() => import('./pages/orders/OrdersPage'));
const OrderFormPage = lazy(() => import('./pages/orders/OrderFormPage'));
const UsersPage = lazy(() => import('./pages/users/UsersPage'));
const ProfilePage = lazy(() => import('./pages/profile/ProfilePage'));

const guarded = (permission: Permission, page: ReactNode) => (
  <RequirePermission permission={permission}>{page}</RequirePermission>
);

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/register', element: <RegisterPage /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppShell />,
            children: [
              { index: true, element: <DashboardPage /> },
              { path: 'medicines', element: guarded('medicines:read', <MedicinesPage />) },
              { path: 'categories', element: guarded('categories:read', <CategoriesPage />) },
              { path: 'suppliers', element: guarded('suppliers:read', <SuppliersPage />) },
              { path: 'customers', element: guarded('customers:read', <CustomersPage />) },
              { path: 'employees', element: guarded('employees:read', <EmployeesPage />) },
              { path: 'orders', element: guarded('orders:read', <OrdersPage />) },
              { path: 'orders/new', element: guarded('orders:create', <OrderFormPage />) },
              { path: 'orders/:orderId/edit', element: guarded('orders:update', <OrderFormPage />) },
              { path: 'users', element: guarded('users:read', <UsersPage />) },
              { path: 'profile', element: <ProfilePage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]);
