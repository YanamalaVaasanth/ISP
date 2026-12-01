export interface AnomalyResult {
    isAnomaly: boolean;
    anomalyScore: number;
    type: string;
    description: string;
    normalRange: {
        min: number;
        max: number;
    };
    observedValue: number;
    timestamp: string;
}
export interface ActivityProfile {
    feedbackRate: number;
    questionRate: number;
    responsePattern: number[];
    uniqueResponders: number;
}
export declare class AnomalyDetector {
    private history;
    updateProfile(metric: string, value: number): void;
    detectAnomaly(metric: string, value: number): AnomalyResult;
    detectFeedbackBurst(feedbackTimestamps: string[], windowSeconds?: number): AnomalyResult;
    detectAllAnomalies(profile: ActivityProfile): AnomalyResult[];
}
