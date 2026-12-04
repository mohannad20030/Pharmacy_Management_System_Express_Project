import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { registerSchema, loginSchema } from '../validators/auth_validator';
import { registerUser, loginUser, getUserById } from '../services/auth_service';

// Settings for the "session" cookie that holds the JWT
const COOKIE_OPTIONS = {
    httpOnly: true,                                  // JavaScript in the browser can't read it
    secure: process.env.NODE_ENV === 'production',   // HTTPS only in production (so Postman works on http://localhost)
    sameSite: 'lax' as const,
};

// POST /api/auth/register
export async function register(req: Request, res: Response) {
    const { name, email, password } = registerSchema.parse(req.body ?? {});   // 1. validate
    const user = await registerUser(name, email, password);                     // 2. service
    res.status(201).json({ success: true, message: 'Account created.', data: user });   // 3. respond
}

// POST /api/auth/login
export async function login(req: Request, res: Response) {
    const { email, password } = loginSchema.parse(req.body ?? {});
    const { user, token } = await loginUser(email, password);

    // make the cookie expire at the same moment as the token
    const { exp } = jwt.decode(token) as { exp: number };
    res.cookie('session', token, { ...COOKIE_OPTIONS, maxAge: exp * 1000 - Date.now() });

    res.json({ success: true, data: user });
}

// GET /api/auth/me  (authenticate runs first and sets req.userId)
export async function me(req: Request, res: Response) {
    const user = await getUserById(req.userId!);
    res.json({ success: true, data: user });
}

// POST /api/auth/logout
export function logout(_req: Request, res: Response) {
    res.clearCookie('session', COOKIE_OPTIONS);
    res.json({ success: true, message: 'Logged out.' });
}
