import { Request, Response, NextFunction } from 'express';
import { getSession } from '../services/authService';
import { AppError, ErrorCodes, Session } from '../types';

// Extend Express Request to include session
declare global {
    namespace Express {
        interface Request {
            session?: Session;
        }
    }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({
            error: ErrorCodes.AUTH_SESSION_EXPIRED,
            message: 'No valid session token provided. Please log in.',
        });
        return;
    }

    const token = authHeader.substring(7);
    const session = getSession(token);

    if (!session) {
        res.status(401).json({
            error: ErrorCodes.AUTH_SESSION_EXPIRED,
            message: 'Your session has expired. Please log in again.',
        });
        return;
    }

    if (!session.isActive) {
        res.status(401).json({
            error: ErrorCodes.AUTH_SESSION_EXPIRED,
            message: 'Your session is no longer active.',
        });
        return;
    }

    req.session = session;
    next();
}
