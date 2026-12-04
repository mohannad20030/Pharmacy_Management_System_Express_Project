import { z } from 'zod';
import { emailSchema } from './register_request';

// Body for POST /api/auth/login
export const loginSchema = z.object({
    email: emailSchema,
    password: z.string({ error: 'Password is required' })
        .min(1, 'Password is required'),
});
