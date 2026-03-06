import { Router, Request, Response } from 'express';
import { login, logout } from '../services/authService';
import { initProgress } from '../services/progressService';
import { initUserOnLeaderboard } from '../services/leaderboardService';

const router = Router();

// POST /api/auth/login
router.post('/login', (req: Request, res: Response) => {
    const { teamId, password } = req.body;

    if (!teamId || typeof teamId !== 'string' || !password || typeof password !== 'string') {
        res.status(400).json({
            error: 'ASSESS_003',
            message: 'Team ID and Password are required.',
        });
        return;
    }

    try {
        const session = login(teamId.trim(), password);
        initProgress(session.userId);
        initUserOnLeaderboard(session.userId);

        res.json({
            sessionToken: session.sessionToken,
            userId: session.userId,
            isAdmin: session.userId === 'admin1',
            expiresAt: session.expiresAt.toISOString(),
        });
    } catch (err: any) {
        res.status(err.statusCode || 500).json({
            error: err.errorCode || 'INTERNAL_ERROR',
            message: err.message,
        });
    }
});

// POST /api/auth/logout
router.post('/logout', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.json({ success: false });
        return;
    }

    const token = authHeader.substring(7);
    const success = logout(token);
    res.json({ success });
});

export default router;
