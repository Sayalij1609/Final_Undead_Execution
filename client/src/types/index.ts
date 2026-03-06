export enum AssessmentSection {
    TASK_INFO = 'task_info',
    MCQ = 'mcq',
    DEBUGGING = 'debugging',
    CODING = 'coding',
    COMPLETE = 'complete',
}

export enum ProgrammingLanguage {
    PYTHON = 'python',
    JAVA = 'java',
    C = 'c',
    CPP = 'cpp',
    JAVASCRIPT = 'javascript',
}

export interface MCQOption {
    optionId: string;
    optionText: string;
}

export interface MCQQuestion {
    questionId: string;
    questionText: string;
    options: MCQOption[];
    points: number;
}

export interface DebuggingChallenge {
    challengeId: string;
    description: string;
    buggyCode: string;
    buggyCodes?: Partial<Record<ProgrammingLanguage, string>>;
    language: string;
    expectedBehavior: string;
    points: number;
}

export interface CodingProblem {
    problemId: string;
    title: string;
    description: string;
    constraints: string[];
    examples: { input: string; output: string; explanation: string }[];
    testCases: { input: string; expectedOutput: string; isHidden: boolean }[];
    points: number;
    timeLimit: number;
    memoryLimit: number;
}

export interface TestResult {
    testCaseIndex: number;
    passed: boolean;
    input: string;
    expectedOutput: string;
    actualOutput: string;
    isHidden: boolean;
    error?: string;
}

export interface LeaderboardEntry {
    userId: string;
    totalScore: number;
    lastSubmissionTime: string;
    rank: number;
    questionsCompleted: number;
    violationCount: number;
}

export interface ProgressState {
    userId: string;
    currentRound: string;
    currentSection: AssessmentSection;
    completedQuestions: string[];
    totalQuestions: number;
    percentComplete: number;
}

export interface TaskInfo {
    title: string;
    description: string;
    rules: string[];
    structure: { section: string; questionCount: number; pointsPerQuestion: number }[];
    totalPoints: number;
    timeLimit?: number;
}

export interface SubmissionResponse {
    correct: boolean;
    score: number;
    totalScore: number;
    testResults?: TestResult[];
}
