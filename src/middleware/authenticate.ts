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
    // storing the incoming requested cookie (session) in token
    const token = req.cookies?.session;
    if (!token) {
        throw new AppError(401, 'Please log in');
    }

    try {
        
        const secret = process.env.JWT_SECRET!;
       // A token has 3 parts separated by dots: header(algorithm used), payload (data), signature (stamp made from the header + payload + your secret)
       //jwt.verify removes the header and payload then it recalculates the signature using your secret and compares its result with the signature that's in the token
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
