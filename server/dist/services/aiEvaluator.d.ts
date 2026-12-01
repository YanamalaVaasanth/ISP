import { AIEvaluation } from '../types/index.js';
export declare function computeSemanticSimilarity(text1: string, text2: string): number;
export declare function evaluateShortAnswer(data: {
    answerId: string;
    attemptId: string;
    questionId: string;
    question: string;
    expectedAnswer: string;
    keyConcepts: string[];
    studentAnswer: string;
    maxScore: number;
}): Promise<AIEvaluation>;
