declare module 'ml-logistic-regression' {
  export default class LogisticRegression {
    constructor(options?: { numSteps?: number; learningRate?: number });
    train(X: number[][], y: number[]): void;
    predict(X: number[][]): number[];
    predictScores(X: number[][]): number[];
    static load(model: any): LogisticRegression;
    toJSON(): any;
  }
}

declare module 'ml-random-forest' {
  export class RandomForestClassifier {
    constructor(options?: {
      seed?: number;
      maxFeatures?: number;
      replacement?: boolean;
      nEstimators?: number;
      useSampleBagging?: boolean;
    });
    train(X: number[][], y: number[]): void;
    predict(X: number[][]): number[];
    predictProbability(X: number[][], label: number): number[];
    static load(model: any): RandomForestClassifier;
    toJSON(): any;
  }

  export class RandomForestRegression {
    constructor(options?: {
      seed?: number;
      maxFeatures?: number;
      replacement?: boolean;
      nEstimators?: number;
    });
    train(X: number[][], y: number[]): void;
    predict(X: number[][]): number[];
    static load(model: any): RandomForestRegression;
    toJSON(): any;
  }
}
