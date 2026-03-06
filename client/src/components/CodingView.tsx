import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
    type CodingProblem,
    ProgrammingLanguage,
    type SubmissionResponse,
    AssessmentSection,
} from '../types';
import type { TestResult } from '../types';
import * as api from '../api/client';

const LANGUAGE_LABELS: Record<ProgrammingLanguage, string> = {
    [ProgrammingLanguage.PYTHON]: 'Python',
    [ProgrammingLanguage.JAVA]: 'Java',
    [ProgrammingLanguage.C]: 'C',
    [ProgrammingLanguage.CPP]: 'C++',
    [ProgrammingLanguage.JAVASCRIPT]: 'JavaScript',
};

const STARTER_CODE: Record<ProgrammingLanguage, string> = {
    [ProgrammingLanguage.PYTHON]: `import sys

def solve():
    # Read input
    # Write your solution here
    pass

solve()`,
    [ProgrammingLanguage.JAVA]: `import java.util.Scanner;

class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // Read input and write your solution here
    }
}`,
    [ProgrammingLanguage.C]: `#include <stdio.h>

int main() {
    // Read input and write your solution here
    return 0;
}`,
    [ProgrammingLanguage.CPP]: `#include <iostream>
using namespace std;

int main() {
    // Read input and write your solution here
    return 0;
}`,
    [ProgrammingLanguage.JAVASCRIPT]: `const fs = require('fs');
const input = fs.readFileSync('/dev/stdin', 'utf-8').trim();

// Write your solution here
`,
};

export default function CodingView() {
    const { setCurrentSection, refreshProgress, refreshLeaderboard } = useAuth();
    const [problems, setProblems] = useState<CodingProblem[]>([]);
    const [completedIds, setCompletedIds] = useState<string[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [language, setLanguage] = useState<ProgrammingLanguage>(ProgrammingLanguage.PYTHON);
    const [code, setCode] = useState(STARTER_CODE[ProgrammingLanguage.PYTHON]);
    const [result, setResult] = useState<SubmissionResponse | null>(null);
    const [runResult, setRunResult] = useState<{ testResults: TestResult[] } | null>(null);
    const [history, setHistory] = useState<Array<{ submissionId: string; isCorrect: boolean; score: number; language: string; submissionTime: string }>>([]);
    const [submitting, setSubmitting] = useState(false);
    const [running, setRunning] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadProblems();
    }, []);

    useEffect(() => {
        if (problems[currentIndex]) {
            loadHistory(problems[currentIndex].problemId);
        }
    }, [currentIndex, problems]);

    const loadHistory = async (problemId: string) => {
        try {
            const h = await api.getCodingHistory(problemId);
            setHistory(h);
        } catch (err) {
            console.error('Failed to load history', err);
        }
    };

    const loadProblems = async () => {
        try {
            const data = await api.getCodingProblems();
            setProblems(data.problems);
            setCompletedIds(data.completedIds);
            const firstUnanswered = data.problems.findIndex(
                (p) => !data.completedIds.includes(p.problemId)
            );
            setCurrentIndex(firstUnanswered >= 0 ? firstUnanswered : 0);
            setLoading(false);
        } catch (err: any) {
            if (err.message?.includes('current state')) {
                setCurrentSection(AssessmentSection.COMPLETE);
            }
        }
    };

    const handleLanguageChange = (lang: ProgrammingLanguage) => {
        setLanguage(lang);
        setCode(STARTER_CODE[lang]);
    };

    const handleRun = async () => {
        if (!problems[currentIndex]) return;
        setRunning(true);
        setRunResult(null);
        setResult(null);
        try {
            const res = await api.runCodingCode(
                problems[currentIndex].problemId,
                code,
                language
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
        if (!problems[currentIndex]) return;
        setSubmitting(true);
        setResult(null);
        setRunResult(null);
        try {
            const res = await api.submitCodingSolution(
                problems[currentIndex].problemId,
                code,
                language
            );
            setResult(res);
            if (!completedIds.includes(problems[currentIndex].problemId) && res.correct) {
                setCompletedIds((prev) => [...prev, problems[currentIndex].problemId]);
            }
            await refreshLeaderboard();
            await loadHistory(problems[currentIndex].problemId);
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
        setCode(STARTER_CODE[language]);

        const nextUnanswered = problems.findIndex(
            (p, i) => i > currentIndex && !completedIds.includes(p.problemId)
        );

        if (nextUnanswered >= 0) {
            setCurrentIndex(nextUnanswered);
        } else if (completedIds.length >= problems.length) {
            await refreshProgress();
            setCurrentSection(AssessmentSection.COMPLETE);
        } else {
            const any = problems.findIndex((p) => !completedIds.includes(p.problemId));
            if (any >= 0) setCurrentIndex(any);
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

    const current = problems[currentIndex];

    return (
        <div className="coding-container assessment-full-width">
            <div className="assessment-split-container">
                {/* Left Pane: Problem Details */}
                <div className="pane-left">
                    <h2 className="section-title">💻 Coding Problems</h2>
                    <p className="section-subtitle">
                        Solve each problem in your preferred language.
                    </p>

                    {/* Navigation */}
                    <div className="question-nav" style={{ marginBottom: '24px' }}>
                        {problems.map((p, i) => (
                            <button
                                key={p.problemId}
                                className={`question-nav-btn ${i === currentIndex ? 'active' : ''} ${completedIds.includes(p.problemId) ? 'completed' : ''
                                    }`}
                                onClick={() => {
                                    setCurrentIndex(i);
                                    setCode(STARTER_CODE[language]);
                                    setResult(null);
                                    setRunResult(null);
                                }}
                                style={{ width: 'auto', padding: '8px 16px' }}
                            >
                                {p.title}
                            </button>
                        ))}
                    </div>

                    {current && (
                        <div className="problem-content">
                            <div className="question-header" style={{ marginBottom: '16px' }}>
                                <h3 className="problem-title" style={{ color: 'var(--ue-neon)', fontSize: '1.2rem' }}>{current.title}</h3>
                                <span className="question-points" style={{ fontSize: '14px' }}>{current.points} PTS</span>
                            </div>

                            <p className="problem-description" style={{ whiteSpace: 'pre-line', fontSize: '14px', lineHeight: '1.6', color: 'var(--text-secondary)' }}>
                                {current.description}
                            </p>

                            <div style={{ marginTop: '24px' }}>
                                <h4 style={{ fontSize: '12px', marginBottom: '8px', color: 'var(--ue-cyan)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                                    Constraints
                                </h4>
                                <ul className="constraints-list" style={{ paddingLeft: '20px', fontSize: '13px', opacity: 0.8 }}>
                                    {current.constraints.map((c, i) => (
                                        <li key={i} style={{ marginBottom: '4px' }}>{c}</li>
                                    ))}
                                </ul>
                            </div>

                            <div className="examples-section" style={{ marginTop: '32px' }}>
                                {current.examples.map((ex, i) => (
                                    <div key={i} style={{ marginBottom: '24px' }}>
                                        <h4 style={{ fontSize: '12px', marginBottom: '12px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                                            Example {i + 1}
                                        </h4>
                                        <div className="example-block" style={{ background: 'rgba(0,0,0,0.3)', padding: '16px', borderRadius: '8px' }}>
                                            <div style={{ marginBottom: '8px' }}>
                                                <div style={{ color: 'var(--ue-cyan)', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>Input</div>
                                                <pre style={{ margin: 0, fontSize: '13px', color: 'var(--text-primary)' }}>{ex.input}</pre>
                                            </div>
                                            <div>
                                                <div style={{ color: 'var(--ue-neon)', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', marginBottom: '4px' }}>Output</div>
                                                <pre style={{ margin: 0, fontSize: '13px', color: 'var(--text-primary)' }}>{ex.output}</pre>
                                            </div>
                                            {ex.explanation && (
                                                <p style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic' }}>{ex.explanation}</p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Pane: IDE Section */}
                <div className="pane-right" style={{ display: 'flex', flexDirection: 'column' }}>
                    {current && (
                        <div className="ide-content" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                            <div className="ide-toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <div style={{ display: 'flex', gap: '12px' }}>
                                    <select
                                        className="language-select"
                                        style={{ padding: '6px 12px', height: 'auto', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', borderRadius: '4px' }}
                                        value={language}
                                        onChange={(e) => handleLanguageChange(e.target.value as ProgrammingLanguage)}
                                    >
                                        {Object.entries(LANGUAGE_LABELS).map(([val, label]) => (
                                            <option key={val} value={val}>{label}</option>
                                        ))}
                                    </select>
                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', alignSelf: 'center' }}>
                                        Time: {current.timeLimit}s | Mem: {current.memoryLimit}MB
                                    </span>
                                </div>
                                <button className="btn btn-ghost" style={{ padding: '6px 16px', fontSize: '12px' }} onClick={() => setCode(STARTER_CODE[language])}>
                                    Reset
                                </button>
                            </div>

                            <div className="code-editor-wrapper" style={{ flex: 1, minHeight: '350px', display: 'flex', flexDirection: 'column' }}>
                                <div className="code-editor" style={{ flex: 1 }}>
                                    <textarea
                                        id="coding-editor"
                                        value={code}
                                        onChange={(e) => setCode(e.target.value)}
                                        spellCheck={false}
                                        style={{ height: '100%', width: '100%', fontFamily: 'var(--font-mono)', fontSize: '14px', background: '#0d1117', color: '#e6edf3', padding: '16px', border: '1px solid var(--border-color)', borderRadius: '4px', resize: 'none' }}
                                    />
                                </div>
                            </div>

                            <div className="execution-result" style={{ marginTop: '20px' }}>
                                {result && (
                                    <div className={`result-banner ${result.correct ? 'correct' : 'incorrect'}`} style={{ marginBottom: '16px' }}>
                                        {result.correct ? '✅ All tests passed!' : '❌ Some tests failed'} — Score: +{result.score} pts
                                    </div>
                                )}

                                {(runResult || result?.testResults) && (
                                    <div className="test-results" style={{ marginBottom: '16px', maxHeight: '200px', overflowY: 'auto' }}>
                                        {(runResult?.testResults || result?.testResults || []).map((tr, i) => (
                                            <div
                                                key={i}
                                                className={`test-result-item ${tr.passed ? 'passed' : 'failed'}`}
                                                style={{ fontSize: '12px', padding: '10px', background: 'rgba(0,0,0,0.3)', borderRadius: '4px', borderLeft: `3px solid ${tr.passed ? 'var(--ue-neon)' : 'var(--accent-red)'}`, marginBottom: '8px' }}
                                            >
                                                <div style={{ fontWeight: 'bold' }}>Test {i + 1}: {tr.passed ? 'Passed' : 'Failed'}{tr.isHidden ? ' (Hidden)' : ''}</div>
                                                {!tr.isHidden && !tr.passed && (
                                                    <div style={{ opacity: 0.8, fontSize: '11px', marginTop: '4px' }}>
                                                        Expected: {tr.expectedOutput} | Got: {tr.actualOutput}
                                                        {tr.error && ` | Error: ${tr.error}`}
                                                    </div>
                                                )}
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
                                    {submitting ? 'Judging...' : 'Submit Solution'}
                                </button>
                            </div>

                            <div style={{ marginTop: '16px' }}>
                                <button className="btn btn-ghost" onClick={handleNext} style={{ width: '100%', fontSize: '13px' }}>
                                    {completedIds.length >= problems.length ? '🏁 Finish Assessment' : 'Next Problem →'}
                                </button>
                            </div>

                            <div className="section-navigation" style={{ display: 'flex', gap: '10px', marginTop: '40px', opacity: 0.8 }}>
                                <button
                                    className="btn btn-outline"
                                    onClick={() => handleSectionJump(AssessmentSection.DEBUGGING)}
                                    style={{ flex: 1, fontSize: '13px', paddingTop: '10px', paddingBottom: '10px' }}
                                >
                                    ← Back to Debugging
                                </button>
                                <button
                                    className="btn btn-success"
                                    onClick={() => handleSectionJump(AssessmentSection.COMPLETE)}
                                    style={{ flex: 1, fontSize: '13px', paddingTop: '10px', paddingBottom: '10px' }}
                                >
                                    🏁 Finish Assessment
                                </button>
                            </div>

                            {history.length > 0 && (
                                <div className="history-link" style={{ marginTop: '12px', textAlign: 'center' }}>
                                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', cursor: 'pointer', textDecoration: 'underline' }}>
                                        View submission history ({history.length})
                                    </span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
