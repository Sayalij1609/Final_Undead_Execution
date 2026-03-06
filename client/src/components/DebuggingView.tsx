import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { type DebuggingChallenge, type SubmissionResponse, AssessmentSection, ProgrammingLanguage } from '../types';
import type { TestResult } from '../types';
import * as api from '../api/client';

export default function DebuggingView() {
    const { setCurrentSection, refreshProgress, refreshLeaderboard } = useAuth();
    const [challenges, setChallenges] = useState<DebuggingChallenge[]>([]);
    const [completedIds, setCompletedIds] = useState<string[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedLanguage, setSelectedLanguage] = useState<ProgrammingLanguage>(ProgrammingLanguage.PYTHON);
    const [code, setCode] = useState('');
    const [result, setResult] = useState<SubmissionResponse | null>(null);
    const [runResult, setRunResult] = useState<{ testResults: TestResult[] } | null>(null);
    const [history, setHistory] = useState<Array<{ submissionId: string; isCorrect: boolean; score: number; language: string; submissionTime: string }>>([]);
    const [submitting, setSubmitting] = useState(false);
    const [running, setRunning] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadChallenges();
    }, []);

    useEffect(() => {
        if (challenges[currentIndex]) {
            loadHistory(challenges[currentIndex].challengeId);
        }
    }, [currentIndex, challenges]);

    const loadHistory = async (challengeId: string) => {
        try {
            const h = await api.getDebuggingHistory(challengeId);
            setHistory(h);
        } catch (err) {
            console.error('Failed to load history', err);
        }
    };

    const loadChallenges = async () => {
        try {
            const data = await api.getDebuggingChallenges();
            setChallenges(data.challenges);
            setCompletedIds(data.completedIds);
            const firstUnanswered = data.challenges.findIndex(
                (c) => !data.completedIds.includes(c.challengeId)
            );
            const idx = firstUnanswered >= 0 ? firstUnanswered : 0;
            setCurrentIndex(idx);

            // Set initial language and code
            const initialLang = ProgrammingLanguage.PYTHON;
            setSelectedLanguage(initialLang);
            const challenge = data.challenges[idx];
            if (challenge) {
                setCode(challenge.buggyCodes?.[initialLang] || challenge.buggyCode);
            }

            setLoading(false);
        } catch (err: any) {
            if (err.message?.includes('current state')) {
                setCurrentSection(AssessmentSection.CODING);
            }
        }
    };

    const handleLanguageChange = (lang: ProgrammingLanguage) => {
        setSelectedLanguage(lang);
        const current = challenges[currentIndex];
        if (current) {
            setCode(current.buggyCodes?.[lang] || current.buggyCode);
        }
    };

    const handleRun = async () => {
        if (!challenges[currentIndex]) return;
        setRunning(true);
        setRunResult(null);
        setResult(null);
        try {
            const res = await api.runDebuggingCode(
                challenges[currentIndex].challengeId,
                code,
                selectedLanguage
            );
            setRunResult(res);
        } catch (err: any) {
            console.error(err);
            setRunResult({
                testResults: [{
                    testCaseIndex: 0,
                    passed: false,
                    input: 'N/A',
                    expectedOutput: 'N/A',
                    actualOutput: '',
                    isHidden: false,
                    error: err.message || 'Execution failed',
                }]
            });
        } finally {
            setRunning(false);
        }
    };

    const handleSubmit = async () => {
        if (!challenges[currentIndex]) return;
        setSubmitting(true);
        setResult(null);
        setRunResult(null);
        try {
            const res = await api.submitDebuggingSolution(challenges[currentIndex].challengeId, code, selectedLanguage);
            setResult(res);
            if (!completedIds.includes(challenges[currentIndex].challengeId) && res.correct) {
                setCompletedIds((prev) => [...prev, challenges[currentIndex].challengeId]);
            }
            await refreshLeaderboard();
            await loadHistory(challenges[currentIndex].challengeId);
        } catch (err: any) {
            console.error(err);
            setResult({
                correct: false,
                score: 0,
                totalScore: 0,
                testResults: [{
                    testCaseIndex: 0,
                    passed: false,
                    input: '',
                    expectedOutput: '',
                    actualOutput: '',
                    isHidden: false,
                    error: err.message || 'Submission failed',
                }],
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleNext = async () => {
        setResult(null);

        const nextUnanswered = challenges.findIndex(
            (c, i) => i > currentIndex && !completedIds.includes(c.challengeId)
        );

        if (nextUnanswered >= 0) {
            setCurrentIndex(nextUnanswered);
            const nextChallenge = challenges[nextUnanswered];
            setCode(nextChallenge.buggyCodes?.[selectedLanguage] || nextChallenge.buggyCode);
        } else if (completedIds.length >= challenges.length) {
            await refreshProgress();
            setCurrentSection(AssessmentSection.CODING);
        } else {
            const anyUnanswered = challenges.findIndex(
                (c) => !completedIds.includes(c.challengeId)
            );
            if (anyUnanswered >= 0) {
                setCurrentIndex(anyUnanswered);
                const nextChallenge = challenges[anyUnanswered];
                setCode(nextChallenge.buggyCodes?.[selectedLanguage] || nextChallenge.buggyCode);
            }
        }
    };

    const handleSectionJump = async (section: AssessmentSection) => {
        try {
            await api.setAssessmentSection(section);
            await refreshProgress();
            setCurrentSection(section);
        } catch (err: any) {
            console.error(err);
        }
    };

    if (loading) {
        return (
            <div className="loading-spinner">
                <div className="spinner" />
            </div>
        );
    }

    const current = challenges[currentIndex];

    return (
        <div className="debug-container assessment-full-width">
            <div className="assessment-split-container">
                {/* Left Pane: Challenge Description */}
                <div className="pane-left">
                    <h2 className="section-title">🐛 Debugging Challenges</h2>
                    <p className="section-subtitle">
                        Find and fix the bugs in each code snippet.
                    </p>

                    {/* Navigation */}
                    <div className="question-nav" style={{ marginBottom: '24px' }}>
                        {challenges.map((c, i) => (
                            <button
                                key={c.challengeId}
                                className={`question-nav-btn ${i === currentIndex ? 'active' : ''} ${completedIds.includes(c.challengeId) ? 'completed' : ''
                                    }`}
                                onClick={() => {
                                    setCurrentIndex(i);
                                    setCode(challenges[i].buggyCodes?.[selectedLanguage] || challenges[i].buggyCode);
                                    setResult(null);
                                    setRunResult(null);
                                }}
                            >
                                {i + 1}
                            </button>
                        ))}
                    </div>

                    {current && (
                        <div className="challenge-content">
                            <div className="question-header" style={{ marginBottom: '16px' }}>
                                <span className="question-counter" style={{ color: 'var(--ue-cyan)', fontSize: '14px', fontWeight: 'bold' }}>
                                    CHALLENGE {currentIndex + 1} OF {challenges.length}
                                </span>
                                <span className="question-points" style={{ fontSize: '14px' }}>{current.points} PTS</span>
                            </div>

                            <div className="glass-card" style={{ padding: '20px', background: 'rgba(255,255,255,0.02)' }}>
                                <p className="challenge-description" style={{ whiteSpace: 'pre-line', fontSize: '14px', lineHeight: '1.6' }}>
                                    {current.description}
                                </p>
                            </div>

                            <div className="expected-behavior" style={{ marginTop: '24px', padding: '16px', background: 'rgba(0,229,255,0.05)', borderRadius: '8px', borderLeft: '3px solid var(--ue-cyan)' }}>
                                <strong style={{ color: 'var(--ue-cyan)' }}>Expected Behavior: </strong>
                                <span style={{ fontSize: '14px' }}>{current.expectedBehavior}</span>
                            </div>

                            {history.length > 0 && (
                                <div className="history-panel" style={{ marginTop: '32px' }}>
                                    <h4 style={{ marginBottom: '12px', color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase' }}>Submission History</h4>
                                    <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontSize: '12px' }}>
                                            <thead style={{ position: 'sticky', top: 0, background: 'var(--bg-primary)', borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}>
                                                <tr>
                                                    <th style={{ padding: '8px' }}>Time</th>
                                                    <th style={{ padding: '8px' }}>Status</th>
                                                    <th style={{ padding: '8px' }}>Score</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {history.map((h) => (
                                                    <tr key={h.submissionId} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                                        <td style={{ padding: '8px' }}>{new Date(h.submissionTime).toLocaleTimeString()}</td>
                                                        <td style={{ padding: '8px', color: h.isCorrect ? 'var(--ue-neon)' : 'var(--accent-red)' }}>
                                                            {h.isCorrect ? 'Correct' : 'Failed'}
                                                        </td>
                                                        <td style={{ padding: '8px' }}>{h.score}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Right Pane: IDE Section */}
                <div className="pane-right" style={{ display: 'flex', flexDirection: 'column' }}>
                    {current && (
                        <div className="ide-content" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                            <div className="ide-toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <select
                                    className="language-select"
                                    style={{ padding: '6px 12px', height: 'auto', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '4px' }}
                                    value={selectedLanguage}
                                    onChange={(e) => handleLanguageChange(e.target.value as ProgrammingLanguage)}
                                >
                                    <option value={ProgrammingLanguage.PYTHON}>Python</option>
                                    <option value={ProgrammingLanguage.JAVA}>Java</option>
                                    <option value={ProgrammingLanguage.C}>C</option>
                                    <option value={ProgrammingLanguage.CPP}>C++</option>
                                </select>
                                <button
                                    className="btn btn-ghost"
                                    style={{ padding: '6px 16px', fontSize: '12px' }}
                                    onClick={() => setCode(current.buggyCodes?.[selectedLanguage] || current.buggyCode)}
                                >
                                    Reset
                                </button>
                            </div>

                            <div className="code-editor-wrapper" style={{ flex: 1, minHeight: '300px', display: 'flex', flexDirection: 'column' }}>
                                <div className="code-editor" style={{ flex: 1 }}>
                                    <textarea
                                        id="debug-code-editor"
                                        value={code}
                                        onChange={(e) => setCode(e.target.value)}
                                        spellCheck={false}
                                        style={{ height: '100%', width: '100%', fontFamily: 'var(--font-mono)', fontSize: '14px', background: '#0d1117', color: '#e6edf3', padding: '16px', border: '1px solid var(--border-color)', borderRadius: '4px', resize: 'none' }}
                                    />
                                </div>
                            </div>

                            <div className="execution-result" style={{ marginTop: '20px', minHeight: '100px' }}>
                                {result && (
                                    <div className={`result-banner ${result.correct ? 'correct' : 'incorrect'}`} style={{ marginBottom: '16px' }}>
                                        {result.correct ? '✅ Bug Fixed!' : '❌ Still has bugs'} — Score: +{result.score} pts
                                    </div>
                                )}

                                {runResult && (
                                    <div className="test-results" style={{ marginBottom: '16px' }}>
                                        {runResult.testResults.map((tr, i) => (
                                            <div
                                                key={i}
                                                className={`test-result-item ${tr.passed ? 'passed' : 'failed'}`}
                                                style={{ fontSize: '12px', padding: '10px', background: 'rgba(0,0,0,0.3)', borderRadius: '4px', borderLeft: `3px solid ${tr.passed ? 'var(--ue-neon)' : 'var(--accent-red)'}`, marginBottom: '8px' }}
                                            >
                                                <div style={{ fontWeight: 'bold' }}>{tr.passed ? '✅ Passed' : '❌ Failed'}</div>
                                                <div style={{ opacity: 0.8 }}>Input: {tr.input} | Expected: {tr.expectedOutput} | Output: {tr.actualOutput}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="question-actions" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: 'auto' }}>
                                <button
                                    className="btn btn-run-glow"
                                    onClick={handleRun}
                                    disabled={running || submitting || !code.trim()}
                                    style={{ padding: '12px' }}
                                >
                                    {running ? 'Running...' : 'Run Code'}
                                </button>
                                <button
                                    className="btn btn-submit-glow"
                                    onClick={handleSubmit}
                                    disabled={submitting || running || !code.trim()}
                                    style={{ padding: '12px' }}
                                >
                                    {submitting ? 'Validating...' : 'Submit Fix'}
                                </button>
                            </div>

                            <div style={{ marginTop: '16px' }}>
                                <button className="btn btn-ghost" onClick={handleNext} style={{ width: '100%', fontSize: '13px' }}>
                                    {completedIds.length >= challenges.length ? 'Next Section →' : 'Next Challenge →'}
                                </button>
                            </div>

                            <div className="section-navigation" style={{ display: 'flex', gap: '10px', marginTop: '40px', opacity: 0.8 }}>
                                <button
                                    className="btn btn-outline"
                                    onClick={() => handleSectionJump(AssessmentSection.MCQ)}
                                    style={{ flex: 1, fontSize: '13px', paddingTop: '10px', paddingBottom: '10px' }}
                                >
                                    ← Back to MCQ
                                </button>
                                <button
                                    className="btn btn-primary"
                                    onClick={() => handleSectionJump(AssessmentSection.CODING)}
                                    style={{ flex: 1, fontSize: '13px', paddingTop: '10px', paddingBottom: '10px' }}
                                >
                                    Skip to Coding →
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
