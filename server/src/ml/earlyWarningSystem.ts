import { analyzeTrend, predictScore, detectRapidDecline } from './timeSeriesAnalysis.js';

export interface EarlyWarning {
  currentScore: number;
  predictedScore: number;
  predictionMinutes: number;
  interventionProbability: number;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  trend: string;
  triggers: string[];
  timestamp: string;
}

export function assessRisk(currentScore: number, predictedScore: number, trend: string, declineRate: number, questionRate: number): EarlyWarning {
  let riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL' = 'LOW';
  const triggers: string[] = [];
  let interventionProbability = 0.1;

  // CRITICAL: predicted < 30% OR current < 30%
  if (predictedScore < 30 || currentScore < 30) {
    riskLevel = 'CRITICAL';
    interventionProbability = 0.95;
    if (predictedScore < 30) triggers.push(`Predicted score in 10 mins is very low (${predictedScore.toFixed(1)}%)`);
    if (currentScore < 30) triggers.push(`Current score is critically low (${currentScore.toFixed(1)}%)`);
  } 
  // HIGH: predicted < 45% OR rapid decline detected
  else if (predictedScore < 45 || declineRate < -5) {
    riskLevel = 'HIGH';
    interventionProbability = 0.8;
    if (predictedScore < 45) triggers.push(`Predicted score in 10 mins is low (${predictedScore.toFixed(1)}%)`);
    if (declineRate < -5) triggers.push(`Rapid decline detected (${Math.abs(declineRate).toFixed(1)} points/min)`);
  } 
  // MODERATE: predicted < 60% OR moderate decline
  else if (predictedScore < 60 || declineRate < -2) {
    riskLevel = 'MODERATE';
    interventionProbability = 0.5;
    if (predictedScore < 60) triggers.push(`Predicted score is dropping (${predictedScore.toFixed(1)}%)`);
    if (declineRate < -2) triggers.push(`Moderate decline in understanding (${Math.abs(declineRate).toFixed(1)} points/min)`);
  }

  // Check distance from critical threshold (40%)
  if (currentScore < 40 && riskLevel !== 'CRITICAL' && riskLevel !== 'HIGH') {
    riskLevel = 'HIGH';
    triggers.push(`Current score near critical threshold (40%)`);
    interventionProbability = Math.max(interventionProbability, 0.7);
  }

  // Question frequency trigger
  if (questionRate >= 5) {
    triggers.push(`High question frequency (${questionRate} questions/min)`);
    interventionProbability = Math.min(1.0, interventionProbability + 0.2);
    if (riskLevel === 'LOW') riskLevel = 'MODERATE';
  }

  return {
    currentScore,
    predictedScore,
    predictionMinutes: 10,
    interventionProbability,
    riskLevel,
    trend,
    triggers,
    timestamp: new Date().toISOString()
  };
}

export function generateWarnings(scores: number[], questionRate: number, participationRate: number): EarlyWarning {
  const currentScore = scores.length > 0 ? scores[scores.length - 1] : 100;
  const predictedScore = predictScore(scores, 10);
  
  let declineRate = 0;
  let trend = 'stable';
  
  if (scores.length >= 2) {
    declineRate = scores[scores.length - 1] - scores[scores.length - 2];
    if (declineRate > 2) trend = 'rising';
    else if (declineRate < -5) trend = 'rapidly_declining';
    else if (declineRate < -2) trend = 'declining';
  }
  
  const rapidDecline = detectRapidDecline(scores, 5, 15);
  if (rapidDecline.detected) {
    declineRate = -rapidDecline.declineAmount / rapidDecline.window; // average drop
    trend = 'rapidly_declining';
  }
  
  return assessRisk(currentScore, predictedScore, trend, declineRate, questionRate);
}
