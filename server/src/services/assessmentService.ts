import { v4 as uuidv4 } from 'uuid';
import {
    Session,
    Submission,
    QuestionType,
    AssessmentRound,
    AssessmentSection,
    TaskInfo,
    SubmissionResponse,
    AppError,
    ErrorCodes,
    TestResult,
    ProgrammingLanguage,
} from '../types';
import { mcqQuestions } from '../data/mcqQuestions';
import { debugChallenges } from '../data/debugChallenges';
import { codingProblems } from '../data/codingProblems';
import { updateSessionState } from './authService';
import { executeCode } from './codeExecutionService';
import { updateScore } from './leaderboardService';
import { updateProgress } from './progressService';
import { injectBoilerplate } from '../utils/executeWrapper';
import { executionQueue } from './jobQueue';

function normalizeOutput(output: string): string {
    return output
        .replace(/\r/g, '')             // Remove carriage returns
        .split('\n')                    // Split by lines
        .map(line => line.trimEnd())    // Remove trailing spaces per line
        .filter((line, idx, arr) =>
            line !== '' || idx !== arr.length - 1 // Keep empty lines unless it's trailing EOF
        )
        .join('\n')
        .trim();                        // Final trim for robust start/end whitespace
}

// In-memory submission store
const submissions = new Map<string, Submission[]>(); // userId -> submissions

export function getTaskInfo(): TaskInfo {
    return {
        title: 'Competitive Coding Assessment',
        description:
            'Welcome to the competitive coding assessment! This assessment consists of three sections: Multiple Choice Questions (MCQ), Debugging Challenges, and Coding Problems. Your performance is tracked on a live leaderboard.',
        structure: [
            { section: AssessmentSection.MCQ, questionCount: 10, pointsPerQuestion: 10 },
            { section: AssessmentSection.DEBUGGING, questionCount: 5, pointsPerQuestion: 20 },
            { section: AssessmentSection.CODING, questionCount: 3, pointsPerQuestion: 30 },
        ],
        rules: [
            'Once you submit an answer of MCQ, you cannot change it',
            'You can submit your code multiple times in debugging and coding problems',
            'Your score is based on correctness',
            'The leaderboard ranks by total score (descending) and submission time (ascending for ties)',
            'You can select your preferred programming language for coding problems',
            'Supported languages: Java, C, C++, Python',
        ],
        totalPoints: 290,
        timeLimit: 5400, // 1:30 hours in seconds
    };
}

export function acknowledgeTaskInfo(session: Session): void {
    // If already past TASK_INFO, just return (idempotent)
    if (session.currentSection !== AssessmentSection.TASK_INFO) {
        return;
    }

    updateSessionState(session.sessionToken, {
        currentRound: AssessmentRound.ASSESSMENT,
        currentSection: AssessmentSection.MCQ,
        acknowledgedAt: new Date(),
    });
}

function getUserSubmissions(userId: string): Submission[] {
    if (!submissions.has(userId)) {
        submissions.set(userId, []);
    }
    return submissions.get(userId)!;
}

function hasSubmitted(userId: string, questionId: string): boolean {
    const userSubs = getUserSubmissions(userId);
    return userSubs.some((s) => s.questionId === questionId);
}

function getTotalScore(userId: string): number {
    const userSubs = getUserSubmissions(userId);
    // Only sum the BEST score per question
    const bestScores = new Map<string, number>();
    for (const sub of userSubs) {
        const currentBest = bestScores.get(sub.questionId) || 0;
        if (sub.score > currentBest) {
            bestScores.set(sub.questionId, sub.score);
        }
    }
    return Array.from(bestScores.values()).reduce((sum, score) => sum + score, 0);
}

function getCompletedQuestionIds(userId: string): string[] {
    return getUserSubmissions(userId).map((s) => s.questionId);
}

// ==================== MCQ ====================

export function getMCQQuestions(session: Session) {
    if (session.currentRound !== AssessmentRound.ASSESSMENT && session.currentSection !== AssessmentSection.COMPLETE) {
        throw new AppError(403, ErrorCodes.ASSESS_INVALID_ACCESS, 'Cannot access MCQ section in current state.');
    }

    const userSubs = getUserSubmissions(session.userId).filter(s => s.questionType === QuestionType.MCQ);
    const completedIds = userSubs.map(s => s.questionId);

    // Create a dictionary of submission states for the frontend navigation
    const submissionStates = userSubs.reduce((acc, sub) => {
        acc[sub.questionId] = sub.isCorrect ? 'correct' : 'incorrect';
        return acc;
    }, {} as Record<string, 'correct' | 'incorrect'>);

    // Return questions without the correct answer
    const questions = mcqQuestions.map(({ correctAnswerId, ...q }) => q);

    return {
        questions,
        completedIds,
        submissionStates,
        totalQuestions: mcqQuestions.length,
    };
}

export function submitMCQAnswer(
    session: Session,
    questionId: string,
    answerId: string
): SubmissionResponse {
    if (session.currentRound !== AssessmentRound.ASSESSMENT) {
        throw new AppError(403, ErrorCodes.ASSESS_INVALID_ACCESS, 'Cannot submit MCQ answers in current state.');
    }

    if (hasSubmitted(session.userId, questionId)) {
        throw new AppError(409, ErrorCodes.ASSESS_ALREADY_SUBMITTED, 'Answer already submitted for this question.');
    }

    const question = mcqQuestions.find((q) => q.questionId === questionId);
    if (!question) {
        throw new AppError(404, ErrorCodes.ASSESS_NOT_FOUND, 'Question not found.');
    }

    const isCorrect = question.correctAnswerId === answerId;
    const score = isCorrect ? question.points : 0;

    const submission: Submission = {
        submissionId: uuidv4(),
        userId: session.userId,
        questionId,
        questionType: QuestionType.MCQ,
        answer: answerId,
        isCorrect,
        score,
        submissionTime: new Date(),
    };

    getUserSubmissions(session.userId).push(submission);

    const totalScore = getTotalScore(session.userId);

    // Update leaderboard
    updateScore(session.userId, totalScore, submission.submissionTime, questionId);

    // Check if all MCQ completed → move to debugging
    const mcqCompleted = getUserSubmissions(session.userId).filter(
        (s) => s.questionType === QuestionType.MCQ
    ).length;

    if (mcqCompleted >= mcqQuestions.length) {
        updateSessionState(session.sessionToken, {
            currentSection: AssessmentSection.DEBUGGING,
        });
    }

    // Update progress
    updateProgress(session);

    return { correct: isCorrect, score, totalScore };
}

// ==================== DEBUGGING ====================

export function getDebuggingChallenges(session: Session) {
    if (session.currentRound !== AssessmentRound.ASSESSMENT && session.currentSection !== AssessmentSection.COMPLETE) {
        throw new AppError(
            403,
            ErrorCodes.ASSESS_INVALID_ACCESS,
            'Cannot access debugging section in current state.'
        );
    }

    const completed = getCompletedQuestionIds(session.userId);

    return {
        challenges: debugChallenges,
        completedIds: completed.filter((id) => id.startsWith('debug-')),
        totalChallenges: debugChallenges.length,
    };
}

export async function submitDebuggingSolution(
    session: Session,
    challengeId: string,
    code: string,
    language: ProgrammingLanguage
): Promise<SubmissionResponse> {
    if (session.currentRound !== AssessmentRound.ASSESSMENT) {
        throw new AppError(
            403,
            ErrorCodes.ASSESS_INVALID_ACCESS,
            'Cannot submit debugging solutions in current state.'
        );
    }

    const challenge = debugChallenges.find((c) => c.challengeId === challengeId);
    if (!challenge) {
        throw new AppError(404, ErrorCodes.ASSESS_NOT_FOUND, 'Challenge not found.');
    }

    // Execute code against ALL test cases
    const testResults: TestResult[] = [];
    let passedCount = 0;

    // First, verify compilation by running the first test case
    // (If the language is compiled, a compilation error will fail immediately)

    for (let i = 0; i < challenge.testCases.length; i++) {
        const tc = challenge.testCases[i];
        try {
            const wrappedCode = injectBoilerplate(challengeId, language, code);
            const result = await executionQueue.enqueue(() => executeCode(wrappedCode, language, tc.input));

            const hasError = result.exitCode !== 0 || Boolean(result.compilationError);
            const actualOutput = normalizeOutput(result.stdout);
            const expectedOutput = normalizeOutput(tc.expectedOutput);

            const passed = !hasError && (actualOutput === expectedOutput);
            if (passed) passedCount++;

            testResults.push({
                testCaseIndex: i,
                passed,
                input: tc.isHidden ? '[Hidden]' : tc.input,
                expectedOutput: tc.isHidden ? '[Hidden]' : tc.expectedOutput,
                actualOutput: tc.isHidden ? (passed ? '[Correct]' : '[Incorrect]') : actualOutput,
                isHidden: tc.isHidden,
                error: result.compilationError || result.stderr || undefined,
            });

            // Fail-fast on first failure
            if (!passed) {
                break;
            }

        } catch (err: any) {
            testResults.push({
                testCaseIndex: i,
                passed: false,
                input: tc.isHidden ? '[Hidden]' : tc.input,
                expectedOutput: tc.isHidden ? '[Hidden]' : tc.expectedOutput,
                actualOutput: '',
                isHidden: tc.isHidden,
                error: err.message || 'Execution error',
            });
            break; // Fail-fast on runtime exception
        }
    }

    const isCorrect = passedCount === challenge.testCases.length;
    // Partial scoring: proportional to test cases passed
    const score = Math.round((passedCount / challenge.testCases.length) * challenge.points);

    const submission: Submission = {
        submissionId: uuidv4(),
        userId: session.userId,
        questionId: challengeId,
        questionType: QuestionType.DEBUGGING,
        answer: code,
        language,
        isCorrect,
        score,
        submissionTime: new Date(),
        testResults,
    };

    getUserSubmissions(session.userId).push(submission);

    const totalScore = getTotalScore(session.userId);

    // Update leaderboard
    updateScore(session.userId, totalScore, submission.submissionTime, challengeId);

    // Check if all debugging completed → move to coding
    const debugCompleted = new Set(
        getUserSubmissions(session.userId)
            .filter((s) => s.questionType === QuestionType.DEBUGGING && s.isCorrect)
            .map((s) => s.questionId)
    ).size;

    if (debugCompleted >= debugChallenges.length) {
        updateSessionState(session.sessionToken, {
            currentSection: AssessmentSection.CODING,
        });
    }

    // Update progress
    updateProgress(session);

    return { correct: isCorrect, score, totalScore, testResults };
}

export async function runDebuggingCode(
    session: Session,
    challengeId: string,
    code: string,
    language: ProgrammingLanguage
): Promise<{ testResults: TestResult[] }> {
    if (session.currentRound !== AssessmentRound.ASSESSMENT && session.currentSection !== AssessmentSection.COMPLETE) {
        throw new AppError(403, ErrorCodes.ASSESS_INVALID_ACCESS, 'Cannot run debugging solutions in current state.');
    }

    const challenge = debugChallenges.find((c) => c.challengeId === challengeId);
    if (!challenge) {
        throw new AppError(404, ErrorCodes.ASSESS_NOT_FOUND, 'Challenge not found.');
    }

    // Execute code against VISIBLE test cases only
    const visibleTests = challenge.testCases.filter(tc => !tc.isHidden);
    const testResults: TestResult[] = [];

    for (let i = 0; i < visibleTests.length; i++) {
        const tc = visibleTests[i];
        try {
            const wrappedCode = injectBoilerplate(challengeId, language, code);
            const result = await executionQueue.enqueue(() => executeCode(wrappedCode, language, tc.input));

            const hasError = result.exitCode !== 0 || Boolean(result.compilationError);
            const actualOutput = normalizeOutput(result.stdout);
            const expectedOutput = normalizeOutput(tc.expectedOutput);

            const passed = !hasError && (actualOutput === expectedOutput);

            testResults.push({
                testCaseIndex: i,
                passed,
                input: tc.input,
                expectedOutput: tc.expectedOutput,
                actualOutput: actualOutput,
                isHidden: false,
                error: result.compilationError || result.stderr || undefined,
            });

            if (!passed) break; // Fail-fast for visible test runs too
        } catch (err: any) {
            testResults.push({
                testCaseIndex: i,
                passed: false,
                input: tc.input,
                expectedOutput: tc.expectedOutput,
                actualOutput: '',
                isHidden: false,
                error: err.message || 'Execution error',
            });
            break;
        }
    }

    return { testResults };
}

export function getDebuggingHistory(session: Session, challengeId: string) {
    const userSubs = getUserSubmissions(session.userId)
        .filter(s => s.questionId === challengeId && s.questionType === QuestionType.DEBUGGING)
        .sort((a, b) => b.submissionTime.getTime() - a.submissionTime.getTime());

    return userSubs.map(s => ({
        submissionId: s.submissionId,
        isCorrect: s.isCorrect,
        score: s.score,
        language: s.language,
        submissionTime: s.submissionTime
    }));
}

// ==================== CODING ====================

export function getCodingProblems(session: Session) {
    if (session.currentRound !== AssessmentRound.ASSESSMENT && session.currentSection !== AssessmentSection.COMPLETE) {
        throw new AppError(
            403,
            ErrorCodes.ASSESS_INVALID_ACCESS,
            'Cannot access coding section in current state.'
        );
    }

    const completed = getCompletedQuestionIds(session.userId);

    // Return problems without hidden test case details
    const problems = codingProblems.map((p) => ({
        ...p,
        testCases: p.testCases.filter((tc) => !tc.isHidden),
    }));

    return {
        problems,
        completedIds: completed.filter((id) => id.startsWith('code-')),
        totalProblems: codingProblems.length,
    };
}

export async function submitCodingSolution(
    session: Session,
    problemId: string,
    code: string,
    language: ProgrammingLanguage
): Promise<SubmissionResponse> {
    if (session.currentRound !== AssessmentRound.ASSESSMENT) {
        throw new AppError(
            403,
            ErrorCodes.ASSESS_INVALID_ACCESS,
            'Cannot submit coding solutions in current state.'
        );
    }

    const problem = codingProblems.find((p) => p.problemId === problemId);
    if (!problem) {
        throw new AppError(404, ErrorCodes.ASSESS_NOT_FOUND, 'Problem not found.');
    }

    // Update selected language on session
    updateSessionState(session.sessionToken, { selectedLanguage: language });

    // Execute code against all test cases
    const testResults: TestResult[] = [];
    let passedCount = 0;

    for (let i = 0; i < problem.testCases.length; i++) {
        const tc = problem.testCases[i];
        try {
            const result = await executionQueue.enqueue(() => executeCode(code, language, tc.input));

            const hasError = result.exitCode !== 0 || Boolean(result.compilationError);
            const actualOutput = normalizeOutput(result.stdout);
            const expectedOutput = normalizeOutput(tc.expectedOutput);

            const passed = !hasError && (actualOutput === expectedOutput);
            if (passed) passedCount++;

            testResults.push({
                testCaseIndex: i,
                passed,
                input: tc.isHidden ? '[Hidden]' : tc.input,
                expectedOutput: tc.isHidden ? '[Hidden]' : tc.expectedOutput,
                actualOutput: tc.isHidden ? (passed ? '[Correct]' : '[Incorrect]') : actualOutput,
                isHidden: tc.isHidden,
                error: result.compilationError || result.stderr || undefined,
            });

            if (!passed) break; // Fail fast

        } catch (err: any) {
            testResults.push({
                testCaseIndex: i,
                passed: false,
                input: tc.isHidden ? '[Hidden]' : tc.input,
                expectedOutput: tc.isHidden ? '[Hidden]' : tc.expectedOutput,
                actualOutput: '',
                isHidden: tc.isHidden,
                error: err.message || 'Execution error',
            });
            break;
        }
    }

    const isCorrect = passedCount === problem.testCases.length;
    // Partial scoring: proportional to test cases passed
    const score = Math.round((passedCount / problem.testCases.length) * problem.points);

    const submission: Submission = {
        submissionId: uuidv4(),
        userId: session.userId,
        questionId: problemId,
        questionType: QuestionType.CODING,
        answer: code,
        language,
        isCorrect,
        score,
        submissionTime: new Date(),
        testResults,
    };

    getUserSubmissions(session.userId).push(submission);

    const totalScore = getTotalScore(session.userId);

    // Update leaderboard
    updateScore(session.userId, totalScore, submission.submissionTime, problemId);

    // Check if all coding completed → mark complete
    const codeCompleted = new Set(
        getUserSubmissions(session.userId)
            .filter((s) => s.questionType === QuestionType.CODING && s.isCorrect)
            .map((s) => s.questionId)
    ).size;

    if (codeCompleted >= codingProblems.length) {
        updateSessionState(session.sessionToken, {
            currentSection: AssessmentSection.COMPLETE,
        });
    }

    // Update progress
    updateProgress(session);

    return { correct: isCorrect, score, totalScore, testResults };
}

export async function runCodingCode(
    session: Session,
    problemId: string,
    code: string,
    language: ProgrammingLanguage
): Promise<{ testResults: TestResult[] }> {
    if (session.currentRound !== AssessmentRound.ASSESSMENT && session.currentSection !== AssessmentSection.COMPLETE) {
        throw new AppError(403, ErrorCodes.ASSESS_INVALID_ACCESS, 'Cannot run coding solutions in current state.');
    }

    const problem = codingProblems.find((p) => p.problemId === problemId);
    if (!problem) {
        throw new AppError(404, ErrorCodes.ASSESS_NOT_FOUND, 'Problem not found.');
    }

    // Execute code against VISIBLE test cases only
    const visibleTests = problem.testCases.filter(tc => !tc.isHidden);
    const testResults: TestResult[] = [];

    for (let i = 0; i < visibleTests.length; i++) {
        const tc = visibleTests[i];
        try {
            const result = await executionQueue.enqueue(() => executeCode(code, language, tc.input));

            const hasError = result.exitCode !== 0 || Boolean(result.compilationError);
            const actualOutput = normalizeOutput(result.stdout);
            const expectedOutput = normalizeOutput(tc.expectedOutput);

            const passed = !hasError && (actualOutput === expectedOutput);

            testResults.push({
                testCaseIndex: i,
                passed,
                input: tc.input,
                expectedOutput: tc.expectedOutput,
                actualOutput: actualOutput,
                isHidden: false,
                error: result.compilationError || result.stderr || undefined,
            });

            if (!passed) break; // Fail fast
        } catch (err: any) {
            testResults.push({
                testCaseIndex: i,
                passed: false,
                input: tc.input,
                expectedOutput: tc.expectedOutput,
                actualOutput: '',
                isHidden: false,
                error: err.message || 'Execution error',
            });
            break;
        }
    }

    return { testResults };
}

export function getCodingHistory(session: Session, problemId: string) {
    const userSubs = getUserSubmissions(session.userId)
        .filter(s => s.questionId === problemId && s.questionType === QuestionType.CODING)
        .sort((a, b) => b.submissionTime.getTime() - a.submissionTime.getTime());

    return userSubs.map(s => ({
        submissionId: s.submissionId,
        isCorrect: s.isCorrect,
        score: s.score,
        language: s.language,
        submissionTime: s.submissionTime
    }));
}

// ==================== HELPERS ====================

export function getUserTotalScore(userId: string): number {
    return getTotalScore(userId);
}

export function getUserCompletedQuestions(userId: string): string[] {
    return getCompletedQuestionIds(userId);
}

export function getUserSubmissionCount(userId: string): number {
    return getUserSubmissions(userId).length;
}

export function setAssessmentSection(session: Session, section: AssessmentSection): void {
    if (session.currentRound !== AssessmentRound.ASSESSMENT && session.currentSection !== AssessmentSection.COMPLETE) {
        throw new AppError(403, ErrorCodes.ASSESS_INVALID_ACCESS, 'Cannot change sections outside of an active assessment.');
    }
    updateSessionState(session.sessionToken, { currentSection: section });
}
