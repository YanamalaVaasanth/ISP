import { Router, Response } from 'express';
import { z } from 'zod';
import { db } from '../config/database.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ClassSession, AttendanceRecord, AnonymousQuestion } from '../types/index.js';
import {
  generateFullReport,
  generateStudentReport,
  generateQuiz,
  generateRevisionNotes,
  summarizeQuestions,
  clusterQuestions,
} from '../services/aiService.js';
import { getSessionState } from '../websocket/lectureSocket.js';

const router = Router();

const reportSchema = z.object({
  sessionId: z.string().min(1),
});

router.post('/report', authMiddleware, validate(reportSchema), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.body;
    const session = await db.sessions.findOne({ id: sessionId, teacherId: req.teacherId }) as ClassSession | null;
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }

    const attendance = await db.attendance.find({ sessionId }) as AttendanceRecord[];
    const questions = await db.questions.find({ sessionId }) as AnonymousQuestion[];
    const liveState = getSessionState(sessionId);

    const feedbackCounts = liveState?.feedbackCounts || { understand: 0, needExample: 0, dontUnderstand: 0 };
    const total = feedbackCounts.understand + feedbackCounts.needExample + feedbackCounts.dontUnderstand;
    const avgScore = total > 0 ? Math.round((feedbackCounts.understand * 100 + feedbackCounts.needExample * 50) / total) : 50;

    const startTime = session.startedAt ? new Date(session.startedAt).getTime() : new Date(session.createdAt).getTime();
    const endTime = session.endedAt ? new Date(session.endedAt).getTime() : Date.now();
    const actualDuration = Math.round((endTime - startTime) / 60000);

    const report = await generateFullReport({
      topic: session.topic,
      subject: session.subject,
      duration: actualDuration || session.duration,
      totalStudents: attendance.length,
      presentCount: attendance.filter(a => a.status === 'present').length,
      lateCount: attendance.filter(a => a.status === 'late').length,
      absentCount: 0,
      avgScore,
      understandingTrend: liveState?.timeline.map(t => t.score) || [avgScore],
      questions,
      feedbackCounts,
    });

    report.sessionId = sessionId;
    report.teacherId = req.teacherId!;
    await db.reports.insert(report);

    res.json(report);
  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

router.get('/report/:sessionId', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const report = await db.reports.findOne({ sessionId: req.params.sessionId });
    if (!report) {
      res.status(404).json({ error: 'Report not found' });
      return;
    }
    res.json(report);
  } catch (error) {
    console.error('Get report error:', error);
    res.status(500).json({ error: 'Failed to get report' });
  }
});

router.get('/student-report/:sessionId', async (req, res: Response): Promise<void> => {
  try {
    const session = await db.sessions.findOne({ id: req.params.sessionId }) as ClassSession | null;
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    const questions = await db.questions.find({ sessionId: req.params.sessionId }) as AnonymousQuestion[];
    const report = await generateStudentReport(
      session.topic,
      session.subject,
      questions.map(q => q.question)
    );
    report.sessionId = req.params.sessionId;
    res.json(report);
  } catch (error) {
    console.error('Student report error:', error);
    res.status(500).json({ error: 'Failed to generate student report' });
  }
});

router.post('/recommendations', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.body;
    const liveState = getSessionState(sessionId);
    if (!liveState) {
      res.json({ recommendations: [] });
      return;
    }
    res.json({ recommendations: liveState.recommendations });
  } catch (error) {
    console.error('Recommendations error:', error);
    res.status(500).json({ error: 'Failed to get recommendations' });
  }
});

router.post('/analyze-questions', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.body;
    const questions = await db.questions.find({ sessionId }) as AnonymousQuestion[];
    const clusters = clusterQuestions(questions);
    const summary = summarizeQuestions(questions);

    const clusterData: Record<string, { count: number; questions: string[] }> = {};
    for (const [category, qs] of clusters) {
      clusterData[category] = {
        count: qs.length,
        questions: qs.map(q => q.question),
      };
    }

    res.json({ summary, clusters: clusterData, totalQuestions: questions.length });
  } catch (error) {
    console.error('Analyze questions error:', error);
    res.status(500).json({ error: 'Failed to analyze questions' });
  }
});

router.post('/copilot', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { sessionId } = req.body;
    const liveState = getSessionState(sessionId);
    const session = await db.sessions.findOne({ id: sessionId }) as ClassSession | null;
    
    if (!session || !liveState) {
      res.status(404).json({ error: 'Session not active or not found' });
      return;
    }

    const { generateCopilotAnalysis } = await import('../services/copilotService.js');
    const misconceptions = await db.misconceptions.find({ sessionId }) as any[];
    
    // Perform simple clustering for copilot if semantic clusterer is not directly invoked
    const questions = await db.questions.find({ sessionId }) as AnonymousQuestion[];
    const categoryClusters = clusterQuestions(questions);
    
    const questionClusters = Array.from(categoryClusters.entries()).map(([category, qs]) => ({
      id: category,
      sessionId,
      title: category,
      questions: qs.map(q => ({ id: q.id, question: q.question, similarity: 1 })),
      size: qs.length,
      createdAt: new Date().toISOString()
    }));

    const analysis = await generateCopilotAnalysis(
      liveState,
      session,
      misconceptions,
      questionClusters
    );

    res.json(analysis);
  } catch (error) {
    console.error('Copilot analysis error:', error);
    res.status(500).json({ error: 'Failed to get copilot analysis' });
  }
});

export default router;
