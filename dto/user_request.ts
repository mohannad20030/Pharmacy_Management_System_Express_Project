import { z } from 'zod';
import { paginationSchema, searchSchema, sortOrderSchema, sortSchema } from './common_request';
import { UserRole } from '../enums/user_role';

// Query for GET /api/users
// ?search=mo&role=CASHIER&sort=name&order=asc
export const userQuerySchema = paginationSchema.extend({
    search: searchSchema,                   // matches the name or the email
    role: z.enum(UserRole, { error: 'role must be ADMIN, MANAGER, PHARMACIST, CASHIER or CUSTOMER' }).optional(),
    sort: sortSchema(['id', 'name', 'email', 'role'] as const),
    order: sortOrderSchema,
});
