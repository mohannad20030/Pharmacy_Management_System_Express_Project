import { z } from 'zod';

// Validates ":id" in the URL, e.g. /api/users/5
// z.coerce convert this into a number first, then check it." So "2" becomes 2. Without coerce, Zod would reject "2" because it's a string, not a number.
export const idParamSchema = z.object({
    id: z.coerce.number({ error: 'ID must be a number' })
        .int('ID must be a whole number')
        .positive('ID must be greater than 0'),
});


export const paginationSchema = z.object({
    page: z.coerce.number({ error: 'page must be a number' })
        .int('page must be a whole number')
        .min(1, 'page must be at least 1')
        .default(1),
    limit: z.coerce.number({ error: 'limit must be a number' })
        .int('limit must be a whole number')
        .min(1, 'limit must be at least 1')
        .max(100, 'limit cannot be more than 100')
        .default(10),
});
