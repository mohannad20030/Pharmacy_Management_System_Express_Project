import { z } from 'zod';

// Used when a customer is created or updated.
export const customerSchema = z.object({
    full_name: z.string({ error: 'Full name is required' })
        .trim()
        .min(2, 'Full name must be at least 2 characters')
        .max(100, 'Full name cannot be longer than 100 characters'),
    phone: z.string({ error: 'Phone is required' })
        .trim()
        .min(1, 'Phone is required')
        .max(20, 'Phone cannot be longer than 20 characters'),
    email: z.union([
        z.string().trim().email('Email format is invalid').max(100, 'Email cannot be longer than 100 characters'),
        z.literal(''),
    ]).nullable().optional().transform((email) => email === '' ? null : email),
    
    city: z.string().trim().max(50, 'City cannot be longer than 50 characters').nullable().optional(),
});
