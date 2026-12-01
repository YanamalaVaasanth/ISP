export interface FeatureExplanation {
    feature: string;
    importance: number;
    direction: 'increases_risk' | 'decreases_risk' | 'neutral';
    value: number;
    description: string;
}
export interface PredictionExplanation {
    prediction: number;
    featureExplanations: FeatureExplanation[];
    topFactors: FeatureExplanation[];
    summary: string;
}
export declare function explainPrediction(features: Record<string, number>, prediction: number, featureImportance?: Record<string, number>): PredictionExplanation;
export declare function generateRiskExplanation(prediction: {
    risk: number;
    features: Record<string, number>;
    featureImportance?: Record<string, number>;
}): PredictionExplanation;
