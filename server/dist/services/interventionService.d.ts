import { Intervention, InterventionResult, InterventionType } from '../types/index.js';
export declare function startIntervention(data: {
    sessionId: string;
    teacherId: string;
    type: InterventionType;
    topic: string;
    concept?: string;
    preScore: number;
}): Promise<Intervention>;
export declare function calculateEffectiveness(preScore: number, postScore: number): 'highly-effective' | 'effective' | 'marginal' | 'ineffective';
export declare function completeIntervention(interventionId: string, postScore: number): Promise<InterventionResult>;
export declare function getSessionInterventions(sessionId: string): Promise<Intervention[]>;
export declare function getInterventionResults(sessionId: string): Promise<InterventionResult[]>;
export declare function getInterventionHistory(teacherId: string): Promise<{
    totalInterventions: number;
    avgImprovement: number;
    effectivenessBreakdown: Record<string, number>;
}>;
