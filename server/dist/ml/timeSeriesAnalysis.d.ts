export interface TimePoint {
    timestamp: string;
    score: number;
}
export interface TrendAnalysis {
    movingAverage: number[];
    ewma: number[];
    trend: 'rising' | 'stable' | 'declining' | 'rapidly_declining';
    changePoints: {
        index: number;
        timestamp: string;
        scoreBefore: number;
        scoreAfter: number;
        magnitude: number;
    }[];
    currentRate: number;
    predictedScore10Min: number;
}
export declare function movingAverage(scores: number[], windowSize?: number): number[];
export declare function ewma(scores: number[], alpha?: number): number[];
export declare function detectChangePoints(scores: number[], threshold?: number): {
    index: number;
    magnitude: number;
}[];
export declare function calculateTrend(scores: number[]): 'rising' | 'stable' | 'declining' | 'rapidly_declining';
export declare function predictScore(scores: number[], minutesAhead: number): number;
export declare function detectRapidDecline(scores: number[], windowSize?: number, threshold?: number): {
    detected: boolean;
    declineAmount: number;
    window: number;
};
export declare function analyzeTrend(timeline: TimePoint[]): TrendAnalysis;
