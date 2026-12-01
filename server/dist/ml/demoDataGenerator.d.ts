export interface DemoSession {
    topic: string;
    subject: string;
    students: number;
    feedbackCounts: {
        understand: number;
        needExample: number;
        dontUnderstand: number;
    };
    understandingScores: number[];
    questions: string[];
    interventions: any[];
    duration: number;
    isDemo: boolean;
}
export declare function generateDemoSessions(count: number): DemoSession[];
export declare function generateTrainingData(sessions: DemoSession[]): {
    X: number[][];
    y: number[];
};
export declare function generateTopicTrainingData(sessions: DemoSession[]): {
    X: number[][];
    y: number[];
};
