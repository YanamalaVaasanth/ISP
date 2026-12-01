import { LearningRecommendation } from '../types/index.js';
export declare function generateRecommendations(studentId: string, sessionId: string): Promise<LearningRecommendation>;
export declare function getStudentRecommendations(studentId: string): Promise<LearningRecommendation[]>;
