export interface Teacher {
  id: string;
  name: string;
  email: string;
  department: string;
  subjects: string[];
  profilePicture: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClassSession {
  id: string;
  teacherId: string;
  classCode: string;
  subject: string;
  topic: string;
  semester: number;
  section: string;
  duration: number;
  description: string;
  attendanceWindow: number;
  status: 'waiting' | 'active' | 'ended';
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentName: string;
  rollNumber: string;
  department: string;
  semester: number;
  section: string;
  joinTime: string;
  status: 'present' | 'late' | 'absent';
}

export interface AnonymousQuestion {
  id: string;
  sessionId: string;
  question: string;
  category: string;
  timestamp: string;
}

export interface AIRecommendation {
  id: string;
  sessionId: string;
  type: 'teaching-tip' | 'alert' | 'suggestion';
  message: string;
  priority: 'low' | 'medium' | 'high';
  timestamp: string;
  dismissed: boolean;
}

export interface LiveSessionState {
  sessionId: string;
  connectedStudents: number;
  feedbackCounts: {
    understand: number;
    needExample: number;
    dontUnderstand: number;
  };
  understandingScore: number;
  scoreLabel: string;
  questions: AnonymousQuestion[];
  recommendations: AIRecommendation[];
  timeline: UnderstandingSnapshot[];
}

export interface UnderstandingSnapshot {
  timestamp: string;
  understand: number;
  needExample: number;
  dontUnderstand: number;
  score: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

export interface LectureReport {
  id: string;
  sessionId: string;
  teacherId: string;
  summary: string;
  mostDifficultTopic: string;
  mostAskedQuestion: string;
  mostConfusedConcept: string;
  understandingTrend: number[];
  participationRate: number;
  attendanceSummary: {
    total: number;
    present: number;
    late: number;
    absent: number;
  };
  recommendations: string[];
  practiceQuestions: QuizQuestion[];
  quiz: QuizQuestion[];
  homeworkSuggestions: string[];
  revisionNotes: string;
  createdAt: string;
}

export interface StudentReport {
  sessionId: string;
  lectureSummary: string;
  quiz: QuizQuestion[];
  revisionNotes: string;
  practiceQuestions: QuizQuestion[];
  aiExplanation: string;
  recommendedResources: string[];
}

export interface AnalyticsOverview {
  totalClasses: number;
  activeSessions: number;
  totalStudents: number;
  averageAttendance: number;
  averageUnderstanding: number;
  totalQuestions: number;
  recentClasses: ClassSession[];
}

export interface AttendanceSummary {
  records: AttendanceRecord[];
  summary: {
    total: number;
    present: number;
    late: number;
    absent: number;
    percentage: number;
  };
}

// === NEW TYPES ===

export type InterventionType = 'explain-again' | 'give-example' | 'show-diagram' | 'practice-problem' | 'micro-quiz';

export interface Intervention {
  id: string;
  sessionId: string;
  type: InterventionType;
  topic: string;
  concept?: string;
  preScore: number;
  postScore?: number;
  status: 'pending' | 'active' | 'completed';
  startedAt: string;
  completedAt?: string;
  duration?: number;
}

export interface InterventionResult {
  id: string;
  interventionId: string;
  preScore: number;
  postScore: number;
  improvement: number;
  effectiveness: 'highly-effective' | 'effective' | 'marginal' | 'ineffective';
}

export interface MicroQuiz {
  id: string;
  sessionId: string;
  topic: string;
  concept?: string;
  questions: MicroQuizQuestion[];
  difficulty: 'easy' | 'medium' | 'hard';
  status: 'generating' | 'active' | 'completed';
}

export interface MicroQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  topic: string;
}

export type MasteryLevel = 'needs-revision' | 'developing' | 'proficient' | 'strong';

export interface KnowledgeState {
  id: string;
  topic: string;
  subject: string;
  mastery: number;
  masteryLevel: MasteryLevel;
  totalAttempts: number;
  correctAttempts: number;
}

export interface LearningRecommendation {
  id: string;
  weakTopics: string[];
  recommendedPath: { topic: string; reason: string; priority: number }[];
  prerequisites: string[];
}

export interface Misconception {
  id: string;
  concept: string;
  description: string;
  evidence: string[];
  studentCount: number;
  severity: 'low' | 'medium' | 'high';
  recommendedAction: string;
}

export interface QuestionCluster {
  id: string;
  title: string;
  questions: { id: string; question: string; similarity: number }[];
  size: number;
  mainConcept?: string;
}

export interface MLPrediction {
  risk: number;
  needsIntervention: boolean;
  confidence: number;
  modelUsed: string;
  explanation?: string;
  topFactors?: { feature: string; importance: number; direction: string; description: string }[];
}

export interface ModelPerformance {
  name: string;
  version: string;
  type: 'classification' | 'regression';
  metrics: Record<string, number>;
  trainingDate: string;
  datasetSize: number;
  status: 'active' | 'candidate' | 'retired';
}

export interface CopilotResponse {
  currentStatus: string;
  mainIssue: string;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  riskScore: number;
  recommendedActions: string[];
  misconceptions: Misconception[];
  questionClusters: QuestionCluster[];
  trendAnalysis: {
    trend: string;
    predictedScore: number;
    changePoints: { index: number; magnitude: number }[];
  };
}

export interface AssistantResponse {
  message: string;
  type: 'explanation' | 'example' | 'practice' | 'feedback' | 'summary';
  sources?: string[];
  followUp?: string[];
}

export interface EarlyWarning {
  currentScore: number;
  predictedScore: number;
  predictionMinutes: number;
  interventionProbability: number;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  triggers: string[];
}

export interface ConceptNode {
  id: string;
  name: string;
  subject: string;
  prerequisites: string[];
  relatedConcepts: string[];
  difficulty: 'low' | 'medium' | 'high';
}
