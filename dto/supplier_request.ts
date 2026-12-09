import { z } from 'zod';
import { paginationSchema, searchSchema, sortOrderSchema, sortSchema } from './common_request';

// Used when a supplier is created or updated.
export const supplierSchema = z.object({
    supplier_name: z.string({ error: 'Supplier name is required' })
        .trim()
        .min(2, 'Supplier name must be at least 2 characters')
        .max(100, 'Supplier name cannot be longer than 100 characters'),
    phone: z.string({ error: 'Phone is required' })
        .trim()
        .min(1, 'Phone is required')
        .max(20, 'Phone cannot be longer than 20 characters'),
});

// Query for GET /api/suppliers
// ?search=med&medicine_id=3&sort=supplier_name&order=desc
export const supplierQuerySchema = paginationSchema.extend({
    search: searchSchema,
    medicine_id: z.coerce.number({ error: 'medicine_id must be a number' })
        .int('medicine_id must be a whole number')
        .positive('medicine_id must be greater than 0')
        .optional(),
    sort: sortSchema(['supplier_id', 'supplier_name'] as const),
    order: sortOrderSchema,
});
