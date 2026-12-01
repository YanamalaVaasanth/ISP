import { Router, Response, Request } from 'express';
import { getStudentMastery, getStudentWeakTopics } from '../services/knowledgeTracing.js';
import { generateRecommendations, getStudentRecommendations } from '../services/recommendationService.js';
import { getAllConcepts } from '../services/knowledgeGraph.js';

const router = Router();

router.get('/mastery/:studentId', async (req: Request, res: Response) => {
  try {
    const studentId = req.params.studentId as string;
    if (!studentId || studentId.trim().length === 0) {
      res.status(400).json({ error: 'studentId parameter is required' });
      return;
    }
    const mastery = await getStudentMastery(studentId);
    res.json(mastery);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch student mastery' });
  }
});

router.get('/recommendations/:studentId/:sessionId', async (req: Request, res: Response) => {
  try {
    const studentId = req.params.studentId as string;
    const sessionId = req.params.sessionId as string;
    if (!studentId || !sessionId) {
      res.status(400).json({ error: 'studentId and sessionId parameters are required' });
      return;
    }
    const recs = await generateRecommendations(studentId, sessionId);
    res.json(recs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
});

router.get('/weak-topics/:studentId', async (req: Request, res: Response) => {
  try {
    const studentId = req.params.studentId as string;
    if (!studentId || studentId.trim().length === 0) {
      res.status(400).json({ error: 'studentId parameter is required' });
      return;
    }
    const topics = await getStudentWeakTopics(studentId);
    res.json(topics);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch weak topics' });
  }
});

router.get('/knowledge-graph', async (req: Request, res: Response) => {
  try {
    const concepts = getAllConcepts();
    res.json(concepts);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch knowledge graph' });
  }
});

export default router;
