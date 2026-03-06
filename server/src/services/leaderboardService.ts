import { LeaderboardEntry } from '../types';

// In-memory leaderboard store
const leaderboardData = new Map<
    string,
    { totalScore: number; lastSubmissionTime: Date; questionsCompleted: number; completedQuestions: Set<string> }
>();

// In-memory violation store
const violationData = new Map<string, number>();

export function recordViolation(userId: string): number {
    const current = violationData.get(userId) ?? 0;
    const updated = current + 1;
    violationData.set(userId, updated);
    return updated;
}

export function getViolationCount(userId: string): number {
    return violationData.get(userId) ?? 0;
}

export function updateScore(userId: string, totalScore: number, submissionTime: Date, questionId?: string): void {
    const existing = leaderboardData.get(userId);
    const completedSet = new Set(existing?.completedQuestions ?? []);
    if (questionId) completedSet.add(questionId);
    leaderboardData.set(userId, {
        totalScore,
        lastSubmissionTime: submissionTime,
        questionsCompleted: completedSet.size,
        completedQuestions: completedSet,
    });
}

export function getLeaderboard(): LeaderboardEntry[] {
    const entries: LeaderboardEntry[] = [];

    leaderboardData.forEach((data, userId) => {
        entries.push({
            userId,
            totalScore: data.totalScore,
            lastSubmissionTime: data.lastSubmissionTime,
            rank: 0, // Will be calculated
            questionsCompleted: data.questionsCompleted,
            violationCount: getViolationCount(userId),
        });
    });

    // Sort: primary by score descending, tiebreaker by submission time ascending
    entries.sort((a, b) => {
        if (b.totalScore !== a.totalScore) {
            return b.totalScore - a.totalScore;
        }
        return a.lastSubmissionTime.getTime() - b.lastSubmissionTime.getTime();
    });

    // Assign ranks
    entries.forEach((entry, index) => {
        entry.rank = index + 1;
    });

    return entries;
}

export function getUserRank(userId: string): number {
    const leaderboard = getLeaderboard();
    const entry = leaderboard.find((e) => e.userId === userId);
    return entry ? entry.rank : -1;
}

export function initUserOnLeaderboard(userId: string): void {
    if (!leaderboardData.has(userId)) {
        leaderboardData.set(userId, {
            totalScore: 0,
            lastSubmissionTime: new Date(),
            questionsCompleted: 0,
            completedQuestions: new Set(),
        });
    }
    // Initialize violation count
    if (!violationData.has(userId)) {
        violationData.set(userId, 0);
    }
}
