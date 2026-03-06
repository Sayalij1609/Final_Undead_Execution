import axios from 'axios';
import {
    ProgrammingLanguage,
    AppError,
    ErrorCodes,
    LANGUAGE_VERSIONS,
    WandboxExecuteRequest,
    WandboxExecuteResponse
} from '../types';

export interface ExecutionResult {
    stdout: string;
    stderr: string;
    exitCode: number;
    compilationError?: string;
}

const WANDBOX_API_URL = 'https://wandbox.org/api/compile.json';

export async function executeCode(
    sourceCode: string,
    language: ProgrammingLanguage,
    stdin: string = ''
): Promise<ExecutionResult> {
    const langConfig = LANGUAGE_VERSIONS[language];

    if (!langConfig) {
        throw new AppError(400, ErrorCodes.CODE_UNSUPPORTED_LANG, `Unsupported language: ${language}`);
    }

    const payload: WandboxExecuteRequest = {
        compiler: langConfig.wandboxCompiler,
        code: sourceCode,
        stdin: stdin || undefined
    };

    try {
        const response = await axios.post<WandboxExecuteResponse>(
            WANDBOX_API_URL,
            payload,
            { headers: { 'Content-Type': 'application/json' } }
        );

        const data = response.data;

        // Wandbox returns status "0" for success, or other strings/numbers for errors
        const isSuccess = data.status === "0";
        const hasCompilerError = Boolean(data.compiler_error);

        if (hasCompilerError) {
            return {
                stdout: '',
                stderr: '',
                exitCode: 1,
                compilationError: data.compiler_error || data.compiler_message || 'Compilation Error'
            };
        }

        let runtimeError = data.program_error || '';
        if (!runtimeError && data.signal) {
            runtimeError = `Terminated by signal: ${data.signal}`;
        }

        // Also capture normal stderr if no explicit error/signal is thrown but stderr output exists
        if (!runtimeError && data.program_message && data.program_message !== data.program_output) {
            // Wandbox sometimes conflates program_message with program_output + stderr.
            // If we want pure stderr, we might have to be careful, but returning program_error is usually enough.
            // Just ensure exitCode is strict.
        }

        let exitCode = isSuccess ? 0 : 1;
        // If wandbox returns a specific status string that is a number
        if (data.status && data.status !== "0" && !isNaN(Number(data.status))) {
            exitCode = Number(data.status);
        }

        // Program runtime error or success
        return {
            stdout: data.program_output || '',
            stderr: runtimeError || (exitCode !== 0 ? 'Exited with non-zero status' : ''),
            exitCode: exitCode
        };

    } catch (error: any) {
        console.error('Code Execution API Error:', error?.response?.data || error.message);
        throw new AppError(
            500,
            ErrorCodes.CODE_API_ERROR,
            'Failed to execute code via online compiler API'
        );
    }
}

export function getSupportedLanguages(): ProgrammingLanguage[] {
    return Object.values(ProgrammingLanguage);
}
