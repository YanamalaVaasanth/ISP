import * as ss from 'simple-statistics';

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

export function movingAverage(scores: number[], windowSize: number = 5): number[] {
  if (scores.length === 0) return [];
  const result: number[] = [];
  for (let i = 0; i < scores.length; i++) {
    const start = Math.max(0, i - windowSize + 1);
    const window = scores.slice(start, i + 1);
    const sum = window.reduce((a, b) => a + b, 0);
    result.push(sum / window.length);
  }
  return result;
}

export function ewma(scores: number[], alpha: number = 0.3): number[] {
  if (scores.length === 0) return [];
  const result: number[] = [scores[0]];
  for (let i = 1; i < scores.length; i++) {
    result.push(alpha * scores[i] + (1 - alpha) * result[i - 1]);
  }
  return result;
}

export function detectChangePoints(scores: number[], threshold: number = 15): { index: number; magnitude: number }[] {
  const changePoints: { index: number; magnitude: number }[] = [];
  for (let i = 1; i < scores.length; i++) {
    const magnitude = scores[i] - scores[i - 1];
    if (Math.abs(magnitude) >= threshold) {
      changePoints.push({ index: i, magnitude });
    }
  }
  return changePoints;
}

export function calculateTrend(scores: number[]): 'rising' | 'stable' | 'declining' | 'rapidly_declining' {
  if (scores.length < 2) return 'stable';
  const data = scores.map((score, index) => [index, score]);
  const regression = ss.linearRegression(data);
  const slope = regression.m;
  
  if (slope > 2) return 'rising';
  if (slope > -2) return 'stable';
  if (slope > -5) return 'declining';
  return 'rapidly_declining';
}

export function predictScore(scores: number[], minutesAhead: number): number {
  if (scores.length < 2) return scores.length === 1 ? scores[0] : 100;
  
  const data = scores.map((score, index) => [index, score]);
  const regression = ss.linearRegressionLine(ss.linearRegression(data));
  
  const nextIndex = scores.length - 1 + minutesAhead;
  let prediction = regression(nextIndex);
  
  if (prediction > 100) prediction = 100;
  if (prediction < 0) prediction = 0;
  
  return prediction;
}

export function detectRapidDecline(scores: number[], windowSize: number = 5, threshold: number = 15): { detected: boolean; declineAmount: number; window: number } {
  if (scores.length < 2) return { detected: false, declineAmount: 0, window: windowSize };
  
  const startIdx = Math.max(0, scores.length - windowSize);
  const recentScores = scores.slice(startIdx);
  
  if (recentScores.length < 2) return { detected: false, declineAmount: 0, window: windowSize };
  
  const startScore = recentScores[0];
  const endScore = recentScores[recentScores.length - 1];
  const declineAmount = startScore - endScore;
  
  return {
    detected: declineAmount >= threshold,
    declineAmount: declineAmount > 0 ? declineAmount : 0,
    window: windowSize
  };
}

export function analyzeTrend(timeline: TimePoint[]): TrendAnalysis {
  const scores = timeline.map(t => t.score);
  const ma = movingAverage(scores);
  const ewmaResult = ewma(scores);
  const trend = calculateTrend(scores);
  const rawChangePoints = detectChangePoints(scores);
  
  const changePoints = rawChangePoints.map(cp => ({
    index: cp.index,
    timestamp: timeline[cp.index].timestamp,
    scoreBefore: scores[cp.index - 1],
    scoreAfter: scores[cp.index],
    magnitude: cp.magnitude
  }));
  
  const predictedScore10Min = predictScore(scores, 10);
  
  let currentRate = 0;
  if (scores.length >= 2) {
    const data = scores.map((score, index) => [index, score]);
    const regression = ss.linearRegression(data);
    currentRate = regression.m;
  }
  
  return {
    movingAverage: ma,
    ewma: ewmaResult,
    trend,
    changePoints,
    currentRate,
    predictedScore10Min
  };
}
