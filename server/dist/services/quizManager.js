import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database.js';
import { config } from '../config/env.js';
import { validateWithRetry } from './aiOutputValidator.js';
import { evaluateShortAnswer } from './aiEvaluator.js';
import { z } from 'zod';
// =============================================
// Zod Schemas for AI Output Validation
// =============================================
const aiQuizQuestionSchema = z.object({
    type: z.enum(['mcq', 'true-false', 'short-answer']).default('mcq'),
    question: z.string().min(1),
    options: z.array(z.string()),
    correctAnswer: z.number().min(0),
    expectedAnswer: z.string().optional().default(''),
    keyConcepts: z.array(z.string()).optional().default([]),
    explanation: z.string().min(1),
    difficulty: z.enum(['easy', 'medium', 'hard']).optional(),
});
const aiQuizOutputSchema = z.object({
    title: z.string().optional(),
    questions: z.array(aiQuizQuestionSchema).min(1),
});
// =============================================
// Quiz Validation
// =============================================
export function validateQuizQuestions(questions) {
    const errors = [];
    questions.forEach((q, i) => {
        const prefix = `Q${i + 1}`;
        if (!q.question.trim())
            errors.push(`${prefix}: Question text is empty`);
        if (!q.explanation.trim())
            errors.push(`${prefix}: Explanation is empty`);
        if (q.type === 'mcq') {
            if (q.options.length !== 4)
                errors.push(`${prefix}: MCQ must have exactly 4 options`);
            if (q.options.some(o => !o.trim()))
                errors.push(`${prefix}: Options cannot be empty`);
            const unique = new Set(q.options.map(o => o.toLowerCase().trim()));
            if (unique.size !== q.options.length)
                errors.push(`${prefix}: Duplicate options found`);
            if (q.correctAnswer === null || q.correctAnswer < 0 || q.correctAnswer >= q.options.length) {
                errors.push(`${prefix}: Correct answer index out of range`);
            }
        }
        if (q.type === 'true-false') {
            if (q.options.length !== 2)
                errors.push(`${prefix}: True/False must have exactly 2 options`);
            if (q.correctAnswer === null || q.correctAnswer < 0 || q.correctAnswer > 1) {
                errors.push(`${prefix}: Correct answer must be 0 (True) or 1 (False)`);
            }
        }
        if (q.type === 'short-answer') {
            if (!q.expectedAnswer?.trim())
                errors.push(`${prefix}: Short answer needs an expected answer`);
            if (!q.keyConcepts || q.keyConcepts.length === 0)
                errors.push(`${prefix}: Short answer needs key concepts for rubric`);
        }
    });
    return { valid: errors.length === 0, errors };
}
// =============================================
// Quiz Creation
// =============================================
export async function createQuiz(teacherId, data) {
    const quizId = uuidv4();
    const questions = data.questions.map((q, i) => ({
        ...q,
        id: uuidv4(),
        quizId,
        order: i,
        maxScore: q.maxScore || (q.type === 'short-answer' ? 10 : 1),
        expectedAnswer: q.expectedAnswer || null,
        keyConcepts: q.keyConcepts || [],
        correctAnswer: q.correctAnswer ?? null,
    }));
    const validation = validateQuizQuestions(questions);
    if (!validation.valid) {
        throw new Error(`Validation failed: ${validation.errors.join('; ')}`);
    }
    const quiz = {
        id: quizId,
        sessionId: data.sessionId,
        teacherId,
        title: data.title,
        topic: data.topic,
        description: data.description || '',
        duration: data.duration,
        status: 'draft',
        source: 'manual',
        difficulty: data.difficulty,
        questionCount: questions.length,
        questions,
        createdAt: new Date().toISOString(),
        publishedAt: null,
        completedAt: null,
    };
    await db.quizzes.insert(quiz);
    return quiz;
}
// =============================================
// AI Quiz Generation
// =============================================
export async function generateAIQuiz(teacherId, data) {
    let result = null;
    const isWatsonxEnabled = config.watsonxApiKey && config.watsonxProjectId;
    if (isWatsonxEnabled) {
        try {
            const { generateText } = await import('./watsonxService.js');
            const typeInstructions = data.questionType === 'mcq'
                ? 'Each question must have exactly 4 options and a correctAnswer (0-3 index).'
                : data.questionType === 'true-false'
                    ? 'Each question must have options ["True", "False"] and correctAnswer 0 or 1.'
                    : 'Each question should have an empty options array, correctAnswer -1, and include expectedAnswer and keyConcepts.';
            const prompt = `You are an expert teacher creating a quiz.

Topic: ${data.topic}
Difficulty: ${data.difficulty}
Number of questions: ${data.count}
Question type: ${data.questionType}
${data.description ? `Description: ${data.description}` : ''}
${data.objectives ? `Learning objectives: ${data.objectives}` : ''}

${typeInstructions}

Return valid JSON matching this schema:
{
  "title": "Quiz title",
  "questions": [
    {
      "type": "${data.questionType}",
      "question": "question text",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": 0,
      "expectedAnswer": "",
      "keyConcepts": [],
      "explanation": "why this answer is correct",
      "difficulty": "${data.difficulty}"
    }
  ]
}`;
            result = await validateWithRetry(async (feedback) => {
                const fullPrompt = feedback ? `${prompt}\n\nPrevious attempt failed: ${feedback}` : prompt;
                return await generateText(fullPrompt, 2000);
            }, aiQuizOutputSchema, 1);
        }
        catch (e) {
            console.warn('AI quiz generation failed, falling back to local template generator.');
        }
    }
    if (!result) {
        const questionsList = [];
        for (let i = 0; i < data.count; i++) {
            if (data.questionType === 'mcq') {
                questionsList.push({
                    type: 'mcq',
                    question: `Sample MCQ question about ${data.topic} (${i + 1})?`,
                    options: ['Option A', 'Option B', 'Option C', 'Option D'],
                    correctAnswer: 0,
                    expectedAnswer: '',
                    keyConcepts: [],
                    explanation: `This is a sample explanation for ${data.topic}.`,
                    difficulty: data.difficulty,
                });
            }
            else if (data.questionType === 'true-false') {
                questionsList.push({
                    type: 'true-false',
                    question: `Is sample statement ${i + 1} about ${data.topic} true?`,
                    options: ['True', 'False'],
                    correctAnswer: 0,
                    expectedAnswer: '',
                    keyConcepts: [],
                    explanation: `This is a sample explanation for ${data.topic}.`,
                    difficulty: data.difficulty,
                });
            }
            else {
                questionsList.push({
                    type: 'short-answer',
                    question: `Explain the concept of ${data.topic} in your own words (${i + 1})?`,
                    options: [],
                    correctAnswer: -1,
                    expectedAnswer: `The student should address core attributes of ${data.topic}.`,
                    keyConcepts: [data.topic],
                    explanation: `Explanation of key aspects of ${data.topic}.`,
                    difficulty: data.difficulty,
                });
            }
        }
        result = {
            title: `${data.topic} Quiz (Local Fallback)`,
            questions: questionsList,
        };
    }
    const quizId = uuidv4();
    const questions = result.questions.map((q, i) => ({
        id: uuidv4(),
        quizId,
        type: q.type || data.questionType,
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer >= 0 ? q.correctAnswer : null,
        expectedAnswer: q.expectedAnswer || null,
        keyConcepts: q.keyConcepts || [],
        explanation: q.explanation,
        difficulty: q.difficulty || data.difficulty,
        maxScore: data.questionType === 'short-answer' ? 10 : 1,
        order: i,
    }));
    const quiz = {
        id: quizId,
        sessionId: data.sessionId,
        teacherId,
        title: result.title || `${data.topic} Quiz`,
        topic: data.topic,
        description: data.description || '',
        duration: 10,
        status: 'draft',
        source: 'ai',
        difficulty: data.difficulty,
        questionCount: questions.length,
        questions,
        createdAt: new Date().toISOString(),
        publishedAt: null,
        completedAt: null,
    };
    await db.quizzes.insert(quiz);
    return quiz;
}
// =============================================
// Quiz Management
// =============================================
export async function updateQuizQuestions(quizId, teacherId, questions) {
    const quiz = await db.quizzes.findOne({ id: quizId, teacherId });
    if (!quiz)
        throw new Error('Quiz not found');
    if (quiz.status !== 'draft')
        throw new Error('Can only edit draft quizzes');
    const validation = validateQuizQuestions(questions);
    if (!validation.valid)
        throw new Error(`Validation: ${validation.errors.join('; ')}`);
    await db.quizzes.update({ id: quizId }, { $set: { questions, questionCount: questions.length } });
    return { ...quiz, questions, questionCount: questions.length };
}
export async function publishQuiz(quizId, teacherId) {
    const quiz = await db.quizzes.findOne({ id: quizId, teacherId });
    if (!quiz)
        throw new Error('Quiz not found');
    if (quiz.status !== 'draft')
        throw new Error('Only draft quizzes can be published');
    const validation = validateQuizQuestions(quiz.questions);
    if (!validation.valid)
        throw new Error(`Cannot publish: ${validation.errors.join('; ')}`);
    const now = new Date().toISOString();
    await db.quizzes.update({ id: quizId }, { $set: { status: 'published', publishedAt: now } });
    return { ...quiz, status: 'published', publishedAt: now };
}
// =============================================
// Quiz Submission & Grading
// =============================================
export async function submitQuizFull(quizId, data) {
    const quiz = await db.quizzes.findOne({ id: quizId });
    if (!quiz)
        throw new Error('Quiz not found');
    if (quiz.status !== 'published' && quiz.status !== 'active')
        throw new Error('Quiz not available');
    const existingAttempt = await db.quizAttempts.findOne({ quizId, studentId: data.studentId });
    if (existingAttempt) {
        throw new Error('You have already submitted this quiz. Multiple attempts are not allowed.');
    }
    const attemptId = uuidv4();
    const now = new Date().toISOString();
    let totalScore = 0;
    let maxPossibleScore = 0;
    const gradedAnswers = [];
    for (const ans of data.answers) {
        const question = quiz.questions.find(q => q.id === ans.questionId);
        if (!question)
            continue;
        maxPossibleScore += question.maxScore;
        let score = 0;
        let isCorrect = null;
        let gradingMethod = 'deterministic';
        if (question.type === 'mcq' || question.type === 'true-false') {
            // Deterministic grading
            const selectedIndex = parseInt(ans.answer, 10);
            isCorrect = selectedIndex === question.correctAnswer;
            score = isCorrect ? question.maxScore : 0;
        }
        else if (question.type === 'short-answer') {
            // Mark as pending for AI evaluation
            gradingMethod = 'pending';
            isCorrect = null;
        }
        totalScore += score;
        const quizAnswer = {
            id: uuidv4(),
            attemptId,
            questionId: ans.questionId,
            questionType: question.type,
            answer: ans.answer,
            score,
            maxScore: question.maxScore,
            gradingMethod,
            isCorrect,
            submittedAt: now,
        };
        gradedAnswers.push(quizAnswer);
        await db.quizAnswers.insert(quizAnswer);
    }
    const startTime = new Date(data.startedAt).getTime();
    const endTime = new Date(now).getTime();
    const timeTaken = Math.round((endTime - startTime) / 1000);
    const attempt = {
        id: attemptId,
        quizId,
        sessionId: quiz.sessionId,
        studentId: data.studentId,
        studentName: data.studentName,
        answers: gradedAnswers,
        totalScore,
        maxPossibleScore,
        percentage: maxPossibleScore > 0 ? Math.round((totalScore / maxPossibleScore) * 100) : 0,
        startedAt: data.startedAt,
        completedAt: now,
        timeTaken,
    };
    await db.quizAttempts.insert(attempt);
    // Trigger async AI evaluation for short-answer questions
    triggerAIEvaluation(quiz, attemptId, gradedAnswers).catch(err => {
        console.error('AI evaluation error (non-blocking):', err);
    });
    return attempt;
}
async function triggerAIEvaluation(quiz, attemptId, answers) {
    const shortAnswers = answers.filter(a => a.questionType === 'short-answer');
    if (shortAnswers.length === 0)
        return;
    for (const ans of shortAnswers) {
        const question = quiz.questions.find(q => q.id === ans.questionId);
        if (!question)
            continue;
        try {
            const evaluation = await evaluateShortAnswer({
                answerId: ans.id,
                attemptId,
                questionId: ans.questionId,
                question: question.question,
                expectedAnswer: question.expectedAnswer || '',
                keyConcepts: question.keyConcepts,
                studentAnswer: ans.answer,
                maxScore: question.maxScore,
            });
            // Update the answer with AI score
            await db.quizAnswers.update({ id: ans.id }, { $set: { score: evaluation.score, gradingMethod: 'ai', isCorrect: evaluation.score >= question.maxScore * 0.5 } });
            // Update attempt total score
            const allAnswers = await db.quizAnswers.find({ attemptId });
            const newTotal = allAnswers.reduce((sum, a) => sum + a.score, 0);
            const maxTotal = allAnswers.reduce((sum, a) => sum + a.maxScore, 0);
            await db.quizAttempts.update({ id: attemptId }, { $set: { totalScore: newTotal, percentage: maxTotal > 0 ? Math.round((newTotal / maxTotal) * 100) : 0 } });
        }
        catch (err) {
            console.error(`AI evaluation failed for answer ${ans.id}:`, err);
            // Mark as needing teacher review
            const fallbackEval = {
                id: uuidv4(),
                answerId: ans.id,
                attemptId,
                questionId: ans.questionId,
                score: 0,
                maxScore: question.maxScore,
                confidence: 0,
                conceptsCovered: [],
                conceptsMissing: question.keyConcepts,
                feedback: 'AI evaluation unavailable — teacher review required.',
                needsTeacherReview: true,
                teacherOverrideScore: null,
                teacherOverrideBy: null,
                teacherOverrideAt: null,
                teacherOverrideReason: null,
                semanticSimilarity: 0,
                model: 'unavailable',
                modelVersion: 'N/A',
                createdAt: new Date().toISOString(),
            };
            await db.aiEvaluations.insert(fallbackEval);
        }
    }
}
// =============================================
// Quiz Analytics
// =============================================
export async function getQuizAnalyticsFull(quizId) {
    const quiz = await db.quizzes.findOne({ id: quizId });
    if (!quiz)
        throw new Error('Quiz not found');
    const attempts = await db.quizAttempts.find({ quizId });
    const totalAttempts = attempts.length;
    if (totalAttempts === 0) {
        return {
            quizId, totalAttempts: 0, averageScore: 0, highestScore: 0, lowestScore: 0,
            averageTimeTaken: 0, questionStats: [], aiInsight: null,
            mostDifficultConcept: null, commonMisconception: null, recommendedExplanation: null,
        };
    }
    const scores = attempts.map(a => a.percentage);
    const times = attempts.map(a => a.timeTaken);
    // Per-question stats
    const questionStats = [];
    for (const q of quiz.questions) {
        const answers = await db.quizAnswers.find({ questionId: q.id });
        const correct = answers.filter(a => a.isCorrect === true).length;
        const avgScore = answers.length > 0 ? answers.reduce((s, a) => s + a.score, 0) / answers.length : 0;
        questionStats.push({
            questionId: q.id,
            questionText: q.question,
            questionType: q.type,
            percentCorrect: answers.length > 0 ? Math.round((correct / answers.length) * 100) : 0,
            averageScore: Math.round(avgScore * 10) / 10,
            commonWrongAnswer: null,
        });
    }
    return {
        quizId,
        totalAttempts,
        averageScore: Math.round(scores.reduce((a, b) => a + b, 0) / totalAttempts),
        highestScore: Math.max(...scores),
        lowestScore: Math.min(...scores),
        averageTimeTaken: Math.round(times.reduce((a, b) => a + b, 0) / totalAttempts),
        questionStats,
        aiInsight: null,
        mostDifficultConcept: null,
        commonMisconception: null,
        recommendedExplanation: null,
    };
}
// =============================================
// Teacher Review
// =============================================
export async function getTeacherReviewQueue(teacherId) {
    const quizzes = await db.quizzes.find({ teacherId });
    const quizIds = quizzes.map(q => q.id);
    const allEvals = await db.aiEvaluations.find({ needsTeacherReview: true });
    // Filter to only evaluations belonging to this teacher's quizzes
    const filtered = [];
    for (const ev of allEvals) {
        const answer = await db.quizAnswers.findOne({ id: ev.answerId });
        if (answer) {
            const attempt = await db.quizAttempts.findOne({ id: answer.attemptId });
            if (attempt && quizIds.includes(attempt.quizId)) {
                filtered.push(ev);
            }
        }
    }
    return filtered;
}
export async function overrideAIScore(evaluationId, teacherId, newScore, reason) {
    const evaluation = await db.aiEvaluations.findOne({ id: evaluationId });
    if (!evaluation)
        throw new Error('Evaluation not found');
    await db.aiEvaluations.update({ id: evaluationId }, {
        $set: {
            teacherOverrideScore: newScore,
            teacherOverrideBy: teacherId,
            teacherOverrideAt: new Date().toISOString(),
            teacherOverrideReason: reason,
            needsTeacherReview: false,
        },
    });
    // Update the answer score
    await db.quizAnswers.update({ id: evaluation.answerId }, { $set: { score: newScore } });
    return { ...evaluation, teacherOverrideScore: newScore, needsTeacherReview: false };
}
export async function generateQuizFromMaterial(teacherId, data) {
    const doc = await db.courseDocuments.findOne({ id: data.documentId });
    if (!doc) {
        throw new Error('Course document not found.');
    }
    const chunks = await db.documentChunks.find({ documentId: data.documentId });
    if (!chunks || chunks.length === 0) {
        throw new Error('No extracted text chunks found for this document.');
    }
    // Combine content (limit context length to fit within safety context bounds)
    const contextText = chunks
        .slice(0, 5)
        .map(c => c.content)
        .join('\n\n')
        .substring(0, 5000);
    let result = null;
    const isWatsonxEnabled = config.watsonxApiKey && config.watsonxProjectId;
    if (isWatsonxEnabled) {
        try {
            const { generateText } = await import('./watsonxService.js');
            const typeInstructions = data.questionType === 'mcq'
                ? 'Each question must have exactly 4 options and a correctAnswer (0-3 index).'
                : data.questionType === 'true-false'
                    ? 'Each question must have options ["True", "False"] and correctAnswer 0 or 1.'
                    : 'Each question should have an empty options array, correctAnswer -1, and include expectedAnswer and keyConcepts.';
            const prompt = `You are an expert teacher creating a quiz based ONLY on the provided document text.

Document Name: ${doc.originalName}
Document Excerpt:
---
${contextText}
---

Create a quiz based on the document contents.
Difficulty: ${data.difficulty}
Number of questions: ${data.count}
Question type: ${data.questionType}

${typeInstructions}

Return valid JSON matching this schema:
{
  "title": "Quiz title",
  "questions": [
    {
      "type": "${data.questionType}",
      "question": "question text",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": 0,
      "expectedAnswer": "",
      "keyConcepts": [],
      "explanation": "why this answer is correct",
      "difficulty": "${data.difficulty}"
    }
  ]
}`;
            result = await validateWithRetry(async (feedback) => {
                const fullPrompt = feedback ? `${prompt}\n\nPrevious attempt failed: ${feedback}` : prompt;
                return await generateText(fullPrompt, 2500);
            }, aiQuizOutputSchema, 1);
        }
        catch (e) {
            console.warn('AI material quiz generation failed, falling back to local template generator.');
        }
    }
    if (!result) {
        const docName = doc.originalName.replace(/\.[^/.]+$/, "");
        const questionsList = [];
        for (let i = 0; i < data.count; i++) {
            if (data.questionType === 'mcq') {
                questionsList.push({
                    type: 'mcq',
                    question: `Sample question from "${docName}" (Question ${i + 1})?`,
                    options: ['Option A (Correct)', 'Option B', 'Option C', 'Option D'],
                    correctAnswer: 0,
                    expectedAnswer: '',
                    keyConcepts: [],
                    explanation: `This is a sample explanation based on the course document: ${doc.originalName}.`,
                    difficulty: data.difficulty,
                });
            }
            else if (data.questionType === 'true-false') {
                questionsList.push({
                    type: 'true-false',
                    question: `Is the concept described in segment ${i + 1} of "${docName}" true?`,
                    options: ['True', 'False'],
                    correctAnswer: 0,
                    expectedAnswer: '',
                    keyConcepts: [],
                    explanation: `This is a sample explanation based on the course document: ${doc.originalName}.`,
                    difficulty: data.difficulty,
                });
            }
            else {
                questionsList.push({
                    type: 'short-answer',
                    question: `Summarize the main points of "${docName}" from section ${i + 1}?`,
                    options: [],
                    correctAnswer: -1,
                    expectedAnswer: `The student should address core ideas in ${docName}.`,
                    keyConcepts: [docName],
                    explanation: `Expected summary notes for the document ${doc.originalName}.`,
                    difficulty: data.difficulty,
                });
            }
        }
        result = {
            title: `${docName} Quiz (Local Fallback)`,
            questions: questionsList,
        };
    }
    const quizId = uuidv4();
    const questions = result.questions.map((q, i) => ({
        id: uuidv4(),
        quizId,
        type: q.type || data.questionType,
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer >= 0 ? q.correctAnswer : null,
        expectedAnswer: q.expectedAnswer || null,
        keyConcepts: q.keyConcepts || [],
        explanation: q.explanation,
        difficulty: q.difficulty || data.difficulty,
        maxScore: data.questionType === 'short-answer' ? 10 : 1,
        order: i,
    }));
    const quiz = {
        id: quizId,
        sessionId: data.sessionId,
        teacherId,
        title: result.title || `${doc.originalName.replace(/\.[^/.]+$/, "")} Quiz`,
        topic: doc.originalName.replace(/\.[^/.]+$/, ""),
        description: `Generated from uploaded course material: ${doc.originalName}`,
        duration: 10,
        status: 'draft',
        source: 'course-material',
        difficulty: data.difficulty,
        questionCount: questions.length,
        questions,
        createdAt: new Date().toISOString(),
        publishedAt: null,
        completedAt: null,
    };
    await db.quizzes.insert(quiz);
    return quiz;
}
