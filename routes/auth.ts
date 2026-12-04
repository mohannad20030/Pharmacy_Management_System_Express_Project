import { Router } from 'express';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { db } from '../config/database';
import { authenticate } from '../middleware/authenticate';
import { AppError } from '../middleware/error_handler';
import { registerSchema } from '../dto/register_request';
import { loginSchema } from '../dto/login_request';

const router = Router();

// How long a login lasts, read from .env (e.g. 15m, 1h, 1d). Falls back to 15 minutes.
const TOKEN_EXPIRES_IN = (process.env.JWT_EXPIRES_IN ?? '15m') as jwt.SignOptions['expiresIn'];

// Settings for the "session" cookie that holds the JWT
const COOKIE_OPTIONS = {
    httpOnly: true,                                  // JavaScript in the browser can't read it
    secure: process.env.NODE_ENV === 'production',   // HTTPS only in production (so Postman works on http://localhost)
    sameSite: 'lax' as const,
};

// POST /api/auth/register
router.post('/register', async (req, res) => {
    const { name, email, password } = registerSchema.parse(req.body ?? {});

    const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
        throw new AppError(409, 'Email is already registered');
    }

    const passwordHash = await argon2.hash(password);
    const result = await db.query(
        'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, role',
        [name, email, passwordHash],
    );

    res.status(201).json({ success: true, message: 'Account created.', data: result.rows[0] });
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
    const { email, password } = loginSchema.parse(req.body ?? {});

    const result = await db.query(
        'SELECT id, name, email, role, password_hash FROM users WHERE email = $1',
        [email],
    );
    const user = result.rows[0];

    // same message for "no such email" and "wrong password", so attackers can't guess emails
    const passwordIsCorrect = user && await argon2.verify(user.password_hash, password);
    if (!passwordIsCorrect) {
        throw new AppError(401, 'Invalid email or password');
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET!, {
        expiresIn: TOKEN_EXPIRES_IN,
        algorithm: 'HS256',
    });

    // make the cookie expire at the same moment as the token
    const { exp } = jwt.decode(token) as { exp: number };
    res.cookie('session', token, { ...COOKIE_OPTIONS, maxAge: exp * 1000 - Date.now() });

    // never send password_hash back
    res.json({ success: true, data: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

// GET /api/auth/me  (must be logged in)
router.get('/me', authenticate, async (req, res) => {
    const result = await db.query('SELECT id, name, email, role FROM users WHERE id = $1', [req.userId]);
    if (!result.rows[0]) {
        throw new AppError(404, 'User not found');
    }

    res.json({ success: true, data: result.rows[0] });
});

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
    res.clearCookie('session', COOKIE_OPTIONS);
    res.json({ success: true, message: 'Logged out.' });
});

export default router;
