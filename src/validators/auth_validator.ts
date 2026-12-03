import { z } from 'zod';

const email = z.string({ error: 'Email is required' })
    .trim()
    .toLowerCase()
    .max(255, 'Email cannot be longer than 255 characters')
    .email('Email format is invalid');

// POST /api/auth/register
export const registerSchema = z.object({
    name: z.string({ error: 'Name is required' })
        .trim()
        .min(2, 'Name must be at least 2 characters')
        .max(100, 'Name cannot be longer than 100 characters'),
    email,
    password: z.string({ error: 'Password is required' })
        .min(8, 'Password must be at least 8 characters')
        .max(100, 'Password cannot be longer than 100 characters'),
});

// POST /api/auth/login
export const loginSchema = z.object({
    email,
    password: z.string({ error: 'Password is required' })
        .min(1, 'Password is required'),
});
