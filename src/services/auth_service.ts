import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { db } from '../config/database';
import { AppError } from '../middleware/error_handler';

// How long a login lasts, read from .env (e.g. 15m, 1h, 1d). Falls back to 15 minutes.
const TOKEN_EXPIRES_IN = (process.env.JWT_EXPIRES_IN ?? '15m') as jwt.SignOptions['expiresIn'];

// Creates a new user account and returns it (without the password)
export async function registerUser(name: string, email: string, password: string) {
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
        throw new AppError(409, 'Email is already registered');
    }

    const passwordHash = await argon2.hash(password);
    const result = await db.query(
        'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, role',
        [name, email, passwordHash],
    );

    return result.rows[0];
}

// Checks email + password, and returns the user and a new JWT token
export async function loginUser(email: string, password: string) {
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

    // return the user WITHOUT password_hash
    return {
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        token,
    };
}

// Returns one user by id (without the password), or throws 404
export async function getUserById(id: number) {
    const result = await db.query('SELECT id, name, email, role FROM users WHERE id = $1', [id]);
    if (!result.rows[0]) {
        throw new AppError(404, 'User not found');
    }

    return result.rows[0];
}
