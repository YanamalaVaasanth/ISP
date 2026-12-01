export interface Misconception {
    id: string;
    concept: string;
    description: string;
    evidence: string[];
    studentCount: number;
    severity: 'low' | 'medium' | 'high';
    recommendedAction: string;
    detectedAt: string;
}
export declare class MisconceptionDetector {
    private clusterer;
    constructor();
    detectMisconceptions(questions: {
        id: string;
        question: string;
    }[], topic: string): Promise<Misconception[]>;
    private evaluateWithGranite;
    detectKeywordMisconceptions(questions: string[], topic: string): Misconception[];
}
