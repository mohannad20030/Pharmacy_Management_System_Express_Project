import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { db } from '../config/database';

// Database and token work for login, register and refresh tokens (no req, no res, no cookies)

// How long an access token lasts, read from .env (e.g. 15m, 1h, 1d). Falls back to 15 minutes.
const TOKEN_EXPIRES_IN = (process.env.JWT_EXPIRES_IN ?? '15m') as jwt.SignOptions['expiresIn'];

// How many days a refresh token lasts, read from .env. Falls back to 7 days.
const days = Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS);
const REFRESH_TOKEN_DAYS = Number.isFinite(days) && days > 0 ? days : 7;

// Only the hash of a refresh token is saved in the database, so a leaked database can't be used to log in
const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');

// ---------- users ----------

// The user WITH password_hash (only used to check the password at login)
export async function findUserByEmail(email: string) {
    const result = await db.query(
        'SELECT id, name, email, role, password_hash FROM users WHERE email = $1',
        [email],
    );
    return result.rows[0];
}

// The user without password_hash, or undefined
export async function findUserById(id: number) {
    const result = await db.query('SELECT id, name, email, role FROM users WHERE id = $1', [id]);
    return result.rows[0];
}

// Saves a new account (role CUSTOMER by default) and returns it without the password
export async function createUser(name: string, email: string, passwordHash: string) {
    const result = await db.query(
        'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, role',
        [name, email, passwordHash],
    );
    return result.rows[0];
}

// ---------- access token (JWT) ----------

// A new signed JWT, and how long until it expires (for the cookie's maxAge)
export function createAccessToken(userId: number) {
    const token = jwt.sign({ userId }, process.env.JWT_SECRET!, {
        expiresIn: TOKEN_EXPIRES_IN,
        algorithm: 'HS256',
    });

    // make the cookie expire at the same moment as the token
    const { exp } = jwt.decode(token) as { exp: number };
    return { token, maxAge: exp * 1000 - Date.now() };
}

// ---------- refresh token ----------

// A new refresh token: 96 random characters. Only its hash is saved.
export async function createRefreshToken(userId: number) {
    const token = crypto.randomBytes(48).toString('hex');
    const maxAge = REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000;

    // clean up this user's old expired tokens, then save the new one
    await db.query('DELETE FROM refresh_tokens WHERE user_id = $1 AND expires_at < NOW()', [userId]);
    await db.query(
        'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
        [userId, hashToken(token), new Date(Date.now() + maxAge)],
    );

    return { token, maxAge };
}

// Uses a refresh token ONCE. Returns its user id, or null if it's not valid.
export async function useRefreshToken(token: string): Promise<number | null> {
    // Mark it as revoked and get its user, but only if it's still valid.
    // Doing both in one UPDATE means the same token can never be used twice.
    const used = await db.query(
        `UPDATE refresh_tokens SET revoked_at = NOW()
         WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > NOW()
         RETURNING user_id`,
        [hashToken(token)],
    );
    if (used.rows[0]) return used.rows[0].user_id;

    // An already-used token came back: someone may have stolen it, so end all of this user's sessions
    const reused = await db.query(
        'SELECT user_id FROM refresh_tokens WHERE token_hash = $1 AND revoked_at IS NOT NULL',
        [hashToken(token)],
    );
    if (reused.rows[0]) {
        await db.query(
            'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
            [reused.rows[0].user_id],
        );
    }
    return null;
}

// Logout: the refresh token can't create new access tokens anymore
export async function revokeRefreshToken(token: string) {
    await db.query(
        'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL',
        [hashToken(token)],
    );
}
