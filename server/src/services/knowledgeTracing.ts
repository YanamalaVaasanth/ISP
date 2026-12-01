import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database.js';
import { KnowledgeState, MasteryLevel } from '../types/index.js';

// BKT parameters
const P_L0 = 0.3; // Initial probability of knowing
const P_T = 0.1;  // Probability of learning/transitioning per attempt
const P_G = 0.25; // Probability of guessing correctly
const P_S = 0.1;  // Probability of slipping - knowing but getting wrong

export function getMasteryLevel(mastery: number): MasteryLevel {
  if (mastery >= 0.8) return 'strong';
  if (mastery >= 0.6) return 'proficient';
  if (mastery >= 0.35) return 'developing';
  return 'needs-revision';
}

export function updateMastery(currentMastery: number, isCorrect: boolean): number {
  let pKnownObs = 0;

  if (isCorrect) {
    const numerator = currentMastery * (1 - P_S);
    const denominator = numerator + (1 - currentMastery) * P_G;
    pKnownObs = numerator / denominator;
  } else {
    const numerator = currentMastery * P_S;
    const denominator = numerator + (1 - currentMastery) * (1 - P_G);
    pKnownObs = numerator / denominator;
  }

  const pKnownNew = pKnownObs + (1 - pKnownObs) * P_T;
  return Math.min(Math.max(pKnownNew, 0.01), 0.99);
}

export async function getStudentMastery(studentId: string): Promise<KnowledgeState[]> {
  const states = await db.knowledgeStates.find({ studentId });
  return states as unknown as KnowledgeState[];
}

export async function getTopicMastery(studentId: string, topic: string): Promise<KnowledgeState | null> {
  const state = await db.knowledgeStates.findOne({ studentId, topic });
  return (state as unknown as KnowledgeState) || null;
}

export async function updateStudentMastery(
  studentId: string,
  topic: string,
  subject: string,
  isCorrect: boolean
): Promise<KnowledgeState> {
  const currentState = await getTopicMastery(studentId, topic);
  const now = new Date().toISOString();

  if (!currentState) {
    const initialMastery = updateMastery(P_L0, isCorrect);
    const newState: KnowledgeState = {
      id: uuidv4(),
      studentId,
      topic,
      subject,
      mastery: initialMastery,
      masteryLevel: getMasteryLevel(initialMastery),
      totalAttempts: 1,
      correctAttempts: isCorrect ? 1 : 0,
      lastUpdated: now,
      history: [{ timestamp: now, mastery: initialMastery, source: 'quiz' }],
    };
    await db.knowledgeStates.insert(newState);
    return newState;
  }

  const newMastery = updateMastery(currentState.mastery, isCorrect);
  const updatedHistory = [
    ...(currentState.history || []),
    { timestamp: now, mastery: newMastery, source: 'quiz' },
  ].slice(-20);

  const updatedState: KnowledgeState = {
    ...currentState,
    mastery: newMastery,
    masteryLevel: getMasteryLevel(newMastery),
    totalAttempts: (currentState.totalAttempts || 0) + 1,
    correctAttempts: (currentState.correctAttempts || 0) + (isCorrect ? 1 : 0),
    lastUpdated: now,
    history: updatedHistory,
  };

  await db.knowledgeStates.update({ id: currentState.id }, { $set: updatedState });
  return updatedState;
}

export async function getStudentWeakTopics(studentId: string): Promise<KnowledgeState[]> {
  const states = await getStudentMastery(studentId);
  return states.filter((state) => state.mastery < 0.5);
}

export async function getClassMasteryOverview(
  _sessionId: string
): Promise<{ topic: string; avgMastery: number; masteryDistribution: Record<MasteryLevel, number> }[]> {
  const allStates = await db.knowledgeStates.find({}) as unknown as KnowledgeState[];

  const topicMap = new Map<string, KnowledgeState[]>();
  for (const state of allStates) {
    if (!topicMap.has(state.topic)) {
      topicMap.set(state.topic, []);
    }
    topicMap.get(state.topic)!.push(state);
  }

  const overview = [];

  for (const [topic, states] of topicMap.entries()) {
    const sum = states.reduce((acc, s) => acc + s.mastery, 0);
    const avgMastery = states.length > 0 ? sum / states.length : 0;

    const distribution: Record<MasteryLevel, number> = {
      'strong': 0,
      'proficient': 0,
      'developing': 0,
      'needs-revision': 0,
    };

    states.forEach((s) => {
      const level = s.masteryLevel as MasteryLevel;
      if (level in distribution) {
        distribution[level]++;
      }
    });

    overview.push({ topic, avgMastery, masteryDistribution: distribution });
  }

  return overview;
}
