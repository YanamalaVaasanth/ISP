import { ConceptNode } from '../types/index.js';
export declare const CS_KNOWLEDGE_GRAPH: ConceptNode[];
export declare function getConceptNode(name: string): ConceptNode | undefined;
export declare function getPrerequisites(topic: string): string[];
export declare function getRelatedConcepts(topic: string): string[];
export declare function getNextTopics(topic: string): string[];
export declare function getLearningPath(from: string, to: string): string[];
export declare function getTopicDifficulty(topic: string): 'low' | 'medium' | 'high';
export declare function getAllConcepts(): ConceptNode[];
