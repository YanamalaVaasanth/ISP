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

export function extractFeatures(
  sessionState: any,
  sessionData: any,
  historicalData: any
): ClassroomFeatures {
  const counts = sessionState?.feedbackCounts || sessionState?.feedback || {};
  const understand = counts.understand || 0;
  const needExample = counts.needExample || 0;
  const dontUnderstand = counts.dontUnderstand || 0;
  const totalFeedback = understand + needExample + dontUnderstand;
  
  let currentUnderstandingScore = 0;
  if (totalFeedback > 0) {
    currentUnderstandingScore = (understand * 100 + needExample * 50 + dontUnderstand * 0) / totalFeedback;
  }

  const previousUnderstandingScore = historicalData?.lastSessionTopicScore || 0;
  const understandingDeclineRate = previousUnderstandingScore > 0 ? (previousUnderstandingScore - currentUnderstandingScore) / previousUnderstandingScore : 0;
  
  const dontUnderstandPercentage = totalFeedback > 0 ? (dontUnderstand / totalFeedback) * 100 : 0;
  const needExamplePercentage = totalFeedback > 0 ? (needExample / totalFeedback) * 100 : 0;

  let lectureElapsedMinutes = sessionState?.elapsedMinutes || 0;
  if (!lectureElapsedMinutes && sessionData?.startedAt) {
    lectureElapsedMinutes = Math.max(1, Math.round((Date.now() - new Date(sessionData.startedAt).getTime()) / 60000));
  }
  const questionCount = sessionState?.questions?.length || 0;
  const questionFrequency = lectureElapsedMinutes > 0 ? questionCount / lectureElapsedMinutes : 0;

  const attendanceRate = sessionData?.totalEnrolled > 0 
    ? ((sessionData?.presentCount || 0) / sessionData.totalEnrolled) * 100 
    : 100;
    
  const connectedStudents = sessionState?.connectedStudents || sessionData?.connectedStudents || 0;
  const feedbackParticipationRate = connectedStudents > 0
    ? (totalFeedback / connectedStudents) * 100
    : 0;

  return {
    currentUnderstandingScore,
    previousUnderstandingScore,
    understandingDeclineRate,
    dontUnderstandPercentage,
    needExamplePercentage,
    questionFrequency,
    questionCategoryDistribution: sessionState?.questionCategories || {},
    attendanceRate,
    feedbackParticipationRate,
    lectureElapsedMinutes,
    sessionDurationMinutes: sessionData?.scheduledDuration || 60,
    historicalTopicDifficulty: (() => {
      if (historicalData?.topicAvgScore !== undefined) return historicalData.topicAvgScore;
      if (historicalData?.topicHistory && historicalData.topicHistory.length > 0) {
        const sum = historicalData.topicHistory.reduce((acc: number, h: any) => acc + (h.score || 0), 0);
        return sum / historicalData.topicHistory.length;
      }
      return 0;
    })(),
    previousSessionScore: historicalData?.lastSessionScore || 0,
    numberOfPreviousInterventions: sessionState?.interventionsCount || 0,
    previousInterventionEffectiveness: (() => {
      if (historicalData?.avgInterventionBoost !== undefined) return historicalData.avgInterventionBoost;
      if (historicalData?.interventionHistory && historicalData.interventionHistory.length > 0) {
        const sum = historicalData.interventionHistory.reduce((acc: number, h: any) => acc + ((h.postScore || 0) - (h.preScore || 0)), 0);
        return sum / historicalData.interventionHistory.length;
      }
      return 0;
    })(),
  };
}

export function getFeatureNames(): string[] {
  return [
    'currentUnderstandingScore',
    'previousUnderstandingScore',
    'understandingDeclineRate',
    'dontUnderstandPercentage',
    'needExamplePercentage',
    'questionFrequency',
    'attendanceRate',
    'feedbackParticipationRate',
    'lectureElapsedMinutes',
    'sessionDurationMinutes',
    'historicalTopicDifficulty',
    'previousSessionScore',
    'numberOfPreviousInterventions',
    'previousInterventionEffectiveness'
  ];
}

export function featuresToVector(features: ClassroomFeatures): number[] {
  return [
    features.currentUnderstandingScore || 0,
    features.previousUnderstandingScore || 0,
    features.understandingDeclineRate || 0,
    features.dontUnderstandPercentage || 0,
    features.needExamplePercentage || 0,
    features.questionFrequency || 0,
    features.attendanceRate || 0,
    features.feedbackParticipationRate || 0,
    features.lectureElapsedMinutes || 0,
    features.sessionDurationMinutes || 0,
    features.historicalTopicDifficulty || 0,
    features.previousSessionScore || 0,
    features.numberOfPreviousInterventions || 0,
    features.previousInterventionEffectiveness || 0,
  ];
}
