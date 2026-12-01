import { ModelVersion } from './modelRegistry.js';
import { ClassificationMetrics } from './evaluation.js';
export interface TrainingConfig {
    modelName: string;
    modelType: 'classification' | 'regression';
    testSplitRatio: number;
    crossValidationFolds: number;
    minTrainingSamples: number;
}
export interface TrainingResult {
    modelVersion: ModelVersion;
    metrics: any;
    comparisonWithExisting?: any;
    deploymentRecommendation: string;
}
export declare function splitData(X: number[][], y: number[], testRatio: number, chronological?: boolean): {
    XTrain: number[][];
    yTrain: number[];
    XTest: number[][];
    yTest: number[];
};
export declare function crossValidate(trainFn: (X: number[][], y: number[]) => {
    metrics: ClassificationMetrics;
}, X: number[][], y: number[], folds: number): ClassificationMetrics[];
export declare function trainInterventionModels(config?: Partial<TrainingConfig>): Promise<TrainingResult[]>;
export declare function trainTopicModels(config?: Partial<TrainingConfig>): Promise<TrainingResult[]>;
export declare function runFullPipeline(): Promise<{
    interventionResults: TrainingResult[];
    topicResults: TrainingResult[];
    recommendation: string;
}>;
