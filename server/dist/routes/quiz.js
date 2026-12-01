import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { generateMicroQuiz, submitQuizAttempt, getQuizResults } from '../services/quizService.js';
import { createQuiz, generateAIQuiz, generateQuizFromMaterial, updateQuizQuestions, publishQuiz, submitQuizFull, getQuizAnalyticsFull, getTeacherReviewQueue, overrideAIScore, } from '../services/quizManager.js';
import { db } from '../config/database.js';
const router = Router();
// =============================================
// EXISTING MICRO-QUIZ ENDPOINTS (preserved)
// =============================================
const generateSchema = z.object({
    sessionId: z.string(),
    topic: z.string(),
    concept: z.string().optional(),
    difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
    count: z.number().optional()
});
const submitSchema = z.object({
    quizId: z.string(),
    sessionId: z.string(),
    studentId: z.string(),
    answers: z.array(z.object({
        questionId: z.string(),
        selectedAnswer: z.number()
    }))
});
router.post('/generate', authMiddleware, validate(generateSchema), async (req, res) => {
    try {
        const { sessionId, topic, concept, difficulty, count } = req.body;
        const quiz = await generateMicroQuiz({ sessionId, topic, concept, difficulty: difficulty || 'medium', count });
        res.json(quiz);
    }
    catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});
router.post('/:id/submit', validate(submitSchema), async (req, res) => {
    try {
        const { quizId, sessionId, studentId, answers } = req.body;
        const result = await submitQuizAttempt({ quizId, sessionId, studentId, answers });
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});
router.get('/questions/:quizId', async (req, res) => {
    try {
        const quizId = req.params.quizId;
        // First, try searching in db.quizQuestions (Micro-Quiz)
        let quiz = await db.quizQuestions.findOne({ id: quizId });
        if (quiz) {
            res.json(quiz);
            return;
        }
        // If not found, try searching in db.quizzes (Enhanced/Full Quiz)
        const fullQuiz = await db.quizzes.findOne({ id: quizId });
        if (fullQuiz) {
            // Strip correct answers for safety
            const safeQuiz = {
                id: fullQuiz.id,
                sessionId: fullQuiz.sessionId,
                title: fullQuiz.title,
                topic: fullQuiz.topic,
                description: fullQuiz.description,
                duration: fullQuiz.duration,
                difficulty: fullQuiz.difficulty,
                questionCount: fullQuiz.questionCount,
                questions: fullQuiz.questions.map(q => ({
                    id: q.id,
                    type: q.type,
                    question: q.question,
                    options: q.options,
                    difficulty: q.difficulty,
                    maxScore: q.maxScore,
                    order: q.order
                }))
            };
            res.json(safeQuiz);
            return;
        }
        res.status(404).json({ error: 'Quiz not found' });
    }
    catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});
// =============================================
// ENHANCED QUIZ SYSTEM ENDPOINTS
// =============================================
// Create quiz manually
const createSchema = z.object({
    sessionId: z.string(),
    title: z.string().min(1),
    topic: z.string().min(1),
    description: z.string().optional(),
    duration: z.number().min(1).max(180),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    questions: z.array(z.object({
        type: z.enum(['mcq', 'true-false', 'short-answer']),
        question: z.string().min(1),
        options: z.array(z.string()),
        correctAnswer: z.number().nullable(),
        expectedAnswer: z.string().nullable().optional(),
        keyConcepts: z.array(z.string()).optional(),
        explanation: z.string().min(1),
        difficulty: z.enum(['easy', 'medium', 'hard']),
        maxScore: z.number().optional(),
    })).min(1),
});
router.post('/create', authMiddleware, validate(createSchema), async (req, res) => {
    try {
        const quiz = await createQuiz(req.teacherId, req.body);
        res.json(quiz);
    }
    catch (err) {
        res.status(400).json({ message: err.message || 'Failed to create quiz' });
    }
});
// AI quiz generation
const aiGenSchema = z.object({
    sessionId: z.string(),
    topic: z.string().min(1),
    count: z.number().min(1).max(20),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    questionType: z.enum(['mcq', 'true-false', 'short-answer']),
    description: z.string().optional(),
    objectives: z.string().optional(),
});
router.post('/generate-ai', authMiddleware, validate(aiGenSchema), async (req, res) => {
    try {
        const quiz = await generateAIQuiz(req.teacherId, req.body);
        res.json(quiz);
    }
    catch (err) {
        res.status(500).json({ message: err.message || 'AI generation failed' });
    }
});
// Generate from Course Material
const fromMaterialSchema = z.object({
    sessionId: z.string(),
    documentId: z.string(),
    count: z.number().min(1).max(20),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    questionType: z.enum(['mcq', 'true-false', 'short-answer']),
});
router.post('/generate-from-material', authMiddleware, validate(fromMaterialSchema), async (req, res) => {
    try {
        const quiz = await generateQuizFromMaterial(req.teacherId, req.body);
        res.json(quiz);
    }
    catch (err) {
        res.status(500).json({ message: err.message || 'Material quiz generation failed' });
    }
});
// List teacher's draft quizzes
router.get('/drafts', authMiddleware, async (req, res) => {
    try {
        const quizzes = await db.quizzes.find({ teacherId: req.teacherId });
        res.json(quizzes);
    }
    catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});
// List quizzes for a session
router.get('/list/:sessionId', authMiddleware, async (req, res) => {
    try {
        const quizzes = await db.quizzes.find({ sessionId: req.params.sessionId, teacherId: req.teacherId });
        res.json(quizzes);
    }
    catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});
// Get published quizzes for students (NO correct answers sent)
router.get('/available/:sessionId', async (req, res) => {
    try {
        const quizzes = await db.quizzes.find({ sessionId: req.params.sessionId, status: 'published' });
        const safe = quizzes.map(q => ({
            id: q.id, title: q.title, topic: q.topic, description: q.description,
            duration: q.duration, difficulty: q.difficulty, questionCount: q.questionCount,
            questions: q.questions.map(qq => ({
                id: qq.id, type: qq.type, question: qq.question, options: qq.options,
                difficulty: qq.difficulty, maxScore: qq.maxScore, order: qq.order,
                // NO correctAnswer, expectedAnswer, keyConcepts sent
            })),
        }));
        res.json(safe);
    }
    catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});
// Update quiz questions (draft only)
router.put('/:id/questions', authMiddleware, async (req, res) => {
    try {
        const quiz = await updateQuizQuestions(req.params.id, req.teacherId, req.body.questions);
        res.json(quiz);
    }
    catch (err) {
        res.status(400).json({ message: err.message });
    }
});
// Publish quiz
router.post('/:id/publish', authMiddleware, async (req, res) => {
    try {
        const quiz = await publishQuiz(req.params.id, req.teacherId);
        res.json(quiz);
    }
    catch (err) {
        res.status(400).json({ message: err.message });
    }
});
// Student full quiz submission
const submitFullSchema = z.object({
    studentId: z.string(),
    studentName: z.string(),
    answers: z.array(z.object({ questionId: z.string(), answer: z.string() })),
    startedAt: z.string(),
});
router.post('/:id/submit-full', validate(submitFullSchema), async (req, res) => {
    try {
        const result = await submitQuizFull(req.params.id, req.body);
        res.json(result);
    }
    catch (err) {
        res.status(400).json({ message: err.message });
    }
});
// Get student's quiz results
router.get('/:id/results/:studentId', async (req, res) => {
    try {
        const attempt = await db.quizAttempts.findOne({ quizId: req.params.id, studentId: req.params.studentId });
        if (!attempt) {
            res.status(404).json({ error: 'Attempt not found' });
            return;
        }
        res.json(attempt);
    }
    catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});
// Quiz analytics
router.get('/:id/analytics', authMiddleware, async (req, res) => {
    try {
        const analytics = await getQuizAnalyticsFull(req.params.id);
        res.json(analytics);
    }
    catch (err) {
        res.status(500).json({ message: err.message });
    }
});
// Teacher review queue — MUST be before /:sessionId to avoid being shadowed
router.get('/review/queue', authMiddleware, async (req, res) => {
    try {
        const queue = await getTeacherReviewQueue(req.teacherId);
        res.json(queue);
    }
    catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});
// Get session results (existing, kept for backward compat)
router.get('/:sessionId', authMiddleware, async (req, res) => {
    try {
        const results = await getQuizResults(req.params.sessionId);
        res.json(results);
    }
    catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});
// Override AI score
const overrideSchema = z.object({ score: z.number().min(0), reason: z.string() });
router.put('/evaluation/:id/override', authMiddleware, validate(overrideSchema), async (req, res) => {
    try {
        const result = await overrideAIScore(req.params.id, req.teacherId, req.body.score, req.body.reason);
        res.json(result);
    }
    catch (err) {
        res.status(400).json({ message: err.message });
    }
});
export default router;
