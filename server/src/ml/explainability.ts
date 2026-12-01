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

const baselines: Record<string, number> = {
  currentUnderstandingScore: 75,
  understandingDeclineRate: 0,
  dontUnderstandPercentage: 10,
  questionFrequency: 0.5,
  attendanceRate: 90
};

export function explainPrediction(features: Record<string, number>, prediction: number, featureImportance?: Record<string, number>): PredictionExplanation {
  const featureExplanations: FeatureExplanation[] = [];
  
  for (const [feature, value] of Object.entries(features)) {
    let importance = 0;
    
    if (featureImportance && featureImportance[feature] !== undefined) {
      importance = featureImportance[feature];
    } else {
      // Heuristic importance based on feature deviation from baseline
      const baseline = baselines[feature] || 1;
      importance = Math.abs(value - baseline) / (baseline === 0 ? 1 : baseline);
    }
    
    let direction: 'increases_risk' | 'decreases_risk' | 'neutral' = 'neutral';
    
    if (feature === 'currentUnderstandingScore' || feature === 'attendanceRate') {
      direction = value < (baselines[feature] || 100) ? 'increases_risk' : 'decreases_risk';
    } else if (feature === 'understandingDeclineRate') {
      direction = value < 0 ? 'increases_risk' : 'decreases_risk';
    } else {
      direction = value > (baselines[feature] || 0) ? 'increases_risk' : 'decreases_risk';
    }
    
    let baseDesc = '';
    let featureName = feature;
    const absValue = Math.abs(value);
    
    switch (feature) {
      case 'currentUnderstandingScore':
        baseDesc = `Current understanding is ${value}%`;
        featureName = 'Understanding score';
        break;
      case 'understandingDeclineRate':
        baseDesc = `Understanding ${value > 0 ? "improved" : "declined"} by ${absValue} points`;
        featureName = 'Understanding decline';
        break;
      case 'dontUnderstandPercentage':
        baseDesc = `${value}% of students don't understand`;
        featureName = 'Non-understanding percentage';
        break;
      case 'questionFrequency':
        baseDesc = `${value} questions per minute`;
        featureName = 'Question frequency';
        break;
      case 'attendanceRate':
        baseDesc = `${value}% attendance rate`;
        featureName = 'Attendance rate';
        break;
      case 'participationRate':
        baseDesc = `${value}% participating`;
        featureName = 'Participation rate';
        break;
      default:
        baseDesc = `${value}`;
        featureName = feature;
    }
    
    let impactText = 'Low impact';
    if (importance > 0.5) impactText = 'High impact';
    else if (importance > 0.2) impactText = 'Medium impact';
    
    const description = `${featureName}: ${impactText} (${baseDesc})`;
    
    featureExplanations.push({
      feature,
      importance,
      direction,
      value,
      description
    });
  }
  
  featureExplanations.sort((a, b) => b.importance - a.importance);
  
  const topFactors = featureExplanations.slice(0, 3);
  const topFactorNames = topFactors.map(f => f.feature).join(', ');
  const summary = `Predicted risk is ${(prediction * 100).toFixed(1)}%. Key factors: ${topFactorNames || 'None'}.`;
  
  return {
    prediction,
    featureExplanations,
    topFactors,
    summary
  };
}

export function generateRiskExplanation(prediction: { risk: number; features: Record<string, number>; featureImportance?: Record<string, number> }): PredictionExplanation {
  return explainPrediction(prediction.features, prediction.risk, prediction.featureImportance);
}
