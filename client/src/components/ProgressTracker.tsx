import React from 'react';
import { AssessmentSection } from '../types';
import { useAuth } from '../context/AuthContext';

const STEPS = [
    { section: AssessmentSection.TASK_INFO, label: 'Info', num: 1 },
    { section: AssessmentSection.MCQ, label: 'MCQ', num: 2 },
    { section: AssessmentSection.DEBUGGING, label: 'Debug', num: 3 },
    { section: AssessmentSection.CODING, label: 'Code', num: 4 },
    { section: AssessmentSection.COMPLETE, label: 'Done', num: 5 },
];

const SECTION_ORDER = [
    AssessmentSection.TASK_INFO,
    AssessmentSection.MCQ,
    AssessmentSection.DEBUGGING,
    AssessmentSection.CODING,
    AssessmentSection.COMPLETE,
];

export default function ProgressTracker() {
    const { currentSection } = useAuth();
    const currentIdx = SECTION_ORDER.indexOf(currentSection);

    return (
        <div className="progress-tracker">
            {STEPS.map((step, i) => {
                const isActive = step.section === currentSection;
                const isCompleted = SECTION_ORDER.indexOf(step.section) < currentIdx;

                return (
                    <React.Fragment key={step.section}>
                        <div className="progress-step">
                            <div
                                className={`step-indicator ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''
                                    }`}
                            >
                                {isCompleted ? '✓' : step.num}
                            </div>
                            <span className={`step-label ${isActive ? 'active' : ''}`}>
                                {step.label}
                            </span>
                        </div>
                        {i < STEPS.length - 1 && (
                            <div className={`step-connector ${isCompleted ? 'completed' : ''}`} />
                        )}
                    </React.Fragment>
                );
            })}
        </div>
    );
}
