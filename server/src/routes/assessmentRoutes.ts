import { Router, Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../middleware/authMiddleware';
import { adminGuard } from '../middleware/adminGuard';
import {
    getTaskInfo,
    acknowledgeTaskInfo,
    getMCQQuestions,
    submitMCQAnswer,
    getDebuggingChallenges,
    submitDebuggingSolution,
    runDebuggingCode,
    getDebuggingHistory,
    getCodingProblems,
    submitCodingSolution,
    runCodingCode,
    getCodingHistory,
    setAssessmentSection,
} from '../services/assessmentService';
import { recordViolation } from '../services/leaderboardService';
import { AssessmentSection, AppError, ProgrammingLanguage } from '../types';
import { broadcastLeaderboardUpdate } from '../index';

const router = Router();

// All routes require auth
router.use(authMiddleware);

// Block admin users from ALL assessment routes
router.use(adminGuard);

// GET /api/assessment/task-info
router.get('/task-info', (req: Request, res: Response) => {
    const taskInfo = getTaskInfo();
    res.json(taskInfo);
});

// POST /api/assessment/acknowledge
router.post('/acknowledge', (req: Request, res: Response, next: NextFunction) => {
    try {
        acknowledgeTaskInfo(req.session!);
        res.json({ success: true, nextSection: AssessmentSection.MCQ });
    } catch (err) {
        next(err);
    }
});

// POST /api/assessment/set-section
router.post('/set-section', (req: Request, res: Response, next: NextFunction) => {
    try {
        const { section } = req.body;
        if (!section || !Object.values(AssessmentSection).includes(section)) {
            throw new AppError(400, 'ASSESS_003', 'Invalid section provided.');
        }
        setAssessmentSection(req.session!, section as AssessmentSection);
        res.json({ success: true, currentSection: section });
    } catch (err) {
        next(err);
    }
});

// GET /api/assessment/mcq
router.get('/mcq', (req: Request, res: Response, next: NextFunction) => {
    try {
        const data = getMCQQuestions(req.session!);
        res.json(data);
    } catch (err) {
        next(err);
    }
});

// POST /api/assessment/mcq/submit
router.post('/mcq/submit', (req: Request, res: Response, next: NextFunction) => {
    try {
        const { questionId, answerId } = req.body;
        if (!questionId || !answerId) {
            throw new AppError(400, 'ASSESS_003', 'questionId and answerId are required.');
        }
        const result = submitMCQAnswer(req.session!, questionId, answerId);
        res.json(result);

        // Broadcast updated leaderboard to all connected clients in real-time
        broadcastLeaderboardUpdate();
    } catch (err) {
        next(err);
    }
});

// GET /api/assessment/debugging
router.get('/debugging', (req: Request, res: Response, next: NextFunction) => {
    try {
        const data = getDebuggingChallenges(req.session!);
        res.json(data);
    } catch (err) {
        next(err);
    }
});

// POST /api/assessment/debugging/submit
router.post('/debugging/submit', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { challengeId, code, language } = req.body;
        if (!challengeId || !code || !language) {
            throw new AppError(400, 'ASSESS_003', 'challengeId, code, and language are required.');
        }
        const result = await submitDebuggingSolution(req.session!, challengeId, code, language);
        res.json(result);

        // Broadcast updated leaderboard to all connected clients in real-time
        broadcastLeaderboardUpdate();
    } catch (err) {
        next(err);
    }
});

// POST /api/assessment/debugging/run
router.post('/debugging/run', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { challengeId, code, language } = req.body;
        if (!challengeId || !code || !language) {
            throw new AppError(400, 'ASSESS_003', 'challengeId, code, and language are required.');
        }
        const result = await runDebuggingCode(req.session!, challengeId, code, language);
        res.json(result);
    } catch (err) {
        next(err);
    }
});

// GET /api/assessment/debugging/:id/history
router.get('/debugging/:id/history', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = getDebuggingHistory(req.session!, req.params.id);
        res.json(result);
    } catch (err) {
        next(err);
    }
});

// GET /api/assessment/coding
router.get('/coding', (req: Request, res: Response, next: NextFunction) => {
    try {
        const data = getCodingProblems(req.session!);
        res.json(data);
    } catch (err) {
        next(err);
    }
});

// POST /api/assessment/coding/submit
router.post('/coding/submit', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { problemId, code, language } = req.body;
        if (!problemId || !code || !language) {
            throw new AppError(400, 'ASSESS_003', 'problemId, code, and language are required.');
        }
        const result = await submitCodingSolution(req.session!, problemId, code, language);
        res.json(result);

        // Broadcast updated leaderboard to all connected clients in real-time
        (global as any).__broadcastLeaderboard?.();
    } catch (err) {
        next(err);
    }
});

// POST /api/assessment/coding/run
router.post('/coding/run', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { problemId, code, language } = req.body;
        if (!problemId || !code || !language) {
            throw new AppError(400, 'ASSESS_003', 'problemId, code, and language are required.');
        }
        const result = await runCodingCode(req.session!, problemId, code, language);
        res.json(result);
    } catch (err) {
        next(err);
    }
});

// GET /api/assessment/coding/:id/history
router.get('/coding/:id/history', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = getCodingHistory(req.session!, req.params.id);
        res.json(result);
    } catch (err) {
        next(err);
    }
});

// POST /api/assessment/violation — track fullscreen exits & tab switches
router.post('/violation', (req: Request, res: Response, next: NextFunction) => {
    try {
        const { type } = req.body; // 'fullscreen_exit' | 'tab_switch'
        const violationCount = recordViolation(req.session!.userId);
        console.log(`[Violation] ${req.session!.userId}: ${type || 'unknown'} (total: ${violationCount})`);

        // Broadcast updated leaderboard so admin sees it in real-time
        broadcastLeaderboardUpdate();

        res.json({ success: true, violationCount });
    } catch (err) {
        next(err);
    }
});

export default router;
