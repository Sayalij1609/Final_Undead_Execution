import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { adminGuard } from '../middleware/adminGuard';
import { getProgress } from '../services/progressService';

const router = Router();

router.use(authMiddleware);
router.use(adminGuard);

// GET /api/progress
router.get('/', (req: Request, res: Response) => {
    const progress = getProgress(req.session!.userId);
    if (!progress) {
        res.status(404).json({
            error: 'PROGRESS_001',
            message: 'User progress not found.',
        });
        return;
    }
    res.json(progress);
});

export default router;

