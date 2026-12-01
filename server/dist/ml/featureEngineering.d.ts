export interface ClassroomFeatures {
    currentUnderstandingScore: number;
    previousUnderstandingScore: number;
    understandingDeclineRate: number;
    dontUnderstandPercentage: number;
    needExamplePercentage: number;
    questionFrequency: number;
    questionCategoryDistribution: Record<string, number>;
    attendanceRate: number;
    feedbackParticipationRate: number;
    lectureElapsedMinutes: number;
    sessionDurationMinutes: number;
    historicalTopicDifficulty: number;
    previousSessionScore: number;
    numberOfPreviousInterventions: number;
    previousInterventionEffectiveness: number;
}
export declare function extractFeatures(sessionState: any, sessionData: any, historicalData: any): ClassroomFeatures;
export declare function getFeatureNames(): string[];
export declare function featuresToVector(features: ClassroomFeatures): number[];
