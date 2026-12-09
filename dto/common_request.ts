import { z } from 'zod';

// z.coerce convert this into a number first. So "2" becomes 2. Without coerce, Zod would reject "2" because it's a string, not a number.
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


// ---------- search, filter and sort (used by every "get all" route) ----------

// ?search=pan  → matches any part of the text, upper or lower case
export const searchSchema = z.string()
    .trim()
    .min(1, 'search cannot be empty')
    .max(100, 'search cannot be longer than 100 characters')
    .optional();

// ?order=asc or ?order=desc  → direction of the sort
export const sortOrderSchema = z.enum(['asc', 'desc'], { error: "order must be 'asc' or 'desc'" })
    .default('asc');

// ?in_stock=true / ?in_stock=false  → a yes/no filter

export const yesNoSchema = (name: string) =>
    z.enum(['true', 'false'], { error: `${name} must be 'true' or 'false'` })
        .optional();

// ?sort=price  → only columns from the list are allowed (column names can't use $1 placeholders)
export const sortSchema = <T extends readonly [string, ...string[]]>(columns: T) =>
    z.enum(columns, { error: `sort must be one of: ${columns.join(', ')}` })
.default(columns[0]);
