import { useAuth } from './context/AuthContext';
import { AssessmentSection } from './types';
import AuthenticationView from './components/AuthenticationView';
import TaskInformationView from './components/TaskInformationView';
import MCQView from './components/MCQView';
import DebuggingView from './components/DebuggingView';
import CodingView from './components/CodingView';
import LeaderboardView from './components/LeaderboardView';
import ProgressTracker from './components/ProgressTracker';
import UndeadLogo from './components/UndeadLogo';
import FullscreenExamGuard from './components/FullscreenExamGuard';

function formatTime(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function TimerDisplay() {
    const { timeLeft, timerStarted } = useAuth();
    if (!timerStarted) return null;

    const isWarning = timeLeft <= 10 * 60;
    const isDanger = timeLeft <= 5 * 60;

    const color = isDanger ? '#ff4444' : isWarning ? '#ffaa00' : 'var(--ue-cyan)';

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 12px',
            borderRadius: '6px',
            border: `1px solid ${color}`,
            background: isDanger ? 'rgba(255,68,68,0.1)' : isWarning ? 'rgba(255,170,0,0.1)' : 'rgba(0,229,255,0.05)',
            animation: isDanger ? 'pulse 1s infinite' : 'none',
        }}>
            <span style={{ fontSize: '14px' }}>⏱</span>
            <span style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '14px',
                fontWeight: 'bold',
                color,
                letterSpacing: '1px',
            }}>
                {formatTime(timeLeft)}
            </span>
        </div>
    );
}

/* ─── Admin-only view: full-page centered leaderboard ─── */

function AdminDashboard() {
    const { logout } = useAuth();

    return (
        <div className="admin-dashboard">
            <LeaderboardView standalone />
            <div className="admin-dashboard__signout">
                <button className="btn btn-ghost" onClick={logout}>
                    Sign Out
                </button>
            </div>
        </div>
    );
}

/* ─── Completion view for normal users ─── */

function CompletionView() {
    const { userId, leaderboard, logout } = useAuth();
    const userEntry = leaderboard.find((e) => e.userId === userId);

    return (
        <div className="complete-container container">
            <div className="glass-card">
                <div className="complete-icon">🏆</div>
                <h1 className="complete-title">Assessment Complete!</h1>
                <p className="complete-subtitle">
                    Great work! You've completed all sections of the assessment.
                </p>

                <div className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-value">{userEntry?.totalScore ?? 0}</div>
                        <div className="stat-label">Total Score</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-value">{userEntry?.questionsCompleted ?? 0}</div>
                        <div className="stat-label">Answered</div>
                    </div>
                </div>

                <div style={{ marginTop: '24px' }}>
                    <button className="btn btn-ghost" onClick={logout}>
                        Sign Out
                    </button>
                </div>
            </div>
        </div>
    );
}

/* ─── Assessment content for normal (non-admin) users ─── */

function AssessmentContent() {
    const { currentSection } = useAuth();

    const renderSection = () => {
        switch (currentSection) {
            case AssessmentSection.TASK_INFO:
                return <TaskInformationView />;
            case AssessmentSection.MCQ:
                return <MCQView />;
            case AssessmentSection.DEBUGGING:
                return <DebuggingView />;
            case AssessmentSection.CODING:
                return <CodingView />;
            case AssessmentSection.COMPLETE:
                return <CompletionView />;
            default:
                return <TaskInformationView />;
        }
    };


    return (
        <>
            <ProgressTracker />
            <div>
                {renderSection()}
            </div>
        </>
    );
}

/* ─── Root App component ─── */

function App() {
    const { isAuthenticated, isAdmin, loading, userId, logout } = useAuth();

    if (loading) {
        return (
            <div className="app-layout">
                <div className="loading-spinner" style={{ minHeight: '100vh' }}>
                    <UndeadLogo variant="icon" size={60} className="loading-logo" />
                    <div className="spinner" />
                </div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <div className="app-layout">
                <AuthenticationView />
            </div>
        );
    }

    /* ── Admin: show only the leaderboard, perfectly centered ── */
    if (isAdmin) {
        return (
            <div className="app-layout">
                <header className="app-header">
                    <div className="header-content">
                        <UndeadLogo variant="full" size={36} className="app-logo" />
                        <div className="header-right">
                            <div className="user-badge">
                                <span className="dot" />
                                {userId}
                                <span className="admin-tag">ADMIN</span>
                            </div>
                            <button
                                className="btn btn-ghost"
                                style={{ padding: '6px 14px', fontSize: '13px' }}
                                onClick={logout}
                            >
                                Sign Out
                            </button>
                        </div>
                    </div>
                </header>
                <main className="admin-main">
                    <AdminDashboard />
                </main>
            </div>
        );
    }

    /* ── Normal user: full assessment flow with sidebar leaderboard ── */
    return (
        <div className="app-layout">
            <header className="app-header">
                <div className="header-content">
                    <UndeadLogo variant="full" size={36} className="app-logo" />
                    <div className="header-right">
                        <div className="user-badge">
                            <span className="dot" />
                            {userId}
                        </div>
                        <TimerDisplay />
                        <button
                            className="btn btn-ghost"
                            style={{ padding: '6px 14px', fontSize: '13px' }}
                            onClick={logout}
                        >
                            Sign Out
                        </button>
                    </div>
                </div>
            </header>
            <main className="app-main">
                <FullscreenExamGuard>
                    <div className="container">
                        <AssessmentContent />
                    </div>
                </FullscreenExamGuard>
            </main>
        </div>
    );
}

export default App;
