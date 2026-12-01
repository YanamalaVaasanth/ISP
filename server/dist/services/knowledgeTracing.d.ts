import { KnowledgeState, MasteryLevel } from '../types/index.js';
export declare function getMasteryLevel(mastery: number): MasteryLevel;
export declare function updateMastery(currentMastery: number, isCorrect: boolean): number;
export declare function getStudentMastery(studentId: string): Promise<KnowledgeState[]>;
export declare function getTopicMastery(studentId: string, topic: string): Promise<KnowledgeState | null>;
export declare function updateStudentMastery(studentId: string, topic: string, subject: string, isCorrect: boolean): Promise<KnowledgeState>;
export declare function getStudentWeakTopics(studentId: string): Promise<KnowledgeState[]>;
export declare function getClassMasteryOverview(_sessionId: string): Promise<{
    topic: string;
    avgMastery: number;
    masteryDistribution: Record<MasteryLevel, number>;
}[]>;
