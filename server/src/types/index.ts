export interface Teacher {
  id: string;
  name: string;
  email: string;
  password: string;
  department: string;
  subjects: string[];
  profilePicture: string;
  createdAt: string;
  updatedAt: string;
}

export interface Student {
  id: string;
  name: string;
  rollNumber: string;
  department: string;
  semester: number;
  section: string;
  sessionId: string;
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

export interface FeedbackEntry {
  id: string;
  sessionId: string;
  socketId: string;
  response: 'understand' | 'need-example' | 'dont-understand';
  timestamp: string;
}

export interface AnonymousQuestion {
  id: string;
  sessionId: string;
  question: string;
  category: string;
  timestamp: string;
  clusterId?: string;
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

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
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

export interface UnderstandingSnapshot {
  timestamp: string;
  understand: number;
  needExample: number;
  dontUnderstand: number;
  score: number;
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

export interface NotificationPayload {
  type: 'class-started' | 'attendance-closed' | 'low-understanding' | 'lecture-ended' | 'report-ready' | 'quiz-ready';
  title: string;
  message: string;
  timestamp: string;
}

// =============================================================
// NEW TYPES — AI/ML Closed-Loop Classroom Intelligence
// =============================================================

// --- Intervention ---

export type InterventionType = 'explain-again' | 'give-example' | 'show-diagram' | 'practice-problem' | 'micro-quiz';

export interface Intervention {
  id: string;
  sessionId: string;
  teacherId: string;
  type: InterventionType;
  topic: string;
  concept?: string;
  preScore: number;
  postScore?: number;
  status: 'pending' | 'active' | 'completed';
  startedAt: string;
  completedAt?: string;
  duration?: number;
  quizId?: string;
  createdAt: string;
}

export interface InterventionResult {
  id: string;
  interventionId: string;
  sessionId: string;
  preScore: number;
  postScore: number;
  improvement: number;
  effectiveness: 'highly-effective' | 'effective' | 'marginal' | 'ineffective';
  calculatedAt: string;
}

// --- Micro Quiz ---

export interface MicroQuizQuestion {
  id: string;
  quizId: string;
  sessionId: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  topic: string;
  concept?: string;
  order: number;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  sessionId: string;
  studentId: string;
  answers: { questionId: string; selectedAnswer: number; correct: boolean; responseTime: number }[];
  score: number;
  totalQuestions: number;
  completedAt: string;
}

export interface MicroQuiz {
  id: string;
  sessionId: string;
  interventionId?: string;
  topic: string;
  concept?: string;
  questions: MicroQuizQuestion[];
  difficulty: 'easy' | 'medium' | 'hard';
  status: 'generating' | 'active' | 'completed';
  createdAt: string;
  completedAt?: string;
}

// --- Knowledge Tracing ---

export type MasteryLevel = 'needs-revision' | 'developing' | 'proficient' | 'strong';

export interface KnowledgeState {
  id: string;
  studentId: string;
  topic: string;
  subject: string;
  mastery: number; // 0-1 probability of mastery
  masteryLevel: MasteryLevel;
  totalAttempts: number;
  correctAttempts: number;
  lastUpdated: string;
  history: { timestamp: string; mastery: number; source: string }[];
}

// --- Learning Recommendations ---

export interface LearningRecommendation {
  id: string;
  studentId: string;
  sessionId: string;
  weakTopics: string[];
  recommendedPath: { topic: string; reason: string; priority: number }[];
  prerequisites: string[];
  generatedAt: string;
}

// --- NLP / Question Analysis ---

export interface QuestionEmbedding {
  id: string;
  questionId: string;
  sessionId: string;
  vector: number[];
  model: string;
  dimensions: number;
  createdAt: string;
}

export interface QuestionCluster {
  id: string;
  sessionId: string;
  title: string;
  questions: { id: string; question: string; similarity: number }[];
  size: number;
  mainConcept?: string;
  createdAt: string;
}

export interface Misconception {
  id: string;
  sessionId: string;
  concept: string;
  description: string;
  evidence: string[];
  studentCount: number;
  severity: 'low' | 'medium' | 'high';
  recommendedAction: string;
  detectedAt: string;
}

// --- ML Predictions ---

export interface MLPrediction {
  id: string;
  sessionId: string;
  modelName: string;
  modelVersion: string;
  prediction: number;
  confidence: number;
  features: Record<string, number>;
  featureImportance?: Record<string, number>;
  timestamp: string;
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

// --- RAG / Documents ---

export interface CourseDocument {
  id: string;
  sessionId: string;
  teacherId: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  chunkCount: number;
  status: 'processing' | 'ready' | 'error';
  uploadedAt: string;
}

export interface DocumentChunk {
  id: string;
  documentId: string;
  sessionId: string;
  content: string;
  embedding?: number[];
  pageNumber?: number;
  chunkIndex: number;
  metadata: Record<string, string>;
}

// --- Anomaly Detection ---

export interface AnomalyEvent {
  id: string;
  sessionId: string;
  type: string;
  description: string;
  anomalyScore: number;
  normalRange: { min: number; max: number };
  observedValue: number;
  timestamp: string;
  reviewed: boolean;
}

// --- AI Request Logging ---

export interface AIRequest {
  id: string;
  provider: 'watsonx' | 'local';
  endpoint: string;
  modelId?: string;
  latencyMs: number;
  success: boolean;
  fallbackUsed: boolean;
  errorMessage?: string;
  timestamp: string;
}

// --- Copilot ---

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
  timestamp: string;
}

export interface ConceptNode {
  id: string;
  name: string;
  subject: string;
  prerequisites: string[];
  relatedConcepts: string[];
  difficulty: 'low' | 'medium' | 'high';
  avgClassScore?: number;
  commonMisconceptions: string[];
}

// =============================================
// ENHANCED QUIZ SYSTEM
// =============================================

export type QuizQuestionType = 'mcq' | 'true-false' | 'short-answer';
export type QuizStatus = 'draft' | 'published' | 'active' | 'completed';
export type QuizSource = 'manual' | 'ai' | 'course-material' | 'micro-quiz';
export type GradingMethod = 'deterministic' | 'ai' | 'pending';

export interface Quiz {
  id: string;
  sessionId: string;
  teacherId: string;
  title: string;
  topic: string;
  description: string;
  duration: number; // minutes
  status: QuizStatus;
  source: QuizSource;
  difficulty: 'easy' | 'medium' | 'hard';
  questionCount: number;
  questions: FullQuizQuestion[];
  createdAt: string;
  publishedAt: string | null;
  completedAt: string | null;
}

export interface FullQuizQuestion {
  id: string;
  quizId: string;
  type: QuizQuestionType;
  question: string;
  options: string[]; // 4 for MCQ, 2 for T/F, empty for short-answer
  correctAnswer: number | null; // index for MCQ/TF, null for short-answer
  expectedAnswer: string | null; // for short-answer grading
  keyConcepts: string[]; // rubric concepts for short-answer
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  maxScore: number;
  order: number;
}

export interface QuizAttemptFull {
  id: string;
  quizId: string;
  sessionId: string;
  studentId: string;
  studentName: string;
  answers: QuizAnswer[];
  totalScore: number;
  maxPossibleScore: number;
  percentage: number;
  startedAt: string;
  completedAt: string;
  timeTaken: number; // seconds
}

export interface QuizAnswer {
  id: string;
  attemptId: string;
  questionId: string;
  questionType: QuizQuestionType;
  answer: string; // selected option index as string for MCQ/TF, text for short-answer
  score: number;
  maxScore: number;
  gradingMethod: GradingMethod;
  isCorrect: boolean | null; // null for pending AI evaluation
  submittedAt: string;
}

export interface AIEvaluation {
  id: string;
  answerId: string;
  attemptId: string;
  questionId: string;
  score: number;
  maxScore: number;
  confidence: number; // 0-1
  conceptsCovered: string[];
  conceptsMissing: string[];
  feedback: string;
  needsTeacherReview: boolean;
  teacherOverrideScore: number | null;
  teacherOverrideBy: string | null;
  teacherOverrideAt: string | null;
  teacherOverrideReason: string | null;
  semanticSimilarity: number; // 0-1
  model: string;
  modelVersion: string;
  createdAt: string;
}

export interface QuizAnalytics {
  quizId: string;
  totalAttempts: number;
  averageScore: number;
  highestScore: number;
  lowestScore: number;
  averageTimeTaken: number;
  questionStats: QuestionStat[];
  aiInsight: string | null;
  mostDifficultConcept: string | null;
  commonMisconception: string | null;
  recommendedExplanation: string | null;
}

export interface QuestionStat {
  questionId: string;
  questionText: string;
  questionType: QuizQuestionType;
  percentCorrect: number;
  averageScore: number;
  commonWrongAnswer: string | null;
}

// =============================================
// SCREEN SHARING (WebRTC Signaling)
// =============================================

export interface ScreenShareSignal {
  sessionId: string;
  type: 'offer' | 'answer' | 'ice-candidate';
  senderId: string;
  targetId?: string;
  data: RTCSessionDescriptionInit | RTCIceCandidateInit | any;
}

export interface ScreenShareState {
  active: boolean;
  teacherSocketId: string | null;
  startedAt: string | null;
}
