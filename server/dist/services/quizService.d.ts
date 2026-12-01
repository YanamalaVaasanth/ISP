import { MicroQuiz, MicroQuizQuestion } from '../types/index.js';
export declare function generateTemplateQuestions(topic: string, concept: string | undefined, difficulty: string, count: number, quizId: string, sessionId: string): MicroQuizQuestion[];
export declare function generateMicroQuiz(data: {
    sessionId: string;
    topic: string;
    concept?: string;
    difficulty: 'easy' | 'medium' | 'hard';
    count?: number;
    interventionId?: string;
}): Promise<MicroQuiz>;
export declare function adaptDifficulty(currentDifficulty: 'easy' | 'medium' | 'hard', scorePercent: number): 'easy' | 'medium' | 'hard';
export declare function submitQuizAttempt(data: {
    quizId: string;
    sessionId: string;
    studentId: string;
    answers: {
        questionId: string;
        selectedAnswer: number;
    }[];
}): Promise<{
    score: number;
    total: number;
    correctAnswers: number;
    nextDifficulty: 'easy' | 'medium' | 'hard';
}>;
export declare function getQuizResults(sessionId: string): Promise<{
    avgScore: number;
    totalAttempts: number;
    difficultyBreakdown: Record<string, number>;
}>;
