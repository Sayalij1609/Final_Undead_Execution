import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { getLeaderboard, getUserRank } from '../services/leaderboardService';

const router = Router();

router.use(authMiddleware);

// GET /api/leaderboard
router.get('/', (req: Request, res: Response) => {
    const rankings = getLeaderboard();
    const userRank = getUserRank(req.session!.userId);

    res.json({
        rankings,
        userRank,
        totalParticipants: rankings.length,
    });
});

export default router;
