import { AnonymousQuestion, QuizQuestion } from '../types/index.js';
/**
 * Sends a prompt to the IBM watsonx.ai text generation service.
 */
export declare function generateText(prompt: string, maxTokens?: number): Promise<string>;
export interface WatsonxReportData {
    summary: string;
    mostDifficultTopic: string;
    mostAskedQuestion: string;
    mostConfusedConcept: string;
    recommendations: string[];
    quiz: QuizQuestion[];
    homeworkSuggestions: string[];
    revisionNotes: string;
}
export declare function generateWatsonxFullReport(sessionData: {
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
}): Promise<WatsonxReportData>;
export interface WatsonxStudentReportData {
    lectureSummary: string;
    aiExplanation: string;
    quiz: QuizQuestion[];
    revisionNotes: string;
    practiceQuestions: QuizQuestion[];
    recommendedResources: string[];
}
export declare function generateWatsonxStudentReport(topic: string, subject: string, questions: string[]): Promise<WatsonxStudentReportData>;
