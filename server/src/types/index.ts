// ==================== ENUMS ====================

export enum AssessmentRound {
    TASK_INFO = 'task_info',
    ASSESSMENT = 'assessment',
}

export enum AssessmentSection {
    TASK_INFO = 'task_info',
    MCQ = 'mcq',
    DEBUGGING = 'debugging',
    CODING = 'coding',
    COMPLETE = 'complete',
}

export enum QuestionType {
    MCQ = 'mcq',
    DEBUGGING = 'debugging',
    CODING = 'coding',
}

export enum ProgrammingLanguage {
    PYTHON = 'python',
    JAVA = 'java',
    C = 'c',
    CPP = 'cpp',
    JAVASCRIPT = 'javascript',
}

// ==================== DATA MODELS ====================

export interface User {
    userId: string;
    sessionToken: string;
    sessionCreatedAt: Date;
    sessionExpiresAt: Date;
}

export interface Session {
    sessionToken: string;
    userId: string;
    currentRound: AssessmentRound;
    currentSection: AssessmentSection;
    createdAt: Date;
    expiresAt: Date;
    isActive: boolean;
    acknowledgedAt?: Date;
    selectedLanguage?: ProgrammingLanguage;
}

export interface MCQOption {
    optionId: string;
    optionText: string;
}

export interface MCQ {
    questionId: string;
    questionText: string;
    options: MCQOption[];
    correctAnswerId: string;
    points: number;
}

export interface TestCase {
    input: string;
    expectedOutput: string;
    isHidden: boolean;
}

export interface DebuggingChallenge {
    challengeId: string;
    description: string;
    buggyCode: string; // Default/Legacy
    buggyCodes?: Partial<Record<ProgrammingLanguage, string>>;
    language: string; // Default/Legacy
    expectedBehavior: string;
    testCases: TestCase[];
    points: number;
}

export interface Example {
    input: string;
    output: string;
    explanation: string;
}

export interface CodingProblem {
    problemId: string;
    title: string;
    description: string;
    constraints: string[];
    examples: Example[];
    testCases: TestCase[];
    points: number;
    timeLimit: number;
    memoryLimit: number;
}

export interface Submission {
    submissionId: string;
    userId: string;
    questionId: string;
    questionType: QuestionType;
    answer: string;
    language?: string;
    isCorrect: boolean;
    score: number;
    submissionTime: Date;
    executionTime?: number;
    executionMemory?: number;
    testResults?: TestResult[];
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
    lastSubmissionTime: Date;
    rank: number;
    questionsCompleted: number;
    violationCount: number;
}

export interface ProgressState {
    userId: string;
    currentRound: AssessmentRound;
    currentSection: AssessmentSection;
    completedQuestions: string[];
    totalQuestions: number;
    percentComplete: number;
}

export interface SectionInfo {
    section: AssessmentSection;
    questionCount: number;
    pointsPerQuestion: number;
}

export interface TaskInfo {
    title: string;
    description: string;
    rules: string[];
    structure: SectionInfo[];
    totalPoints: number;
    timeLimit?: number;
}

// ==================== API TYPES ====================

export interface LoginRequest {
    userId: string;
}

export interface LoginResponse {
    sessionToken: string;
    userId: string;
    expiresAt: string;
}

export interface MCQSubmitRequest {
    questionId: string;
    answerId: string;
}

export interface DebuggingSubmitRequest {
    challengeId: string;
    code: string;
    language: ProgrammingLanguage;
}

export interface CodingSubmitRequest {
    problemId: string;
    code: string;
    language: ProgrammingLanguage;
}

export interface SubmissionResponse {
    correct: boolean;
    score: number;
    totalScore: number;
    testResults?: TestResult[];
}

// ==================== ERROR TYPES ====================

export class AppError extends Error {
    constructor(
        public statusCode: number,
        public errorCode: string,
        message: string
    ) {
        super(message);
        this.name = 'AppError';
    }
}

// Error code constants
export const ErrorCodes = {
    AUTH_INVALID_USER: 'AUTH_001',
    AUTH_SESSION_EXPIRED: 'AUTH_002',
    AUTH_DUPLICATE_SESSION: 'AUTH_003',
    ASSESS_INVALID_ACCESS: 'ASSESS_001',
    ASSESS_NOT_FOUND: 'ASSESS_002',
    ASSESS_INVALID_SUBMISSION: 'ASSESS_003',
    ASSESS_ALREADY_SUBMITTED: 'ASSESS_004',
    CODE_COMPILATION_ERROR: 'CODE_001',
    CODE_RUNTIME_ERROR: 'CODE_002',
    CODE_TIMEOUT: 'CODE_003',
    CODE_MEMORY_LIMIT: 'CODE_004',
    CODE_API_ERROR: 'CODE_005',
    CODE_UNSUPPORTED_LANG: 'CODE_006',
    LEADER_UNAVAILABLE: 'LEADER_001',
    LEADER_CALC_ERROR: 'LEADER_002',
    PROGRESS_NOT_FOUND: 'PROGRESS_001',
    PROGRESS_RESTORE_FAILED: 'PROGRESS_002',
} as const;

// ==================== CODE EXECUTION TYPES ====================

export interface WandboxExecuteRequest {
    compiler: string;
    code: string;
    stdin?: string;
}

export interface WandboxExecuteResponse {
    status: string; // "0" for success, non-zero for failure
    signal?: string;
    compiler_output?: string;
    compiler_error?: string;
    compiler_message?: string;
    program_output?: string;
    program_error?: string;
    program_message?: string;
    permlink?: string;
    url?: string;
}

export const LANGUAGE_VERSIONS: Record<ProgrammingLanguage, { wandboxCompiler: string }> = {
    [ProgrammingLanguage.PYTHON]: { wandboxCompiler: 'cpython-3.11.10' },
    [ProgrammingLanguage.JAVA]: { wandboxCompiler: 'openjdk-jdk-22+36' },
    [ProgrammingLanguage.C]: { wandboxCompiler: 'gcc-12.3.0-c' },
    [ProgrammingLanguage.CPP]: { wandboxCompiler: 'gcc-12.3.0' },
    [ProgrammingLanguage.JAVASCRIPT]: { wandboxCompiler: 'nodejs-20.17.0' },
};
