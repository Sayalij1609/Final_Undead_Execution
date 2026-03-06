import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { type MCQQuestion, type SubmissionResponse, AssessmentSection } from '../types';
import * as api from '../api/client';

export default function MCQView() {
    const { setCurrentSection, refreshProgress, refreshLeaderboard } = useAuth();
    const [questions, setQuestions] = useState<MCQQuestion[]>([]);
    const [completedIds, setCompletedIds] = useState<string[]>([]);
    const [questionStates, setQuestionStates] = useState<Record<string, 'correct' | 'incorrect'>>({});
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [result, setResult] = useState<SubmissionResponse | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadQuestions();
    }, []);

    const loadQuestions = async () => {
        try {
            const data = await api.getMCQQuestions();
            setQuestions(data.questions);
            setCompletedIds(data.completedIds);
            if (data.submissionStates) {
                setQuestionStates(data.submissionStates);
            }
            // Start at first unanswered question
            const firstUnanswered = data.questions.findIndex(
                (q) => !data.completedIds.includes(q.questionId)
            );
            setCurrentIndex(firstUnanswered >= 0 ? firstUnanswered : 0);
            setLoading(false);
        } catch (err: any) {
            // If we get a 403, section has changed
            if (err.message?.includes('current state')) {
                setCurrentSection(AssessmentSection.DEBUGGING);
            }
        }
    };

    const handleSubmit = async () => {
        if (!selectedAnswer || !questions[currentIndex]) return;
        setSubmitting(true);

        try {
            const res = await api.submitMCQAnswer(questions[currentIndex].questionId, selectedAnswer);
            setResult(res);
            setCompletedIds((prev) => [...prev, questions[currentIndex].questionId]);
            setQuestionStates((prev) => ({
                ...prev,
                [questions[currentIndex].questionId]: res.correct ? 'correct' : 'incorrect',
            }));
            await refreshLeaderboard();
        } catch (err: any) {
            console.error(err);
        } finally {
            setSubmitting(false);
        }
    };

    const handleNext = async () => {
        setResult(null);
        setSelectedAnswer(null);

        // Check if all questions answered
        const updatedCompleted = completedIds;
        const nextUnanswered = questions.findIndex(
            (q, i) => i > currentIndex && !updatedCompleted.includes(q.questionId)
        );

        if (nextUnanswered >= 0) {
            setCurrentIndex(nextUnanswered);
        } else if (updatedCompleted.length >= questions.length) {
            // All MCQ done, check if backend moved to debugging
            await refreshProgress();
            setCurrentSection(AssessmentSection.DEBUGGING);
        } else {
            // Find any unanswered
            const anyUnanswered = questions.findIndex(
                (q) => !updatedCompleted.includes(q.questionId)
            );
            if (anyUnanswered >= 0) {
                setCurrentIndex(anyUnanswered);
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

    const currentQ = questions[currentIndex];
    const isCompleted = completedIds.includes(currentQ?.questionId);

    return (
        <div className="mcq-container assessment-full-width">
            <div className="assessment-split-container">
                {/* Left Pane: Question Section */}
                <div className="pane-left">
                    <h2 className="section-title">📝 Multiple Choice Questions</h2>
                    <p className="section-subtitle">
                        Answer each question carefully. Once you submit an answer of mcq, you cannot change it.
                    </p>

                    {/* Question Navigation */}
                    <div className="question-nav" style={{ marginBottom: '24px' }}>
                        {questions.map((q, i) => {
                            const state = questionStates[q.questionId];
                            let stateClass = 'nav-default';
                            if (state === 'correct') stateClass = 'nav-correct';
                            else if (state === 'incorrect') stateClass = 'nav-incorrect';

                            return (
                                <button
                                    key={q.questionId}
                                    className={`question-nav-btn ${i === currentIndex ? 'active' : ''} ${stateClass}`}
                                    onClick={() => {
                                        if (!result) {
                                            setCurrentIndex(i);
                                            setSelectedAnswer(null);
                                            setResult(null);
                                        }
                                    }}
                                >
                                    {i + 1}
                                </button>
                            );
                        })}
                    </div>

                    {currentQ && (
                        <div className="question-content">
                            <div className="question-header" style={{ marginBottom: '16px' }}>
                                <span className="question-counter" style={{ color: 'var(--ue-cyan)', fontSize: '14px', fontWeight: 'bold' }}>
                                    QUESTION {currentIndex + 1} OF {questions.length}
                                </span>
                                <span className="question-points" style={{ fontSize: '14px' }}>{currentQ.points} PTS</span>
                            </div>
                            <h3 className="question-text" style={{ whiteSpace: 'pre-line', fontSize: '1.2rem', lineHeight: '1.6', color: 'var(--text-primary)' }}>
                                {currentQ.questionText}
                            </h3>
                        </div>
                    )}
                </div>

                {/* Right Pane: Interaction Section */}
                <div className="pane-right">
                    {currentQ && (
                        <div className="interaction-content">
                            <div className="pane-title">
                                <h4 style={{ color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '2px', fontSize: '12px' }}>
                                    Select the correct option
                                </h4>
                            </div>

                            {result && (
                                <div className={`result-banner ${result.correct ? 'correct' : 'incorrect'}`} style={{ marginBottom: '24px' }}>
                                    {result.correct ? '✅ Correct!' : '❌ Incorrect'} — Score: +{result.score} pts
                                    (Total: {result.totalScore})
                                </div>
                            )}

                            <div className="options-list">
                                {currentQ.options.map((opt) => (
                                    <div
                                        key={opt.optionId}
                                        className={`option-item ${selectedAnswer === opt.optionId ? 'selected' : ''
                                            } ${result ? 'disabled' : ''} ${result && result.correct && selectedAnswer === opt.optionId ? 'correct' : ''
                                            } ${result && !result.correct && selectedAnswer === opt.optionId ? 'incorrect' : ''
                                            }`}
                                        onClick={() => {
                                            if (!result && !isCompleted) setSelectedAnswer(opt.optionId);
                                        }}
                                        style={{ marginBottom: '12px', padding: '16px', background: 'rgba(255,255,255,0.03)' }}
                                    >
                                        <span className="option-letter">{opt.optionId}</span>
                                        <span className="option-text">{opt.optionText}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="question-actions" style={{ marginTop: '32px' }}>
                                {!result && !isCompleted ? (
                                    <button
                                        id="submit-mcq-button"
                                        className="btn btn-primary"
                                        onClick={handleSubmit}
                                        disabled={!selectedAnswer || submitting}
                                        style={{ width: '100%' }}
                                    >
                                        {submitting ? 'Submitting...' : 'Submit Answer'}
                                    </button>
                                ) : (
                                    <button className="btn btn-success" onClick={handleNext} style={{ width: '100%' }}>
                                        {completedIds.length >= questions.length ? 'Next Section →' : 'Next Question →'}
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="section-navigation" style={{ display: 'flex', gap: '10px', marginTop: '60px', opacity: 0.8 }}>
                        <button
                            className="btn btn-outline"
                            onClick={() => handleSectionJump(AssessmentSection.TASK_INFO)}
                            style={{ flex: 1, fontSize: '13px', paddingTop: '10px', paddingBottom: '10px' }}
                        >
                            ← Back to Intro
                        </button>
                        <button
                            className="btn btn-primary"
                            onClick={() => handleSectionJump(AssessmentSection.DEBUGGING)}
                            style={{ flex: 1, fontSize: '13px', paddingTop: '10px', paddingBottom: '10px' }}
                        >
                            Skip to Debugging →
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
