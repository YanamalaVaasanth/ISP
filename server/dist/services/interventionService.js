import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database.js';
export async function startIntervention(data) {
    const intervention = {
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
export function calculateEffectiveness(preScore, postScore) {
    const improvement = postScore - preScore;
    if (improvement >= 20)
        return 'highly-effective';
    if (improvement >= 10)
        return 'effective';
    if (improvement >= 0)
        return 'marginal';
    return 'ineffective';
}
export async function completeIntervention(interventionId, postScore) {
    const intervention = await db.interventions.findOne({ id: interventionId });
    if (!intervention)
        throw new Error('Intervention not found');
    const effectiveness = calculateEffectiveness(intervention.preScore, postScore);
    const updated = {
        ...intervention,
        status: 'completed',
        postScore,
        effectiveness,
        completedAt: new Date().toISOString()
    };
    await db.interventions.update({ id: interventionId }, updated);
    const result = {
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
export async function getSessionInterventions(sessionId) {
    const interventions = await db.interventions.find({ sessionId }).sort({ startedAt: -1 });
    return interventions;
}
export async function getInterventionResults(sessionId) {
    const interventions = await getSessionInterventions(sessionId);
    const ids = interventions.map(i => i.id);
    const results = await db.interventionResults.find({ interventionId: { $in: ids } });
    return results;
}
export async function getInterventionHistory(teacherId) {
    const interventions = await db.interventions.find({ teacherId, status: 'completed' });
    const totalInterventions = interventions.length;
    if (totalInterventions === 0) {
        return { totalInterventions: 0, avgImprovement: 0, effectivenessBreakdown: {} };
    }
    const ids = interventions.map((i) => i.id);
    const results = await db.interventionResults.find({ interventionId: { $in: ids } });
    let totalImprovement = 0;
    const breakdown = {};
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
