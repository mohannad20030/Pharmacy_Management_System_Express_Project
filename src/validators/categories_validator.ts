import { z } from 'zod';

// Body for POST /api/categories and PUT /api/categories/:id
export const categorySchema = z.object({
    category_name: z.string({ error: 'category_name is required' })
        .trim()
        .min(2, 'category_name must be at least 2 characters')
        .max(50, 'category_name cannot be longer than 50 characters'),
});
