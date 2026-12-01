import { ClassificationMetrics, RegressionMetrics } from './evaluation.js';
export interface ModelVersion {
    id: string;
    name: string;
    version: string;
    type: 'classification' | 'regression';
    trainingDate: Date;
    datasetSize: number;
    features: string[];
    metrics: ClassificationMetrics | RegressionMetrics;
    status: 'active' | 'candidate' | 'retired';
    weights: any;
    createdAt: Date;
}
export declare function saveModel(model: ModelVersion): Promise<ModelVersion>;
export declare function getActiveModel(name: string): Promise<ModelVersion | null>;
export declare function listModels(name?: string): Promise<ModelVersion[]>;
export declare function activateModel(id: string): Promise<void>;
export declare function compareModels(modelA: ModelVersion, modelB: ModelVersion): Promise<{
    winner: string;
    comparison: any;
}>;
