import { QuizQuestion, AnonymousQuestion, LectureReport, StudentReport } from '../types/index.js';
/**
 * Smart AI Service — works fully standalone with algorithmic generation.
 * When watsonx.ai API key is provided, automatically upgrades to use IBM Granite models.
 */
export declare function clusterQuestions(questions: AnonymousQuestion[]): Map<string, AnonymousQuestion[]>;
export declare function summarizeQuestions(questions: AnonymousQuestion[]): string;
export declare function removeDuplicateQuestions(questions: AnonymousQuestion[]): AnonymousQuestion[];
export declare function detectDifficulty(understandingScores: number[], questionCount: number, topic: string): {
    difficulty: 'easy' | 'moderate' | 'hard' | 'very-hard';
    reason: string;
};
export declare function generateRecommendations(score: number, trend: number[], questionCount: number, topic: string): string[];
export declare function generateLectureSummary(topic: string, subject: string, duration: number, avgScore: number, totalStudents: number, questionCount: number, topQuestions: string[]): string;
export declare function generateQuiz(topic: string, subject: string): QuizQuestion[];
export declare function generatePracticeQuestions(topic: string, subject: string): QuizQuestion[];
export declare function generateRevisionNotes(topic: string, subject: string, questions: string[]): string;
export declare function generateFullReport(sessionData: {
    topic: string;
    subject: string;
    duration: number;
    totalStudents: number;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    avgScore: number;
    understandingTrend: number[];
    questions: AnonymousQuestion[];
    feedbackCounts: {
        understand: number;
        needExample: number;
        dontUnderstand: number;
    };
}): Promise<LectureReport>;
export declare function generateStudentReport(topic: string, subject: string, questions: string[]): Promise<StudentReport>;
