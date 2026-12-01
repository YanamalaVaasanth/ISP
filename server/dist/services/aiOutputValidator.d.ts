import { z, ZodSchema } from 'zod';
export declare const quizQuestionSchema: z.ZodObject<{
    question: z.ZodString;
    options: z.ZodArray<z.ZodString, "many">;
    correctAnswer: z.ZodNumber;
    explanation: z.ZodString;
}, "strip", z.ZodTypeAny, {
    question: string;
    options: string[];
    correctAnswer: number;
    explanation: string;
}, {
    question: string;
    options: string[];
    correctAnswer: number;
    explanation: string;
}>;
export declare const lectureReportSchema: z.ZodObject<{
    summary: z.ZodString;
    mostDifficultTopic: z.ZodString;
    mostAskedQuestion: z.ZodString;
    mostConfusedConcept: z.ZodString;
    recommendations: z.ZodArray<z.ZodString, "many">;
    quiz: z.ZodArray<z.ZodObject<{
        question: z.ZodString;
        options: z.ZodArray<z.ZodString, "many">;
        correctAnswer: z.ZodNumber;
        explanation: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        question: string;
        options: string[];
        correctAnswer: number;
        explanation: string;
    }, {
        question: string;
        options: string[];
        correctAnswer: number;
        explanation: string;
    }>, "many">;
    homeworkSuggestions: z.ZodArray<z.ZodString, "many">;
    revisionNotes: z.ZodString;
}, "strip", z.ZodTypeAny, {
    summary: string;
    mostDifficultTopic: string;
    mostAskedQuestion: string;
    mostConfusedConcept: string;
    recommendations: string[];
    quiz: {
        question: string;
        options: string[];
        correctAnswer: number;
        explanation: string;
    }[];
    homeworkSuggestions: string[];
    revisionNotes: string;
}, {
    summary: string;
    mostDifficultTopic: string;
    mostAskedQuestion: string;
    mostConfusedConcept: string;
    recommendations: string[];
    quiz: {
        question: string;
        options: string[];
        correctAnswer: number;
        explanation: string;
    }[];
    homeworkSuggestions: string[];
    revisionNotes: string;
}>;
export declare const studentReportSchema: z.ZodObject<{
    lectureSummary: z.ZodString;
    aiExplanation: z.ZodString;
    quiz: z.ZodArray<z.ZodObject<{
        question: z.ZodString;
        options: z.ZodArray<z.ZodString, "many">;
        correctAnswer: z.ZodNumber;
        explanation: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        question: string;
        options: string[];
        correctAnswer: number;
        explanation: string;
    }, {
        question: string;
        options: string[];
        correctAnswer: number;
        explanation: string;
    }>, "many">;
    revisionNotes: z.ZodString;
    practiceQuestions: z.ZodArray<z.ZodString, "many">;
    recommendedResources: z.ZodArray<z.ZodString, "many">;
}, "strip", z.ZodTypeAny, {
    quiz: {
        question: string;
        options: string[];
        correctAnswer: number;
        explanation: string;
    }[];
    revisionNotes: string;
    practiceQuestions: string[];
    lectureSummary: string;
    aiExplanation: string;
    recommendedResources: string[];
}, {
    quiz: {
        question: string;
        options: string[];
        correctAnswer: number;
        explanation: string;
    }[];
    revisionNotes: string;
    practiceQuestions: string[];
    lectureSummary: string;
    aiExplanation: string;
    recommendedResources: string[];
}>;
export declare const misconceptionSchema: z.ZodObject<{
    concept: z.ZodString;
    description: z.ZodString;
    recommendedAction: z.ZodString;
}, "strip", z.ZodTypeAny, {
    concept: string;
    description: string;
    recommendedAction: string;
}, {
    concept: string;
    description: string;
    recommendedAction: string;
}>;
export declare const copilotRecommendationSchema: z.ZodObject<{
    currentStatus: z.ZodString;
    mainIssue: z.ZodString;
    recommendedActions: z.ZodArray<z.ZodString, "many">;
}, "strip", z.ZodTypeAny, {
    currentStatus: string;
    mainIssue: string;
    recommendedActions: string[];
}, {
    currentStatus: string;
    mainIssue: string;
    recommendedActions: string[];
}>;
export declare const clusterTitleSchema: z.ZodObject<{
    title: z.ZodString;
}, "strip", z.ZodTypeAny, {
    title: string;
}, {
    title: string;
}>;
export declare function extractJSON(text: string): string;
export declare function validateLLMOutput<T>(rawText: string, schema: ZodSchema<T>): {
    success: boolean;
    data?: T;
    error?: string;
};
export declare function validateWithRetry<T>(generateFn: (feedback?: string) => Promise<string>, schema: ZodSchema<T>, maxRetries?: number): Promise<T | null>;
