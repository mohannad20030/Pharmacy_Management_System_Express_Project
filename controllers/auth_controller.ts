import type { Request, Response } from 'express';
import argon2 from 'argon2';
import { AppError } from '../middleware/error_handler';
import { registerSchema } from '../dto/register_request';
import { loginSchema } from '../dto/login_request';
import * as authService from '../services/auth_service';

// Reads the request, calls auth_service, sets the cookies and sends the response

// Settings for the "session" cookie that holds the JWT (access token)
const COOKIE_OPTIONS = {
    httpOnly: true,                                  // JavaScript in the browser can't read it
    secure: process.env.NODE_ENV === 'production',   // HTTPS only in production (so Postman works on http://localhost)
    sameSite: 'lax' as const,
};

// The refresh cookie is only sent to /api/auth/... (refresh and logout), not with every request
const REFRESH_COOKIE_OPTIONS = { ...COOKIE_OPTIONS, path: '/api/auth' };

// Puts a new access token in the "session" cookie and a new refresh token in the "refresh" cookie
async function sendTokens(res: Response, userId: number) {
    const access = authService.createAccessToken(userId);          // short (JWT_EXPIRES_IN)
    const refresh = await authService.createRefreshToken(userId);  // long (REFRESH_TOKEN_EXPIRES_DAYS)

    res.cookie('session', access.token, { ...COOKIE_OPTIONS, maxAge: access.maxAge });
    res.cookie('refresh', refresh.token, { ...REFRESH_COOKIE_OPTIONS, maxAge: refresh.maxAge });
}

function clearTokens(res: Response) {
    res.clearCookie('session', COOKIE_OPTIONS);
    res.clearCookie('refresh', REFRESH_COOKIE_OPTIONS);
}

// POST /api/auth/register
export async function register(req: Request, res: Response) {
    const { name, email, password } = registerSchema.parse(req.body ?? {});

    if (await authService.findUserByEmail(email)) {
        throw new AppError(409, 'Email is already registered');
    }

    const passwordHash = await argon2.hash(password);
    const user = await authService.createUser(name, email, passwordHash);

    res.status(201).json({ success: true, message: 'Account created.', data: user });
}

// POST /api/auth/login
export async function login(req: Request, res: Response) {
    const { email, password } = loginSchema.parse(req.body ?? {});
    const user = await authService.findUserByEmail(email);

    // same message for "no such email" and "wrong password", so attackers can't guess emails
    const passwordIsCorrect = user && await argon2.verify(user.password_hash, password);
    if (!passwordIsCorrect) {
        throw new AppError(401, 'Invalid email or password');
    }

    await sendTokens(res, user.id);

    // never send password_hash back
    res.json({ success: true, data: { id: user.id, name: user.name, email: user.email, role: user.role } });
}

// POST /api/auth/refresh  → a new access token (and a new refresh token), without the password
export async function refresh(req: Request, res: Response) {
    const token = req.cookies?.refresh;
    if (!token) {
        throw new AppError(401, 'Please log in');
    }

    const userId = await authService.useRefreshToken(token);
    if (!userId) {
        clearTokens(res);
        throw new AppError(401, 'Your session has expired, please log in again');
    }

    const user = await authService.findUserById(userId);
    if (!user) {
        clearTokens(res);
        throw new AppError(401, 'Please log in');
    }

    // rotation: a new access token AND a new refresh token (the old refresh token is now revoked)
    await sendTokens(res, user.id);

    res.json({ success: true, data: user });
}

// GET /api/auth/me  (must be logged in)
export async function me(req: Request, res: Response) {
    const user = await authService.findUserById(req.userId!);
    if (!user) {
        throw new AppError(404, 'User not found');
    }

    res.json({ success: true, data: user });
}

// POST /api/auth/logout
export async function logout(req: Request, res: Response) {
    // revoke the refresh token in the database, so it can't create new access tokens anymore
    const token = req.cookies?.refresh;
    if (token) {
        await authService.revokeRefreshToken(token);
    }

    clearTokens(res);
    res.json({ success: true, message: 'Logged out.' });
}
