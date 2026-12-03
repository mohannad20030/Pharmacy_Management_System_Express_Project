import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { AppError } from './error_handler';

declare global {
    namespace Express {
        interface Request {
            userId?: number;
        }
    }
}

// Protects a route: only continues if the "session" cookie has a valid JWT
export function authenticate(req: Request, _res: Response, next: NextFunction) {
    const token = req.cookies?.session;
    if (!token) {
        throw new AppError(401, 'Please log in');
    }

    try {
        const secret = process.env.JWT_SECRET!;
        const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
        if (typeof payload === 'string' || !payload.userId) throw new Error('Invalid token');

        req.userId = Number(payload.userId);
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            throw new AppError(401, 'Your session has expired, please log in again');
        }
        throw new AppError(401, 'Invalid session, please log in again');
    }

    next();
}
