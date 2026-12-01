import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database.js';
import { config } from '../config/env.js';
import { MicroQuiz, MicroQuizQuestion, QuizAttempt } from '../types/index.js';
import { validateLLMOutput } from './aiOutputValidator.js';
import { z } from 'zod';

const microQuizSchema = z.object({
  questions: z.array(z.object({
    question: z.string(),
    options: z.array(z.string()).length(4),
    correctAnswer: z.number().min(0).max(3),
    explanation: z.string().min(1),
  })),
});

export function generateTemplateQuestions(
  topic: string,
  concept: string | undefined,
  difficulty: string,
  count: number,
  quizId: string,
  sessionId: string
): MicroQuizQuestion[] {
  const questions: MicroQuizQuestion[] = [];
  for (let i = 0; i < count; i++) {
    questions.push({
      id: uuidv4(),
      quizId,
      sessionId,
      question: `Sample ${difficulty} question about ${concept || topic} (${i + 1})?`,
      options: ['Option A', 'Option B', 'Option C', 'Option D'],
      correctAnswer: 0,
      explanation: `This is a sample explanation for ${concept || topic}.`,
      difficulty: difficulty as 'easy' | 'medium' | 'hard',
      topic,
      concept,
      order: i,
    });
  }
  return questions;
}

export async function generateMicroQuiz(data: {
  sessionId: string;
  topic: string;
  concept?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  count?: number;
  interventionId?: string;
}): Promise<MicroQuiz> {
  const count = data.count || 3;
  const quizId = uuidv4();

  let questions = generateTemplateQuestions(data.topic, data.concept, data.difficulty, count, quizId, data.sessionId);

  if (config.watsonxApiKey && config.watsonxProjectId) {
    try {
      // Try to import and use watsonx generateText
      const { generateText } = await import('./watsonxService.js');
      const prompt = `Generate a ${data.difficulty} micro-quiz with ${count} questions about ${data.topic}${data.concept ? ` (specifically focusing on ${data.concept})` : ''}.
Return JSON: { "questions": [ { "question": "...", "options": ["...","...","...","..."], "correctAnswer": 0, "explanation": "..." } ] }`;

      const response = await generateText(prompt);
      const validation = validateLLMOutput(response, microQuizSchema);

      if (validation.success && validation.data) {
        questions = validation.data.questions.map((q, i) => ({
          id: uuidv4(),
          quizId,
          sessionId: data.sessionId,
          question: q.question,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          difficulty: data.difficulty,
          topic: data.topic,
          concept: data.concept,
          order: i,
        }));
      }
    } catch (e) {
      console.warn('Failed to generate quiz via LLM, using template fallback.');
    }
  }

  const quiz: MicroQuiz = {
    id: quizId,
    sessionId: data.sessionId,
    topic: data.topic,
    concept: data.concept,
    difficulty: data.difficulty,
    questions,
    interventionId: data.interventionId,
    status: 'active',
    createdAt: new Date().toISOString(),
  };

  await db.quizQuestions.insert(quiz);
  return quiz;
}

export function adaptDifficulty(
  currentDifficulty: 'easy' | 'medium' | 'hard',
  scorePercent: number
): 'easy' | 'medium' | 'hard' {
  if (scorePercent >= 80) {
    if (currentDifficulty === 'easy') return 'medium';
    if (currentDifficulty === 'medium') return 'hard';
    return 'hard';
  }
  if (scorePercent < 50) {
    if (currentDifficulty === 'hard') return 'medium';
    if (currentDifficulty === 'medium') return 'easy';
    return 'easy';
  }
  return currentDifficulty;
}

export async function submitQuizAttempt(data: {
  quizId: string;
  sessionId: string;
  studentId: string;
  answers: { questionId: string; selectedAnswer: number }[];
}): Promise<{ score: number; total: number; correctAnswers: number; nextDifficulty: 'easy' | 'medium' | 'hard' }> {
  const quiz = await db.quizQuestions.findOne({ id: data.quizId }) as unknown as MicroQuiz | null;
  if (!quiz) throw new Error('Quiz not found');

  let correctAnswers = 0;
  const gradedAnswers = data.answers.map((ans) => {
    const q = quiz.questions.find((q) => q.id === ans.questionId);
    const correct = q ? q.correctAnswer === ans.selectedAnswer : false;
    if (correct) correctAnswers++;
    return { ...ans, correct, responseTime: 0 };
  });

  const total = quiz.questions.length;
  const scorePercent = total > 0 ? (correctAnswers / total) * 100 : 0;
  const nextDifficulty = adaptDifficulty(quiz.difficulty, scorePercent);

  const attempt: QuizAttempt = {
    id: uuidv4(),
    quizId: data.quizId,
    sessionId: data.sessionId,
    studentId: data.studentId,
    answers: gradedAnswers,
    score: scorePercent,
    totalQuestions: total,
    completedAt: new Date().toISOString(),
  };

  await db.quizAttempts.insert(attempt);

  return { score: scorePercent, total, correctAnswers, nextDifficulty };
}

export async function getQuizResults(sessionId: string): Promise<{
  avgScore: number;
  totalAttempts: number;
  difficultyBreakdown: Record<string, number>;
}> {
  const attempts = await db.quizAttempts.find({ sessionId }) as unknown as QuizAttempt[];
  const totalAttempts = attempts.length;

  if (totalAttempts === 0) {
    return { avgScore: 0, totalAttempts: 0, difficultyBreakdown: {} };
  }

  let totalScore = 0;
  const difficultyBreakdown: Record<string, number> = {};

  for (const attempt of attempts) {
    totalScore += attempt.score;
    const quiz = await db.quizQuestions.findOne({ id: attempt.quizId }) as unknown as MicroQuiz | null;
    if (quiz) {
      difficultyBreakdown[quiz.difficulty] = (difficultyBreakdown[quiz.difficulty] || 0) + 1;
    }
  }

  return { avgScore: totalScore / totalAttempts, totalAttempts, difficultyBreakdown };
}
