export interface ClassificationMetrics {
    accuracy: number;
    precision: number;
    recall: number;
    f1: number;
    rocAuc: number;
    confusionMatrix: {
        tp: number;
        fp: number;
        tn: number;
        fn: number;
    };
}
export interface RegressionMetrics {
    mae: number;
    rmse: number;
    rSquared: number;
}
export declare function accuracy(yTrue: number[], yPred: number[]): number;
export declare function confusionMatrix(yTrue: number[], yPred: number[], positiveClass?: number): {
    tp: number;
    fp: number;
    tn: number;
    fn: number;
};
export declare function precision(yTrue: number[], yPred: number[], positiveClass?: number): number;
export declare function recall(yTrue: number[], yPred: number[], positiveClass?: number): number;
export declare function f1Score(yTrue: number[], yPred: number[], positiveClass?: number): number;
export declare function rocAuc(yTrue: number[], yScores: number[]): number;
export declare function evaluateClassifier(yTrue: number[], yPred: number[], yScores?: number[]): ClassificationMetrics;
export declare function mae(yTrue: number[], yPred: number[]): number;
export declare function rmse(yTrue: number[], yPred: number[]): number;
export declare function rSquared(yTrue: number[], yPred: number[]): number;
export declare function evaluateRegressor(yTrue: number[], yPred: number[]): RegressionMetrics;
