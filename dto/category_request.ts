import { z } from 'zod';
import { paginationSchema, searchSchema, sortOrderSchema, sortSchema, yesNoSchema } from './common_request';

// Body for POST /api/categories and PUT /api/categories/:id
export const categorySchema = z.object({
    category_name: z.string({ error: 'category_name is required' })
        .trim()
        .min(2, 'category_name must be at least 2 characters')
        .max(50, 'category_name cannot be longer than 50 characters'),
});

// Query for GET /api/categories
// ?search=pain&has_medicines=true&sort=category_name&order=asc
export const categoryQuerySchema = paginationSchema.extend({
    search: searchSchema,
    has_medicines: yesNoSchema('has_medicines'),
    sort: sortSchema(['category_id', 'category_name'] as const),
    order: sortOrderSchema,
});
