import { Request, Response, NextFunction } from 'express';
import { AppError } from '../types';

export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction): void {
    console.error(`[${new Date().toISOString()}] Error:`, {
        path: req.path,
        method: req.method,
        userId: req.session?.userId || 'unknown',
        error: err.message,
        stack: err.stack,
    });

    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            error: err.errorCode,
            message: err.message,
        });
        return;
    }

    // Unexpected errors
    res.status(500).json({
        error: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred. Please try again.',
    });
}
