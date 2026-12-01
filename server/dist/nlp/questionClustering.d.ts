export interface QuestionCluster {
    id: string;
    title: string;
    questions: {
        id: string;
        question: string;
        similarity: number;
    }[];
    size: number;
    centroid?: number[];
    mainConcept?: string;
}
export declare function extractKeywords(texts: string[], topK: number): string[];
export declare function agglomerativeClustering(similarityMatrix: number[][], threshold: number): number[];
export declare class SemanticClusterer {
    generateClusterTitle(questions: string[]): Promise<string>;
    clusterQuestions(questions: {
        id: string;
        question: string;
    }[]): Promise<QuestionCluster[]>;
}
