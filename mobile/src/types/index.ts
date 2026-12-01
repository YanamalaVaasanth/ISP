export interface Teacher {
  id: string;
  name: string;
  email: string;
  department: string;
  subjects: string[];
}

export interface Class {
  id: string;
  teacherId: string;
  name: string;
  code: string;
  description?: string;
  subject: string;
  semester: number;
  section: string;
  activeSessionId?: string | null;
  createdAt: string;
}

export interface LectureSession {
  id: string;
  classId: string;
  teacherId: string;
  topic: string;
  active: boolean;
  startedAt: string;
  endedAt?: string;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  name: string;
  rollNumber: string;
  department: string;
  semester: number;
  section: string;
  joinedAt: string;
}

export interface StudentReport {
  sessionId: string;
  studentId: string;
  attendanceDuration: number;
  feedbackGivenCount: number;
  strongConcepts: string[];
  weakConcepts: string[];
  recommendedResources: string[];
  revisionNotes: string;
}

export type MasteryLevel = 'needs-revision' | 'developing' | 'proficient' | 'strong';

export interface TopicMastery {
  topicId: string;
  topicName: string;
  masteryScore: number;
  level: MasteryLevel;
}

export interface Recommendation {
  id: string;
  type: string;
  description: string;
  actionUrl?: string;
}

export interface FullQuizQuestion {
  id: string;
  quizId: string;
  type: 'mcq' | 'true-false' | 'short-answer';
  question: string;
  options: string[];
  correctAnswer: number | null;
  expectedAnswer: string | null;
  keyConcepts: string[];
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  maxScore: number;
  order: number;
}

export interface Quiz {
  id: string;
  sessionId: string;
  teacherId: string;
  title: string;
  topic: string;
  description?: string;
  duration: number; // in minutes
  status: 'draft' | 'published' | 'active' | 'completed';
  source: 'manual' | 'ai' | 'course-material' | 'micro-quiz';
  difficulty: 'easy' | 'medium' | 'hard';
  questionCount: number;
  questions: FullQuizQuestion[];
  createdAt: string;
  publishedAt?: string;
  completedAt?: string;
}

export interface QuizAnswer {
  questionId: string;
  questionType: 'mcq' | 'true-false' | 'short-answer';
  answer: string; // selected index for MCQ/TF, or raw text for short-answer
}

export interface QuizAttemptFull {
  id: string;
  quizId: string;
  sessionId: string;
  studentId: string;
  studentName: string;
  answers: QuizAnswerResult[];
  totalScore: number;
  maxPossibleScore: number;
  percentage: number;
  startedAt: string;
  completedAt: string;
  timeTaken: number;
}

export interface QuizAnswerResult {
  id: string;
  attemptId: string;
  questionId: string;
  questionType: 'mcq' | 'true-false' | 'short-answer';
  answer: string;
  score: number;
  maxScore: number;
  gradingMethod: 'deterministic' | 'ai' | 'pending';
  isCorrect: boolean | null;
  submittedAt: string;
  aiEvaluation?: AIEvaluation;
}

export interface AIEvaluation {
  id: string;
  answerId: string;
  attemptId: string;
  questionId: string;
  score: number;
  maxScore: number;
  confidence: number;
  conceptsCovered: string[];
  conceptsMissing: string[];
  feedback: string;
  needsTeacherReview: boolean;
  teacherOverrideScore?: number;
  semanticSimilarity?: number;
  model?: string;
  createdAt: string;
}
