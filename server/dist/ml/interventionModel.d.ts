import { ClassroomFeatures } from './featureEngineering.js';
import { ClassificationMetrics } from './evaluation.js';
export interface InterventionPrediction {
    risk: number;
    needsIntervention: boolean;
    confidence: number;
    modelUsed: string;
    features: Record<string, number>;
    featureImportance?: Record<string, number>;
}
export declare class InterventionPredictor {
    private activeModel;
    private modelMetadata;
    private modelType;
    loadModel(): Promise<void>;
    predict(features: ClassroomFeatures): InterventionPrediction;
    predictWithRules(features: ClassroomFeatures): InterventionPrediction;
    trainLogisticRegression(X: number[][], y: number[]): {
        model: any;
        metrics: ClassificationMetrics;
    };
    trainRandomForest(X: number[][], y: number[]): {
        model: any;
        metrics: ClassificationMetrics;
    };
    getFeatureImportance(): Record<string, number>;
}
