import { Request, Response, NextFunction } from 'express';

/**
 * Middleware that blocks "admin1" from accessing participant-only routes.
 * Admin users should only be able to view the leaderboard – never access
 * questions, submit answers, or modify progress.
 */
export function adminGuard(req: Request, res: Response, next: NextFunction): void {
    if (req.session?.userId === 'admin1') {
        res.status(403).json({
            error: 'ADMIN_BLOCKED',
            message: 'Admin users cannot access participant resources.',
        });
        return;
    }
    next();
}
