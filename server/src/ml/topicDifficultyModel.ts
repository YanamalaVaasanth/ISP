import { RandomForestRegression } from 'ml-random-forest';
import { getActiveModel, ModelVersion } from './modelRegistry.js';
import { evaluateRegressor, RegressionMetrics } from './evaluation.js';

export interface TopicPrediction {
  topic: string;
  predictedDifficulty: 'Low' | 'Medium' | 'High' | 'Very High';
  predictedUnderstanding: number;
  interventionRisk: number;
  confidence: number;
  modelUsed: string;
}

export class TopicDifficultyPredictor {
  private activeModel: any = null;
  private modelMetadata: ModelVersion | null = null;

  async loadModel() {
    this.modelMetadata = await getActiveModel('topic-difficulty');
    if (this.modelMetadata) {
      this.activeModel = RandomForestRegression.load(this.modelMetadata.weights);
    }
  }

  predict(topicData: { historicalScores: number[]; questionCount: number; attendanceRate: number; lectureDuration: number; previousTopicScores: number[] }): TopicPrediction {
    if (!this.activeModel) {
      return this.predictWithRules(topicData);
    }

    const avgHistoricalScore = topicData.historicalScores.reduce((a, b) => a + b, 0) / (topicData.historicalScores.length || 1);
    const avgPrevTopicScore = topicData.previousTopicScores.reduce((a, b) => a + b, 0) / (topicData.previousTopicScores.length || 1);
    
    const vector = [
      avgHistoricalScore,
      topicData.questionCount,
      topicData.attendanceRate,
      topicData.lectureDuration,
      avgPrevTopicScore
    ];

    try {
      const predictions = this.activeModel.predict([vector]);
      const predictedUnderstanding = predictions[0];
      
      let predictedDifficulty: 'Low' | 'Medium' | 'High' | 'Very High' = 'Very High';
      if (predictedUnderstanding >= 80) predictedDifficulty = 'Low';
      else if (predictedUnderstanding >= 60) predictedDifficulty = 'Medium';
      else if (predictedUnderstanding >= 40) predictedDifficulty = 'High';

      return {
        topic: 'unknown',
        predictedDifficulty,
        predictedUnderstanding,
        interventionRisk: 100 - predictedUnderstanding,
        confidence: 0.8,
        modelUsed: this.modelMetadata!.name
      };
    } catch (e) {
      return this.predictWithRules(topicData);
    }
  }

  predictWithRules(topicData: any): TopicPrediction {
    const scores = topicData.historicalScores || [70];
    const avgHistoricalScore = scores.reduce((a: number, b: number) => a + b, 0) / scores.length;
    
    let predictedDifficulty: 'Low' | 'Medium' | 'High' | 'Very High' = 'Very High';
    if (avgHistoricalScore >= 80) predictedDifficulty = 'Low';
    else if (avgHistoricalScore >= 60) predictedDifficulty = 'Medium';
    else if (avgHistoricalScore >= 40) predictedDifficulty = 'High';

    return {
      topic: topicData.topic || 'unknown',
      predictedDifficulty,
      predictedUnderstanding: avgHistoricalScore,
      interventionRisk: 100 - avgHistoricalScore,
      confidence: 1.0,
      modelUsed: 'rule-based-fallback'
    };
  }

  trainRandomForest(X: number[][], y: number[]): { model: any; metrics: RegressionMetrics } {
    const rf = new RandomForestRegression({
      seed: 42,
      maxFeatures: 0.8,
      replacement: true,
      nEstimators: 50,
    });
    rf.train(X, y);
    const yPred = rf.predict(X);
    const metrics = evaluateRegressor(y, yPred);
    return { model: rf, metrics };
  }
}
