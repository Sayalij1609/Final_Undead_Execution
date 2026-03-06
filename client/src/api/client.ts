import { io, Socket } from 'socket.io-client';
import type {
    TaskInfo,
    MCQQuestion,
    DebuggingChallenge,
    CodingProblem,
    SubmissionResponse,
    LeaderboardEntry,
    ProgressState,
    ProgrammingLanguage,
    TestResult,
} from '../types';

const API_BASE = '/api';

let sessionToken: string | null = null;

export function setToken(token: string | null) {
    sessionToken = token;
    if (token) {
        localStorage.setItem('sessionToken', token);
    } else {
        localStorage.removeItem('sessionToken');
    }
}

export function getToken(): string | null {
    if (!sessionToken) {
        sessionToken = localStorage.getItem('sessionToken');
    }
    return sessionToken;
}

function headers(): Record<string, string> {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    const t = getToken();
    if (t) h['Authorization'] = `Bearer ${t}`;
    return h;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${url}`, {
        ...options,
        headers: { ...headers(), ...options?.headers },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data as T;
}

// ==================== AUTH ====================

export async function login(teamId: string, password: string): Promise<{ sessionToken: string; userId: string; isAdmin: boolean; expiresAt: string }> {
    const data = await request<{ sessionToken: string; userId: string; isAdmin: boolean; expiresAt: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ teamId, password }),
    });
    setToken(data.sessionToken);
    return data;
}

export async function logout(): Promise<void> {
    try {
        await request('/auth/logout', { method: 'POST' });
    } finally {
        setToken(null);
    }
}

// ==================== ASSESSMENT ====================

export async function getTaskInfo(): Promise<TaskInfo> {
    return request<TaskInfo>('/assessment/task-info');
}

export async function acknowledgeTaskInfo(): Promise<{ success: boolean; nextSection: string }> {
    return request('/assessment/acknowledge', {
        method: 'POST',
        body: JSON.stringify({ acknowledged: true }),
    });
}

export async function setAssessmentSection(section: string): Promise<{ success: boolean; currentSection: string }> {
    return request('/assessment/set-section', {
        method: 'POST',
        body: JSON.stringify({ section }),
    });
}

export async function getMCQQuestions(): Promise<{
    questions: MCQQuestion[];
    completedIds: string[];
    submissionStates: Record<string, 'correct' | 'incorrect'>;
    totalQuestions: number;
}> {
    return request('/assessment/mcq');
}

export async function submitMCQAnswer(questionId: string, answerId: string): Promise<SubmissionResponse> {
    return request('/assessment/mcq/submit', {
        method: 'POST',
        body: JSON.stringify({ questionId, answerId }),
    });
}

export async function getDebuggingChallenges(): Promise<{
    challenges: DebuggingChallenge[];
    completedIds: string[];
    totalChallenges: number;
}> {
    return request('/assessment/debugging');
}

export async function submitDebuggingSolution(challengeId: string, code: string, language: ProgrammingLanguage): Promise<SubmissionResponse> {
    return request('/assessment/debugging/submit', {
        method: 'POST',
        body: JSON.stringify({ challengeId, code, language }),
    });
}

export async function runDebuggingCode(challengeId: string, code: string, language: ProgrammingLanguage): Promise<{ testResults: TestResult[] }> {
    return request('/assessment/debugging/run', {
        method: 'POST',
        body: JSON.stringify({ challengeId, code, language }),
    });
}

export async function getDebuggingHistory(challengeId: string): Promise<Array<{
    submissionId: string;
    isCorrect: boolean;
    score: number;
    language: string;
    submissionTime: string;
}>> {
    return request(`/assessment/debugging/${challengeId}/history`);
}

export async function getCodingProblems(): Promise<{
    problems: CodingProblem[];
    completedIds: string[];
    totalProblems: number;
}> {
    return request('/assessment/coding');
}

export async function submitCodingSolution(
    problemId: string,
    code: string,
    language: ProgrammingLanguage
): Promise<SubmissionResponse> {
    return request('/assessment/coding/submit', {
        method: 'POST',
        body: JSON.stringify({ problemId, code, language }),
    });
}

export async function runCodingCode(
    problemId: string,
    code: string,
    language: ProgrammingLanguage
): Promise<{ testResults: TestResult[] }> {
    return request('/assessment/coding/run', {
        method: 'POST',
        body: JSON.stringify({ problemId, code, language }),
    });
}

export async function getCodingHistory(problemId: string): Promise<Array<{
    submissionId: string;
    isCorrect: boolean;
    score: number;
    language: string;
    submissionTime: string;
}>> {
    return request(`/assessment/coding/${problemId}/history`);
}

// ==================== LEADERBOARD ====================

export async function getLeaderboard(): Promise<{
    rankings: LeaderboardEntry[];
    userRank: number;
    totalParticipants: number;
}> {
    return request('/leaderboard');
}

// ==================== PROGRESS ====================

export async function getProgress(): Promise<ProgressState> {
    return request('/progress');
}

// ==================== VIOLATIONS ====================

export async function reportViolation(type: string): Promise<void> {
    try {
        await request('/assessment/violation', {
            method: 'POST',
            body: JSON.stringify({ type }),
        });
    } catch {
        // Fire-and-forget — don't disrupt the exam if reporting fails
    }
}

// ==================== WEBSOCKET ====================

let socket: Socket | null = null;

export function connectWebSocket(
    onLeaderboardUpdate: (data: { rankings: LeaderboardEntry[]; timestamp: string }) => void
): Socket {
    if (socket?.connected) return socket;

    socket = io('/', { transports: ['websocket', 'polling'] });

    socket.on('connect', () => {
        console.log('[WS] Connected');
        const token = getToken();
        if (token) {
            socket!.emit('authenticate', { sessionToken: token });
        }
    });

    socket.on('leaderboard:update', onLeaderboardUpdate);

    socket.on('disconnect', () => {
        console.log('[WS] Disconnected');
    });

    return socket;
}

export function disconnectWebSocket(): void {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
}
