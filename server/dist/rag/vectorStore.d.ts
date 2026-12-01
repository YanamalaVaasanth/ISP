import { DocumentChunk } from '../types/index.js';
export interface SearchResult {
    chunk: DocumentChunk;
    similarity: number;
}
export declare function cosineSimilarity(a: number[], b: number[]): number;
declare class VectorStore {
    private index;
    constructor();
    loadSessionDocuments(sessionId: string): Promise<void>;
    addChunk(chunk: DocumentChunk, vector: number[]): void;
    search(queryVector: number[], topK?: number, minSimilarity?: number): SearchResult[];
    clear(): void;
    getSize(): number;
}
export declare const vectorStore: VectorStore;
export {};
