import { Quiz, FullQuizQuestion, QuizAttemptFull, AIEvaluation, QuizAnalytics, QuizQuestionType } from '../types/index.js';
export declare function validateQuizQuestions(questions: FullQuizQuestion[]): {
    valid: boolean;
    errors: string[];
};
export declare function createQuiz(teacherId: string, data: {
    sessionId: string;
    title: string;
    topic: string;
    description?: string;
    duration: number;
    difficulty: 'easy' | 'medium' | 'hard';
    questions: Omit<FullQuizQuestion, 'id' | 'quizId' | 'order'>[];
}): Promise<Quiz>;
export declare function generateAIQuiz(teacherId: string, data: {
    sessionId: string;
    topic: string;
    count: number;
    difficulty: 'easy' | 'medium' | 'hard';
    questionType: QuizQuestionType;
    description?: string;
    objectives?: string;
}): Promise<Quiz>;
export declare function updateQuizQuestions(quizId: string, teacherId: string, questions: FullQuizQuestion[]): Promise<Quiz>;
export declare function publishQuiz(quizId: string, teacherId: string): Promise<Quiz>;
export declare function submitQuizFull(quizId: string, data: {
    studentId: string;
    studentName: string;
    answers: {
        questionId: string;
        answer: string;
    }[];
    startedAt: string;
}): Promise<QuizAttemptFull>;
export declare function getQuizAnalyticsFull(quizId: string): Promise<QuizAnalytics>;
export declare function getTeacherReviewQueue(teacherId: string): Promise<AIEvaluation[]>;
export declare function overrideAIScore(evaluationId: string, teacherId: string, newScore: number, reason: string): Promise<AIEvaluation>;
export declare function generateQuizFromMaterial(teacherId: string, data: {
    sessionId: string;
    documentId: string;
    count: number;
    difficulty: 'easy' | 'medium' | 'hard';
    questionType: QuizQuestionType;
}): Promise<Quiz>;
