export declare function normalizeText(text: string): string;
export declare function areTextuallyDuplicate(text1: string, text2: string): boolean;
export declare function areSemanticallySimilar(text1: string, text2: string, threshold?: number): Promise<{
    isDuplicate: boolean;
    similarity: number;
}>;
export interface DuplicateResult {
    isDuplicate: boolean;
    method: 'textual' | 'semantic';
    similarity: number;
    originalQuestionId?: string;
}
export declare function detectDuplicate(newQuestion: string, existingQuestions: {
    id: string;
    question: string;
}[]): Promise<DuplicateResult>;
export declare function deduplicateQuestions(questions: {
    id: string;
    question: string;
}[]): Promise<{
    unique: typeof questions;
    duplicateGroups: {
        original: string;
        duplicates: string[];
    }[];
}>;
