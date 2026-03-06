import crypto from 'crypto';
import {
    Session,
    AssessmentRound,
    AssessmentSection,
    AppError,
    ErrorCodes,
    ProgrammingLanguage,
} from '../types';
import { VALID_USERS } from '../data/users';

// In-memory session store
const sessions = new Map<string, Session>();
const userSessionMap = new Map<string, string>(); // userId -> sessionToken

const SESSION_DURATION_MS = 4 * 60 * 60 * 1000; // 4 hours

export function validateCredentials(teamId: string, password: string): boolean {
    const user = VALID_USERS.find(u => u.teamId === teamId);
    return !!user && user.password === password;
}

export function createSession(userId: string): Session {
    // Check for existing session
    const existingToken = userSessionMap.get(userId);
    if (existingToken) {
        const existingSession = sessions.get(existingToken);
        if (existingSession && existingSession.isActive && existingSession.expiresAt > new Date()) {
            // Return existing active session
            return existingSession;
        }
        // Clean up expired session
        if (existingToken) {
            sessions.delete(existingToken);
            userSessionMap.delete(userId);
        }
    }

    const sessionToken = crypto.randomBytes(32).toString('hex');
    const now = new Date();

    const session: Session = {
        sessionToken,
        userId,
        currentRound: AssessmentRound.TASK_INFO,
        currentSection: AssessmentSection.TASK_INFO,
        createdAt: now,
        expiresAt: new Date(now.getTime() + SESSION_DURATION_MS),
        isActive: true,
    };

    sessions.set(sessionToken, session);
    userSessionMap.set(userId, sessionToken);

    return session;
}

export function getSession(sessionToken: string): Session | null {
    const session = sessions.get(sessionToken);
    if (!session) return null;

    // Check expiration
    if (session.expiresAt < new Date()) {
        invalidateSession(sessionToken);
        return null;
    }

    return session;
}

export function getSessionByUserId(userId: string): Session | null {
    const token = userSessionMap.get(userId);
    if (!token) return null;
    return getSession(token);
}

export function invalidateSession(sessionToken: string): boolean {
    const session = sessions.get(sessionToken);
    if (!session) return false;

    session.isActive = false;
    userSessionMap.delete(session.userId);
    sessions.delete(sessionToken);
    return true;
}

export function updateSessionState(
    sessionToken: string,
    updates: Partial<Pick<Session, 'currentRound' | 'currentSection' | 'acknowledgedAt' | 'selectedLanguage'>>
): Session {
    const session = sessions.get(sessionToken);
    if (!session) {
        throw new AppError(401, ErrorCodes.AUTH_SESSION_EXPIRED, 'Session not found');
    }

    Object.assign(session, updates);
    return session;
}

export function login(teamId: string, password: string): Session {
    if (!validateCredentials(teamId, password)) {
        throw new AppError(401, ErrorCodes.AUTH_INVALID_USER, 'Invalid Team ID or Password. Please check your credentials.');
    }

    return createSession(teamId);
}

export function logout(sessionToken: string): boolean {
    return invalidateSession(sessionToken);
}

export function getAllActiveSessions(): Session[] {
    return Array.from(sessions.values()).filter(
        (s) => s.isActive && s.expiresAt > new Date()
    );
}
