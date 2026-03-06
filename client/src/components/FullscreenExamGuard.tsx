import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { reportViolation } from '../api/client';

interface Props {
    children: React.ReactNode;
}

export default function FullscreenExamGuard({ children }: Props) {
    const { deductScore } = useAuth();

    const [examStarted, setExamStarted] = useState(false);
    const [isViolation, setIsViolation] = useState(false);
    const [violationCount, setViolationCount] = useState(0);
    const [tabWarning, setTabWarning] = useState(false);

    // Ref to prevent double-counting the initial fullscreen entry as a violation
    const examStartedRef = useRef(false);

    /* ── Enter fullscreen ── */
    const enterFullscreen = useCallback(async () => {
        try {
            await document.documentElement.requestFullscreen();
        } catch (err) {
            console.warn('Fullscreen request failed:', err);
        }
    }, []);

    /* ── Start exam handler ── */
    const handleStartExam = useCallback(async () => {
        await enterFullscreen();
        examStartedRef.current = true;
        setExamStarted(true);
        setIsViolation(false);
    }, [enterFullscreen]);

    /* ── Return to fullscreen after violation ── */
    const handleReturnFullscreen = useCallback(async () => {
        await enterFullscreen();
        setIsViolation(false);
    }, [enterFullscreen]);

    /* ── Fullscreen change detection ── */
    useEffect(() => {
        if (!examStarted) return;

        const onFullscreenChange = () => {
            if (!document.fullscreenElement && examStartedRef.current) {
                setIsViolation(true);
                setViolationCount((c) => c + 1);
                reportViolation('fullscreen_exit');
            }
        };

        document.addEventListener('fullscreenchange', onFullscreenChange);
        return () => {
            document.removeEventListener('fullscreenchange', onFullscreenChange);
        };
    }, [examStarted, deductScore]);

    /* ── Tab visibility change detection ── */
    useEffect(() => {
        if (!examStarted) return;

        const onVisibilityChange = () => {
            if (document.hidden) {
                setViolationCount((c) => c + 1);
                setTabWarning(true);
                reportViolation('tab_switch');
                // Auto-hide warning after 4 seconds
                setTimeout(() => setTabWarning(false), 4000);
            }
        };

        document.addEventListener('visibilitychange', onVisibilityChange);
        return () => {
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [examStarted, deductScore]);

    /* ── Guidelines Modal (before exam starts) ── */
    if (!examStarted) {
        return (
            <div className="fs-modal-overlay" id="fs-guidelines-overlay">
                <div className="fs-modal fs-modal--guidelines">
                    <div className="fs-modal__icon">🛡️</div>
                    <h2 className="fs-modal__title">Exam Guidelines</h2>
                    <p className="fs-modal__subtitle">Please read carefully before starting</p>

                    <div className="fs-modal__rules">
                        <div className="fs-modal__rule">
                            <span className="fs-modal__rule-icon">🖥️</span>
                            <span>This exam runs in <strong>Fullscreen mode</strong>. Your browser will enter fullscreen when you start.</span>
                        </div>
                        <div className="fs-modal__rule">
                            <span className="fs-modal__rule-icon">🚫</span>
                            <span>Pressing <strong>ESC</strong> or exiting fullscreen is <strong>not allowed</strong>.</span>
                        </div>
                        <div className="fs-modal__rule">
                            <span className="fs-modal__rule-icon">🔄</span>
                            <span>Switching tabs is monitored. Please stay focused on the exam.</span>
                        </div>
                        <div className="fs-modal__rule">
                            <span className="fs-modal__rule-icon">✅</span>
                            <span>The exam will <strong>NOT</strong> terminate — you can always continue after a violation.</span>
                        </div>
                    </div>

                    <button
                        id="fs-start-btn"
                        className="fs-modal__btn fs-modal__btn--start"
                        onClick={handleStartExam}
                    >
                        <span className="fs-modal__btn-icon">🚀</span>
                        Start Fullscreen Exam
                    </button>
                </div>
            </div>
        );
    }

    /* ── Exam started: show content with possible violation overlay ── */
    return (
        <>
            {/* Exam content — blurred when violated */}
            <div className={isViolation ? 'fs-exam-content fs-exam-content--blurred' : 'fs-exam-content'}>
                {children}
            </div>

            {/* Blocking modal on fullscreen exit */}
            {isViolation && (
                <div className="fs-modal-overlay fs-modal-overlay--violation" id="fs-violation-overlay">
                    <div className="fs-modal fs-modal--violation">
                        <div className="fs-modal__icon fs-modal__icon--warning">⚠️</div>
                        <h2 className="fs-modal__title fs-modal__title--warning">Fullscreen Exited!</h2>
                        <p className="fs-modal__subtitle">
                            You exited fullscreen mode. Please return to resume the exam.
                        </p>
                        <p className="fs-modal__violation-count">
                            Total violations: <strong>{violationCount}</strong>
                        </p>
                        <p className="fs-modal__subtitle" style={{ fontSize: '13px', marginTop: '4px' }}>
                            Click below to return to fullscreen and resume the exam.
                        </p>
                        <button
                            id="fs-return-btn"
                            className="fs-modal__btn fs-modal__btn--return"
                            onClick={handleReturnFullscreen}
                        >
                            <span className="fs-modal__btn-icon">🔒</span>
                            Return to Fullscreen
                        </button>
                    </div>
                </div>
            )}

            {/* Tab switch warning toast */}
            {tabWarning && (
                <div className="fs-warning-toast" id="fs-tab-warning">
                    <span className="fs-warning-toast__icon">👁️</span>
                    <span>Tab switch detected! Please stay on this tab.</span>
                </div>
            )}
        </>
    );
}
