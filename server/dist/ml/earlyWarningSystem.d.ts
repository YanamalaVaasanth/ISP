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
export declare function assessRisk(currentScore: number, predictedScore: number, trend: string, declineRate: number, questionRate: number): EarlyWarning;
export declare function generateWarnings(scores: number[], questionRate: number, participationRate: number): EarlyWarning;
