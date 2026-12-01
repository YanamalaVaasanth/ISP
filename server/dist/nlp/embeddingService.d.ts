export interface EmbeddingResult {
    vector: number[];
    model: string;
    dimensions: number;
}
export declare function cleanText(text: string): string;
export declare class TfIdfVectorizer {
    private tfidf;
    private numDimensions;
    constructor();
    addDocument(text: string): void;
    getVector(text: string): number[];
    getSimilarity(text1: string, text2: string): number;
}
export declare const vectorizer: TfIdfVectorizer;
export declare function cosineSimilarity(vecA: number[], vecB: number[]): number;
export declare function getEmbedding(text: string): Promise<EmbeddingResult>;
export declare function getEmbeddings(texts: string[]): Promise<EmbeddingResult[]>;
