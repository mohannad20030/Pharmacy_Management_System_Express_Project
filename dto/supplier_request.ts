import { z } from 'zod';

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
