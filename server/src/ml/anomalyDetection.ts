import * as ss from 'simple-statistics';

export interface AnomalyResult {
  isAnomaly: boolean;
  anomalyScore: number;
  type: string;
  description: string;
  normalRange: { min: number; max: number };
  observedValue: number;
  timestamp: string;
}

export interface ActivityProfile {
  feedbackRate: number;
  questionRate: number;
  responsePattern: number[];
  uniqueResponders: number;
}

export class AnomalyDetector {
  private history: Record<string, number[]> = {};

  updateProfile(metric: string, value: number): void {
    if (!this.history[metric]) {
      this.history[metric] = [];
    }
    this.history[metric].push(value);
    
    // Keep a running window of the last 100 points
    if (this.history[metric].length > 100) {
      this.history[metric].shift();
    }
  }

  detectAnomaly(metric: string, value: number): AnomalyResult {
    const data = this.history[metric];
    const timestamp = new Date().toISOString();
    
    if (!data || data.length < 5) {
      return {
        isAnomaly: false,
        anomalyScore: 0,
        type: 'insufficient_data',
        description: 'Not enough data to determine anomaly.',
        normalRange: { min: 0, max: 0 },
        observedValue: value,
        timestamp
      };
    }
    
    const mean = ss.mean(data);
    const stdDev = ss.standardDeviation(data) || 0.0001; 
    const zScore = (value - mean) / stdDev;
    
    let isAnomaly = false;
    let type = 'normal';
    let description = `Value ${value.toFixed(2)} is within normal range.`;
    
    if (Math.abs(zScore) > 3) {
      isAnomaly = true;
      type = 'definite_anomaly';
      description = `Definite anomaly: ${value.toFixed(2)} deviates significantly from normal (mean ${mean.toFixed(2)}).`;
    } else if (Math.abs(zScore) > 2.5) {
      isAnomaly = true;
      type = 'probable_anomaly';
      description = `Probable anomaly: ${value.toFixed(2)} deviates from normal (mean ${mean.toFixed(2)}).`;
    }
    
    return {
      isAnomaly,
      anomalyScore: Math.abs(zScore),
      type,
      description,
      normalRange: { min: mean - 2 * stdDev, max: mean + 2 * stdDev },
      observedValue: value,
      timestamp
    };
  }

  detectFeedbackBurst(feedbackTimestamps: string[], windowSeconds: number = 60): AnomalyResult {
    const now = Date.now();
    const recent = feedbackTimestamps.filter(t => (now - new Date(t).getTime()) <= windowSeconds * 1000);
    const count = recent.length;
    
    const metric = 'feedbackBurst';
    this.updateProfile(metric, count);
    
    const anomaly = this.detectAnomaly(metric, count);
    if (anomaly.isAnomaly) {
      anomaly.description = anomaly.type === 'definite_anomaly' 
        ? `Definite anomaly: Unusual burst of ${count} feedbacks detected in the last ${windowSeconds}s.`
        : `Probable anomaly: Higher than normal burst of ${count} feedbacks in ${windowSeconds}s.`;
    }
    
    return anomaly;
  }

  detectAllAnomalies(profile: ActivityProfile): AnomalyResult[] {
    const results: AnomalyResult[] = [];
    
    this.updateProfile('feedbackRate', profile.feedbackRate);
    results.push(this.detectAnomaly('feedbackRate', profile.feedbackRate));
    
    this.updateProfile('questionRate', profile.questionRate);
    results.push(this.detectAnomaly('questionRate', profile.questionRate));
    
    this.updateProfile('uniqueResponders', profile.uniqueResponders);
    results.push(this.detectAnomaly('uniqueResponders', profile.uniqueResponders));
    
    // Filter down to only flagged for review
    return results.filter(r => r.isAnomaly);
  }
}
