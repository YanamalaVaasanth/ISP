export interface RAGResponse {
    answer: string;
    sources: {
        content: string;
        documentName?: string;
        pageNumber?: number;
        similarity: number;
    }[];
    confidence: number;
    grounded: boolean;
}
export declare function queryRAG(question: string, sessionId: string): Promise<RAGResponse>;
