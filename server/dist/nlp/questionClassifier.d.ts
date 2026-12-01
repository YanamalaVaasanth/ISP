export type QuestionCategory = 'Concept Understanding' | 'Examples & Application' | 'Comparison' | 'Process & Steps' | 'Clarification' | 'Advanced Topics' | 'Misconception' | 'General';
export interface ClassificationResult {
    category: QuestionCategory;
    confidence: number;
    method: 'semantic' | 'keyword';
    allScores: Record<QuestionCategory, number>;
}
export declare class QuestionClassifier {
    private prototypes;
    private keywordPatterns;
    classify(question: string): Promise<ClassificationResult>;
    classifyByKeyword(question: string): ClassificationResult;
}
