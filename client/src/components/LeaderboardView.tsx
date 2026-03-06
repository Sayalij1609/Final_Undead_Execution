import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import type { LeaderboardEntry } from '../types';

/* ─── helpers ─── */

function formatTime(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/* ─── animated number ─── */

function AnimatedNumber({ value }: { value: number }) {
    const [display, setDisplay] = useState(value);
    const prev = useRef(value);

    useEffect(() => {
        const from = prev.current;
        const to = value;
        prev.current = value;
        if (from === to) return;

        const duration = 600;
        const start = performance.now();

        let raf: number;
        const step = (now: number) => {
            const t = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
            setDisplay(Math.round(from + (to - from) * eased));
            if (t < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [value]);

    return <>{display}</>;
}

/* ─── rank change indicator ─── */

function RankArrow({ direction }: { direction: 'up' | 'down' | null }) {
    if (!direction) return null;
    return (
        <span className={`lb-rank-arrow lb-rank-arrow--${direction}`}>
            {direction === 'up' ? '▲' : '▼'}
        </span>
    );
}

/* ─── types ─── */

interface RankDelta {
    [userId: string]: 'up' | 'down' | null;
}
interface ScoreDelta {
    [userId: string]: boolean;
}

/* ─── props ─── */

interface Props {
    standalone?: boolean;
}

/* ─── main component ─── */

export default function LeaderboardView({ standalone = false }: Props) {
    const { leaderboard, userId, refreshLeaderboard, logout } = useAuth();

    // Previous data for diff
    const prevDataRef = useRef<LeaderboardEntry[]>([]);
    const [rankDeltas, setRankDeltas] = useState<RankDelta>({});
    const [scoreDeltas, setScoreDeltas] = useState<ScoreDelta>({});

    // Detect changes
    useEffect(() => {
        const prev = prevDataRef.current;
        if (prev.length === 0) {
            prevDataRef.current = leaderboard;
            return;
        }

        const newRankDeltas: RankDelta = {};
        const newScoreDeltas: ScoreDelta = {};

        leaderboard.forEach((entry) => {
            const old = prev.find((p) => p.userId === entry.userId);
            if (old) {
                if (entry.rank < old.rank) newRankDeltas[entry.userId] = 'up';
                else if (entry.rank > old.rank) newRankDeltas[entry.userId] = 'down';
                if (entry.totalScore !== old.totalScore) newScoreDeltas[entry.userId] = true;
            }
        });

        setRankDeltas(newRankDeltas);
        setScoreDeltas(newScoreDeltas);
        prevDataRef.current = leaderboard;

        // Clear indicators after 3 seconds
        const tid = setTimeout(() => {
            setRankDeltas({});
            setScoreDeltas({});
        }, 3000);
        return () => clearTimeout(tid);
    }, [leaderboard]);

    // Auto-refresh polling every 3 seconds
    useEffect(() => {
        if (!standalone) return;
        const id = setInterval(() => {
            refreshLeaderboard();
        }, 3000);
        return () => clearInterval(id);
    }, [standalone, refreshLeaderboard]);

    // Row class builder
    const getRowClass = useCallback(
        (entry: LeaderboardEntry) => {
            const classes: string[] = ['lb-row'];
            if (entry.userId === userId) classes.push('lb-row--me');
            if (entry.rank === 1) classes.push('lb-row--gold');
            if (entry.rank === 2) classes.push('lb-row--silver');
            if (entry.rank === 3) classes.push('lb-row--bronze');
            if (scoreDeltas[entry.userId]) classes.push('lb-row--score-glow');
            if (rankDeltas[entry.userId] === 'up') classes.push('lb-row--rank-up');
            return classes.join(' ');
        },
        [userId, scoreDeltas, rankDeltas]
    );

    const sortedLeaderboard = useMemo(
        () => [...leaderboard]
            .filter((e) => e.userId !== 'admin1')
            .sort((a, b) => a.rank - b.rank)
            .map((e, i) => ({ ...e, rank: i + 1 })),
        [leaderboard]
    );

    /* ── non-standalone: compact embed ── */
    if (!standalone) {
        if (leaderboard.length === 0) {
            return (
                <div className="glass-card" style={{ textAlign: 'center', padding: '40px' }}>
                    <p style={{ color: 'var(--text-muted)' }}>No participants on the leaderboard yet.</p>
                </div>
            );
        }
        return (
            <div className="glass-card" style={{ padding: '16px' }}>
                <table className="leaderboard-table">
                    <thead>
                        <tr>
                            <th>Rank</th>
                            <th>User</th>
                            <th>Score</th>
                            <th>Questions</th>
                            <th>Last Submit</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedLeaderboard.map((entry) => (
                            <tr
                                key={entry.userId}
                                className={entry.userId === userId ? 'current-user' : ''}
                            >
                                <td>
                                    <span
                                        className={`rank-badge ${entry.rank <= 3 ? `rank-${entry.rank}` : ''}`}
                                        style={
                                            entry.rank > 3
                                                ? { background: 'var(--bg-glass)', border: '1px solid var(--border-color)' }
                                                : undefined
                                        }
                                    >
                                        {entry.rank}
                                    </span>
                                </td>
                                <td>
                                    <span style={{ fontWeight: entry.userId === userId ? 700 : 400 }}>
                                        {entry.userId}
                                        {entry.userId === userId && (
                                            <span style={{ color: 'var(--accent-blue)', marginLeft: '6px', fontSize: '12px' }}>
                                                (You)
                                            </span>
                                        )}
                                    </span>
                                </td>
                                <td>
                                    <span className="score-display">{entry.totalScore}</span>
                                </td>
                                <td>{entry.questionsCompleted}</td>
                                <td style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
                                    {new Date(entry.lastSubmissionTime).toLocaleTimeString()}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    /* ── standalone: full-screen competitive leaderboard ── */
    return (
        <div className="lb-fullscreen">
            <div className="lb-logo-corner lb-logo-corner--left">
                <img src="/trainz-logo.png" alt="TrainZ logo" />
            </div>
            <div className="lb-logo-corner lb-logo-corner--right">
                <img src="/data-polaris-logo.png" alt="Data Polaris logo" style={{ maxWidth: '400px' }} />
            </div>

            {/* animated bg */}
            <div className="lb-bg-gradient" />

            <motion.div
                className="lb-container"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
                {/* Header */}
                <header className="lb-header">
                    <p style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.6)', margin: '0 0 16px 0', letterSpacing: '0.5px', textAlign: 'center' }}>
                        <strong>
                            Department of Computer Science  Engineering (Data Science) & Artificial Intelligence and Machine Learning
                        </strong>
                    </p>
                    <div className="lb-header__top">
                        <h1 className="lb-header__title">Live Leaderboard</h1>
                    </div>
                    <p className="lb-header__sub">
                        <span className="lb-live-dot" />
                        <span>{sortedLeaderboard.length} teams competing</span>
                        <span className="lb-header__sep">•</span>
                        <span>Auto-updating</span>
                    </p>
                </header>

                {/* Table */}
                {sortedLeaderboard.length === 0 ? (
                    <div className="lb-empty">
                        <p>No participants on the leaderboard yet.</p>
                        <p className="lb-empty__sub">Scores will appear once teams start submitting.</p>
                    </div>
                ) : (
                    <div className="lb-table-wrapper">
                        <table className="lb-table">
                            <thead>
                                <tr>
                                    <th className="lb-th lb-th--rank">#</th>
                                    <th className="lb-th lb-th--team">Team</th>
                                    <th className="lb-th lb-th--solved">Solved</th>
                                    <th className="lb-th lb-th--score">Score</th>
                                    <th className="lb-th lb-th--penalty">Violations</th>
                                    <th className="lb-th lb-th--time">Last Submit</th>
                                </tr>
                            </thead>
                            <AnimatePresence mode="popLayout">
                                <tbody>
                                    {sortedLeaderboard.map((entry, i) => (
                                        <motion.tr
                                            key={entry.userId}
                                            layout
                                            layoutId={entry.userId}
                                            className={getRowClass(entry)}
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 20 }}
                                            transition={{
                                                layout: { type: 'spring', stiffness: 300, damping: 30 },
                                                opacity: { duration: 0.3 },
                                                x: { duration: 0.3 },
                                                delay: i * 0.02,
                                            }}
                                            style={{ position: 'relative' }}
                                        >
                                            {/* RANK */}
                                            <td className="lb-td lb-td--rank">
                                                <div className="lb-rank-cell">
                                                    <span
                                                        className={`lb-rank-badge ${entry.rank <= 3 ? `lb-rank-badge--${entry.rank}` : ''}`}
                                                    >
                                                        {entry.rank === 1 && <span className="lb-crown">👑</span>}
                                                        {entry.rank}
                                                    </span>
                                                    <RankArrow direction={rankDeltas[entry.userId] || null} />
                                                </div>
                                            </td>

                                            {/* TEAM */}
                                            <td className="lb-td lb-td--team">
                                                <span className="lb-team-name">
                                                    {entry.userId}
                                                    {entry.userId === userId && (
                                                        <span className="lb-you-tag">YOU</span>
                                                    )}
                                                </span>
                                            </td>

                                            {/* SOLVED */}
                                            <td className="lb-td lb-td--solved lb-mono">
                                                {entry.questionsCompleted}
                                            </td>

                                            {/* SCORE */}
                                            <td className="lb-td lb-td--score lb-mono">
                                                <span className={`lb-score ${scoreDeltas[entry.userId] ? 'lb-score--flash' : ''}`}>
                                                    <AnimatedNumber value={entry.totalScore} />
                                                </span>
                                            </td>

                                            {/* VIOLATIONS */}
                                            <td className="lb-td lb-td--penalty lb-mono">
                                                <span style={{
                                                    color: entry.violationCount > 0 ? '#ff6b6b' : 'var(--text-muted)',
                                                    fontWeight: entry.violationCount > 0 ? 600 : 400,
                                                }}>
                                                    {entry.violationCount > 0 && '⚠ '}{entry.violationCount}
                                                </span>
                                            </td>

                                            {/* LAST SUBMIT */}
                                            <td className="lb-td lb-td--time">
                                                {formatTime(entry.lastSubmissionTime)}
                                            </td>
                                        </motion.tr>
                                    ))}
                                </tbody>
                            </AnimatePresence>
                        </table>
                    </div>
                )}
            </motion.div>

            {/* Fixed sign-out button — bottom right */}
            <button
                className="lb-header__signout"
                onClick={logout}
                style={{
                    position: 'fixed',
                    bottom: '24px',
                    right: '24px',
                    zIndex: 100,
                }}
            >
                <span className="lb-header__signout-icon">🚪</span>
                Sign Out
            </button>
        </div>
    );
}
