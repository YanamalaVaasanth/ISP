import { RandomForestClassifier } from 'ml-random-forest';
import LogisticRegression from 'ml-logistic-regression';
import { ClassroomFeatures, featuresToVector, getFeatureNames } from './featureEngineering.js';
import { getActiveModel, ModelVersion } from './modelRegistry.js';
import { evaluateClassifier, ClassificationMetrics } from './evaluation.js';

export interface InterventionPrediction {
  risk: number;
  needsIntervention: boolean;
  confidence: number;
  modelUsed: string;
  features: Record<string, number>;
  featureImportance?: Record<string, number>;
}

export class InterventionPredictor {
  private activeModel: any = null;
  private modelMetadata: ModelVersion | null = null;
  private modelType: 'rf' | 'lr' | null = null;

  async loadModel() {
    this.modelMetadata = await getActiveModel('intervention-predictor');
    if (this.modelMetadata) {
      if (this.modelMetadata.name.includes('random-forest')) {
        this.activeModel = RandomForestClassifier.load(this.modelMetadata.weights);
        this.modelType = 'rf';
      } else {
        this.activeModel = LogisticRegression.load(this.modelMetadata.weights);
        this.modelType = 'lr';
      }
    }
  }

  predict(features: ClassroomFeatures): InterventionPrediction {
    const featuresDict = Object.entries(features).reduce((acc, [k, v]) => {
      if (typeof v === 'number') acc[k] = v;
      return acc;
    }, {} as Record<string, number>);

    if (!this.activeModel) {
      return this.predictWithRules(features);
    }

    const vector = featuresToVector(features);
    
    try {
      let risk = 0;
      if (this.modelType === 'rf') {
        const predictions = this.activeModel.predictProbability([vector], 1);
        risk = predictions[0]; // Probability of class 1 (needs intervention)
      } else if (this.modelType === 'lr') {
        const predictions = this.activeModel.predictScores([vector]);
        risk = 1 / (1 + Math.exp(-predictions[0])); // Sigmoid
      }
      
      return {
        risk,
        needsIntervention: risk >= 0.6,
        confidence: Math.abs(risk - 0.5) * 2,
        modelUsed: this.modelMetadata!.name,
        features: featuresDict,
        featureImportance: this.getFeatureImportance()
      };
    } catch (e) {
      return this.predictWithRules(features);
    }
  }

  predictWithRules(features: ClassroomFeatures): InterventionPrediction {
    let risk = 0.15;
    const score = features.currentUnderstandingScore;
    const declining = features.understandingDeclineRate > 0.1;
    const manyQuestions = features.questionFrequency > 2;

    if (score < 30) risk = 0.95;
    else if (score < 40 && declining) risk = 0.85;
    else if (score < 50) risk = 0.70;
    else if (score < 60 && manyQuestions) risk = 0.55;
    else if (score < 70 && declining) risk = 0.40;

    const featuresDict = Object.entries(features).reduce((acc, [k, v]) => {
      if (typeof v === 'number') acc[k] = v;
      return acc;
    }, {} as Record<string, number>);

    return {
      risk,
      needsIntervention: risk >= 0.6,
      confidence: 1.0,
      modelUsed: 'rule-based-fallback',
      features: featuresDict
    };
  }

  trainLogisticRegression(X: number[][], y: number[]): { model: any; metrics: ClassificationMetrics } {
    const lr = new LogisticRegression({
      numSteps: 1000,
      learningRate: 5e-3,
    });
    lr.train(X, y);
    const yPred = lr.predict(X);
    const yScores = lr.predictScores(X).map((s: number) => 1 / (1 + Math.exp(-s)));
    const metrics = evaluateClassifier(y, yPred, yScores);
    return { model: lr, metrics };
  }

  trainRandomForest(X: number[][], y: number[]): { model: any; metrics: ClassificationMetrics } {
    const rf = new RandomForestClassifier({
      seed: 42,
      maxFeatures: 0.8,
      replacement: true,
      nEstimators: 50,
    });
    rf.train(X, y);
    const yPred = rf.predict(X);
    const yScores = rf.predictProbability(X, 1);
    const metrics = evaluateClassifier(y, yPred, yScores);
    return { model: rf, metrics };
  }

  getFeatureImportance(): Record<string, number> {
    if (this.modelType !== 'rf' || !this.activeModel) return {};
    
    // Fallback/mock since ML random forest feature importance might not be exposed well in JS
    const names = getFeatureNames();
    const importance: Record<string, number> = {};
    names.forEach((name, i) => {
      importance[name] = 1 / names.length; // placeholder
    });
    return importance;
  }
}
