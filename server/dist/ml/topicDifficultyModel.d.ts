import { RegressionMetrics } from './evaluation.js';
export interface TopicPrediction {
    topic: string;
    predictedDifficulty: 'Low' | 'Medium' | 'High' | 'Very High';
    predictedUnderstanding: number;
    interventionRisk: number;
    confidence: number;
    modelUsed: string;
}
export declare class TopicDifficultyPredictor {
    private activeModel;
    private modelMetadata;
    loadModel(): Promise<void>;
    predict(topicData: {
        historicalScores: number[];
        questionCount: number;
        attendanceRate: number;
        lectureDuration: number;
        previousTopicScores: number[];
    }): TopicPrediction;
    predictWithRules(topicData: any): TopicPrediction;
    trainRandomForest(X: number[][], y: number[]): {
        model: any;
        metrics: RegressionMetrics;
    };
}
