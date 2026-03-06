import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { AssessmentSection, type ProgressState, type LeaderboardEntry } from '../types';
import * as api from '../api/client';

interface AuthState {
    isAuthenticated: boolean;
    userId: string | null;
    sessionToken: string | null;
    isAdmin: boolean;
    currentSection: AssessmentSection;
    progress: ProgressState | null;
    leaderboard: LeaderboardEntry[];
    loading: boolean;
    error: string | null;
}

interface AuthContextType extends AuthState {
    login: (teamId: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    setCurrentSection: (section: AssessmentSection) => void;
    refreshProgress: () => Promise<void>;
    refreshLeaderboard: () => Promise<void>;
    clearError: () => void;
    deductScore: (points: number) => void;
    startTimer: () => void;
    timeLeft: number;
    timerStarted: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const TIMER_DURATION = 90 * 60; // 1.5 hours in seconds (matches server timeLimit)
const TIMER_KEY = 'assessment_start_time';

function getTimeLeft(): number {
    const startTime = localStorage.getItem(TIMER_KEY);
    if (!startTime) return TIMER_DURATION;
    const elapsed = Math.floor((Date.now() - parseInt(startTime, 10)) / 1000);
    return Math.max(0, TIMER_DURATION - elapsed);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [state, setState] = useState<AuthState>({
        isAuthenticated: false,
        userId: null,
        sessionToken: null,
        isAdmin: false,
        currentSection: AssessmentSection.TASK_INFO,
        progress: null,
        leaderboard: [],
        loading: true,
        error: null,
    });

    const [timeLeft, setTimeLeft] = useState<number>(TIMER_DURATION);
    const [timerStarted, setTimerStarted] = useState<boolean>(false);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const autoSubmitRef = useRef<(() => void) | null>(null);

    // Try to restore session on mount
    useEffect(() => {
        const token = api.getToken();
        if (!token) {
            setState((s: AuthState) => ({ ...s, loading: false }));
            return;
        }

        const restore = async () => {
            try {
                const progress = await api.getProgress();
                setState((s: AuthState) => ({
                    ...s,
                    isAuthenticated: true,
                    userId: progress.userId,
                    sessionToken: token,
                    isAdmin: false,
                    currentSection: progress.currentSection,
                    progress,
                    loading: false,
                }));
                // Restore timer if it was already started
                if (localStorage.getItem(TIMER_KEY)) {
                    setTimerStarted(true);
                    setTimeLeft(getTimeLeft());
                }
            } catch {
                // Progress endpoint failed — could be admin or an expired session
                const storedUserId = localStorage.getItem('userId');
                const storedIsAdmin = localStorage.getItem('isAdmin') === 'true';
                if (storedIsAdmin && storedUserId) {
                    try {
                        const lb = await api.getLeaderboard();
                        setState((s: AuthState) => ({
                            ...s,
                            isAuthenticated: true,
                            userId: storedUserId,
                            sessionToken: token,
                            isAdmin: true,
                            currentSection: AssessmentSection.COMPLETE,
                            progress: null,
                            leaderboard: lb.rankings,
                            loading: false,
                        }));
                    } catch {
                        api.setToken(null);
                        setState((s: AuthState) => ({ ...s, loading: false }));
                        return;
                    }
                } else {
                    api.setToken(null);
                    setState((s: AuthState) => ({ ...s, loading: false }));
                    return;
                }
            }

            api.connectWebSocket((data) => {
                setState((s: AuthState) => ({ ...s, leaderboard: data.rankings }));
            });
            try {
                const lb = await api.getLeaderboard();
                setState((s: AuthState) => ({ ...s, leaderboard: lb.rankings }));
            } catch { }
        };
        restore();
    }, []);

    // Timer tick — only runs when timerStarted is true
    useEffect(() => {
        if (!timerStarted) return;

        timerRef.current = setInterval(() => {
            const left = getTimeLeft();
            setTimeLeft(left);
            if (left <= 0) {
                clearInterval(timerRef.current!);
                // Auto-submit: move to COMPLETE section
                if (autoSubmitRef.current) autoSubmitRef.current();
            }
        }, 1000);

        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [timerStarted]);

    const loginFn = useCallback(async (teamId: string, password: string) => {
        setState((s: AuthState) => ({ ...s, loading: true, error: null }));
        try {
            const data = await api.login(teamId, password);
            const isAdminUser = data.isAdmin ?? false;

            // Persist user identity for session restore
            localStorage.setItem('userId', data.userId);
            localStorage.setItem('isAdmin', String(isAdminUser));

            if (isAdminUser) {
                const lb = await api.getLeaderboard();
                setState((s: AuthState) => ({
                    ...s,
                    isAuthenticated: true,
                    userId: data.userId,
                    sessionToken: data.sessionToken,
                    isAdmin: true,
                    currentSection: AssessmentSection.COMPLETE,
                    progress: null,
                    leaderboard: lb.rankings,
                    loading: false,
                }));
            } else {
                const progress = await api.getProgress();
                setState((s: AuthState) => ({
                    ...s,
                    isAuthenticated: true,
                    userId: data.userId,
                    sessionToken: data.sessionToken,
                    isAdmin: false,
                    currentSection: progress.currentSection,
                    progress,
                    loading: false,
                }));
                // If timer was already started in a previous session, restore it
                if (localStorage.getItem(TIMER_KEY)) {
                    setTimerStarted(true);
                    setTimeLeft(getTimeLeft());
                }
            }

            api.connectWebSocket((wsData) => {
                setState((s: AuthState) => ({ ...s, leaderboard: wsData.rankings }));
            });

            if (!isAdminUser) {
                const lb = await api.getLeaderboard();
                setState((s: AuthState) => ({ ...s, leaderboard: lb.rankings }));
            }
        } catch (err: any) {
            setState((s: AuthState) => ({
                ...s,
                loading: false,
                error: err.message || 'Login failed',
            }));
            throw err;
        }
    }, []);

    const logoutFn = useCallback(async () => {
        await api.logout();
        api.disconnectWebSocket();
        // Do NOT remove TIMER_KEY here — the timer must persist across accidental logouts.
        // The timer key is only cleared when the assessment is truly completed (autoSubmit).
        if (timerRef.current) clearInterval(timerRef.current);
        setTimerStarted(false);
        setTimeLeft(TIMER_DURATION);
        localStorage.removeItem('userId');
        localStorage.removeItem('isAdmin');
        setState({
            isAuthenticated: false,
            userId: null,
            sessionToken: null,
            isAdmin: false,
            currentSection: AssessmentSection.TASK_INFO,
            progress: null,
            leaderboard: [],
            loading: false,
            error: null,
        });
    }, []);

    // startTimer — called when user clicks "Start Assessment"
    const startTimer = useCallback(() => {
        if (localStorage.getItem(TIMER_KEY)) return; // already started
        localStorage.setItem(TIMER_KEY, Date.now().toString());
        setTimeLeft(TIMER_DURATION);
        setTimerStarted(true);
    }, []);

    // Auto-submit action — moves user to COMPLETE and clears the timer
    const autoSubmit = useCallback(() => {
        localStorage.removeItem(TIMER_KEY); // Clear timer only on true completion
        setState((s: AuthState) => ({ ...s, currentSection: AssessmentSection.COMPLETE }));
    }, []);

    // Keep autoSubmitRef in sync
    useEffect(() => { autoSubmitRef.current = autoSubmit; }, [autoSubmit]);

    const setCurrentSection = useCallback((section: AssessmentSection) => {
        setState((s: AuthState) => ({ ...s, currentSection: section }));
    }, []);

    const refreshProgress = useCallback(async () => {
        try {
            const progress = await api.getProgress();
            setState((s: AuthState) => ({
                ...s,
                currentSection: progress.currentSection,
                progress,
            }));
        } catch { }
    }, []);

    const refreshLeaderboard = useCallback(async () => {
        try {
            const lb = await api.getLeaderboard();
            setState((s: AuthState) => ({ ...s, leaderboard: lb.rankings }));
        } catch { }
    }, []);

    const clearError = useCallback(() => {
        setState((s: AuthState) => ({ ...s, error: null }));
    }, []);

    // NOTE: This only updates the local UI state for immediate feedback.
    // The server leaderboard is the source of truth and will reconcile via WebSocket updates.
    const deductScore = useCallback((points: number) => {
        setState((s: AuthState) => ({
            ...s,
            leaderboard: s.leaderboard.map((entry) =>
                entry.userId === s.userId
                    ? { ...entry, totalScore: Math.max(0, entry.totalScore - points) }
                    : entry
            ),
        }));
    }, []);

    return (
        <AuthContext.Provider
            value={{
                ...state,
                login: loginFn,
                logout: logoutFn,
                setCurrentSection,
                refreshProgress,
                refreshLeaderboard,
                clearError,
                deductScore,
                startTimer,
                timeLeft,
                timerStarted,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
