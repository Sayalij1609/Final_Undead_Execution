import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { type TaskInfo, AssessmentSection } from '../types';
import * as api from '../api/client';

export default function TaskInformationView() {
    const { setCurrentSection, startTimer } = useAuth();
    const [taskInfo, setTaskInfo] = useState<TaskInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [acknowledging, setAcknowledging] = useState(false);

    useEffect(() => {
        api.getTaskInfo().then((info) => {
            setTaskInfo(info);
            setLoading(false);
        });
    }, []);

    const handleAcknowledge = async () => {
        if (acknowledging) return; // Prevent duplicate clicks
        setAcknowledging(true);
        try {
            await api.acknowledgeTaskInfo();
            startTimer();
            setCurrentSection(AssessmentSection.MCQ);
        } catch (err: any) {
            console.error(err);
            // If the error indicates it's already acknowledged, just proceed
            if (err.message?.includes('already acknowledged')) {
                startTimer();
                setCurrentSection(AssessmentSection.MCQ);
                return;
            }
            setAcknowledging(false);
        }
    };

    if (loading || !taskInfo) {
        return (
            <div className="loading-spinner">
                <div className="spinner" />
            </div>
        );
    }

    return (
        <div className="task-info-container container">
            <div className="task-info-header">
                <h1>{taskInfo.title}</h1>
                <p>{taskInfo.description}</p>
            </div>

            <div className="glass-card" style={{ marginBottom: '32px' }}>
                <h2 className="section-title" style={{ marginBottom: '20px' }}>📊 Assessment Structure</h2>
                <div className="structure-grid">
                    {taskInfo.structure.map((s: any) => (
                        <div className="structure-card" key={s.section}>
                            <h3>{s.section.replace('_', ' ')}</h3>
                            <div className="stat">{s.questionCount}</div>
                            <div className="sublabel">{s.pointsPerQuestion} pts each</div>
                        </div>
                    ))}
                    <div className="structure-card">
                        <h3>Total Points</h3>
                        <div className="stat">{taskInfo.totalPoints}</div>
                        <div className="sublabel">maximum score</div>
                    </div>
                </div>
            </div>

            <div className="glass-card" style={{ marginBottom: '24px' }}>
                <h2 className="section-title">📋 Assessment Rules</h2>
                <ul className="rules-list">
                    {taskInfo.rules.map((rule: string, i: number) => (
                        <li key={i}>
                            <span className="rule-icon">→</span>
                            {rule}
                        </li>
                    ))}
                </ul>
            </div>

            <div className="task-info-footer">
                <button
                    id="acknowledge-button"
                    className="btn btn-primary"
                    onClick={handleAcknowledge}
                    disabled={acknowledging}
                    style={{ padding: '16px 48px', fontSize: '16px' }}
                >
                    {acknowledging ? 'Starting...' : 'I Understand — Start Assessment →'}
                </button>
            </div>
        </div>
    );
}
