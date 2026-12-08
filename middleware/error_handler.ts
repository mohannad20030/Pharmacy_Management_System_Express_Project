import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';


// Example: throw new AppError(404, 'Medicine not found');
export class AppError extends Error {
    statusCode: number;
    details?: unknown;

    constructor(statusCode: number, message: string, details?: unknown) {
        super(message);
        this.statusCode = statusCode;
        this.details = details;
    }
}

// Postgres errors have a 5-character "code", e.g. 23505
type PgError = { code: string; detail?: string };

function isPgError(err: unknown): err is PgError {
    return typeof err === 'object' && err !== null && 'code' in err
        && typeof (err as PgError).code === 'string'
        && /^[0-9A-Z]{5}$/.test((err as PgError).code);
}

// Runs when no route matched the URL
export function notFound(req: Request, _res: Response, next: NextFunction) {
    next(new AppError(404, `Route ${req.method} ${req.originalUrl} not found`));
}

// Catches every error thrown anywhere in the app
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
    let status = 500;
    let message = 'Something went wrong';
    let details: unknown;

    if (err instanceof AppError) {
        // errors we threw ourselves
        status = err.statusCode;
        message = err.message;
        details = err.details;

    } else if (err instanceof ZodError) {
        // validation errors (used from Step 3 on)
        status = 400;
        message = 'Validation failed';
        details = err.issues.map(issue => ({
            field: issue.path.join('.'),
            message: issue.message,
        }));

    } else if ((err as { type?: string } | null)?.type === 'entity.parse.failed') {
        // the request body is broken JSON
        status = 400;
        message = 'Invalid JSON in request body';

    } else if (isPgError(err)) {
        // database errors -> proper status codes
        details = err.detail;
        switch (err.code) {
            case '23505': // unique_violation
                status = 409; 
                message = 'A record with this value already exists'; 
                break;
            case '23503': // foreign_key_violation
                if (err.detail?.includes('is still referenced')) {
                    status = 409; message = 'This record is used by other records and cannot be deleted';
                } else {
                    status = 400; message = 'A referenced record does not exist';
                }
                break;
            case '23502': // not_null_violation
                status = 400; message = 'A required field is missing'; break;
            case '23514': // check_violation
                status = 400; message = 'A value breaks a database rule'; break;
            case '22P02': case '22007': case '22008': case '22001': // bad format / too long
                status = 400; message = 'A value has the wrong format or is too long'; break;
        }
    }

    if (status === 500) console.error(err);   // log unexpected errors in the terminal

    res.status(status).json({
        success: false,
        error: { message, ...(details ? { details } : {}) },
    });
}
