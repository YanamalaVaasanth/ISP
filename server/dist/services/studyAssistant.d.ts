export interface AssistantResponse {
    message: string;
    answer: string;
    type: 'explanation' | 'example' | 'practice' | 'feedback' | 'summary';
    sources?: string[];
    followUp?: string[];
}
export declare function handleStudentQuery(query: string, studentId: string, sessionId: string): Promise<AssistantResponse>;
