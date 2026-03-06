import {
    ProgressState,
    Session,
    AssessmentRound,
    AssessmentSection,
} from '../types';
import { getUserCompletedQuestions } from './assessmentService';

// Total questions in the assessment
const TOTAL_QUESTIONS = 18; // 10 MCQ + 5 Debugging + 3 Coding

// In-memory progress store
const progressStore = new Map<string, ProgressState>();

export function initProgress(userId: string): ProgressState {
    const progress: ProgressState = {
        userId,
        currentRound: AssessmentRound.TASK_INFO,
        currentSection: AssessmentSection.TASK_INFO,
        completedQuestions: [],
        totalQuestions: TOTAL_QUESTIONS,
        percentComplete: 0,
    };

    progressStore.set(userId, progress);
    return progress;
}

export function getProgress(userId: string): ProgressState | null {
    return progressStore.get(userId) || null;
}

export function updateProgress(session: Session): ProgressState {
    const completedQuestions = getUserCompletedQuestions(session.userId);
    const percentComplete = Math.round((completedQuestions.length / TOTAL_QUESTIONS) * 100);

    const progress: ProgressState = {
        userId: session.userId,
        currentRound: session.currentRound,
        currentSection: session.currentSection,
        completedQuestions,
        totalQuestions: TOTAL_QUESTIONS,
        percentComplete,
    };

    progressStore.set(session.userId, progress);
    return progress;
}

export function restoreProgress(userId: string): ProgressState | null {
    return progressStore.get(userId) || null;
}
