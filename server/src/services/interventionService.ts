import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database.js';
import { Intervention, InterventionResult, InterventionType } from '../types/index.js';

export async function startIntervention(data: { sessionId: string, teacherId: string, type: InterventionType, topic: string, concept?: string, preScore: number }): Promise<Intervention> {
  const intervention: Intervention = {
    id: uuidv4(),
    sessionId: data.sessionId,
    teacherId: data.teacherId,
    type: data.type,
    topic: data.topic,
    concept: data.concept,
    preScore: data.preScore,
    status: 'active',
    createdAt: new Date().toISOString(),
    startedAt: new Date().toISOString()
  };
  
  await db.interventions.insert(intervention);
  return intervention;
}

export function calculateEffectiveness(preScore: number, postScore: number): 'highly-effective' | 'effective' | 'marginal' | 'ineffective' {
  const improvement = postScore - preScore;
  if (improvement >= 20) return 'highly-effective';
  if (improvement >= 10) return 'effective';
  if (improvement >= 0) return 'marginal';
  return 'ineffective';
}

export async function completeIntervention(interventionId: string, postScore: number): Promise<InterventionResult> {
  const intervention = await db.interventions.findOne({ id: interventionId }) as unknown as Intervention | null;
  if (!intervention) throw new Error('Intervention not found');
  
  const effectiveness = calculateEffectiveness(intervention.preScore, postScore);
  
  const updated = {
    ...intervention,
    status: 'completed',
    postScore,
    effectiveness,
    completedAt: new Date().toISOString()
  };
  
  await db.interventions.update({ id: interventionId }, updated);
  
  const result: InterventionResult = {
    id: uuidv4(),
    sessionId: intervention.sessionId,
    interventionId,
    effectiveness,
    preScore: intervention.preScore,
    postScore: postScore,
    improvement: postScore - intervention.preScore,
    calculatedAt: new Date().toISOString()
  };
  
  await db.interventionResults.insert(result);
  
  return result;
}

export async function getSessionInterventions(sessionId: string): Promise<Intervention[]> {
  const interventions = await db.interventions.find({ sessionId }).sort({ startedAt: -1 });
  return interventions as unknown as Intervention[];
}

export async function getInterventionResults(sessionId: string): Promise<InterventionResult[]> {
  const interventions = await getSessionInterventions(sessionId);
  const ids = interventions.map(i => i.id);
  const results = await db.interventionResults.find({ interventionId: { $in: ids } });
  return results as unknown as InterventionResult[];
}

export async function getInterventionHistory(teacherId: string): Promise<{ totalInterventions: number; avgImprovement: number; effectivenessBreakdown: Record<string, number> }> {
  const interventions = await db.interventions.find({ teacherId, status: 'completed' }) as unknown as Intervention[];
  const totalInterventions = interventions.length;

  if (totalInterventions === 0) {
    return { totalInterventions: 0, avgImprovement: 0, effectivenessBreakdown: {} };
  }

  const ids = interventions.map((i) => i.id);
  const results = await db.interventionResults.find({ interventionId: { $in: ids } }) as unknown as InterventionResult[];

  let totalImprovement = 0;
  const breakdown: Record<string, number> = {};

  results.forEach((r) => {
    totalImprovement += r.improvement;
    breakdown[r.effectiveness] = (breakdown[r.effectiveness] || 0) + 1;
  });

  return {
    totalInterventions,
    avgImprovement: results.length > 0 ? totalImprovement / results.length : 0,
    effectivenessBreakdown: breakdown,
  };
}
