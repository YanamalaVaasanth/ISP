import { AIRequest } from '../types/index.js';
export declare function logAIRequest(request: Omit<AIRequest, 'id'>): Promise<void>;
export declare function getAIStats(): Promise<{
    totalRequests: number;
    successRate: number;
    avgLatency: number;
    fallbackRate: number;
    providerBreakdown: any;
}>;
export declare function getRecentFailures(limit?: number): Promise<AIRequest[]>;
export declare function createRequestTimer(): {
    stop: (success: boolean, provider: 'watsonx' | 'local', details?: Partial<AIRequest>) => Promise<void>;
};
