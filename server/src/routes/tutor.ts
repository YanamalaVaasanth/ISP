import { Router, Response, Request } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { handleStudentQuery } from '../services/studyAssistant.js';

const router = Router();

router.post('/query',
  validate(z.object({
    question: z.string(),
    studentId: z.string(),
    sessionId: z.string()
  })),
  async (req: Request, res: Response) => {
    try {
      const { question, studentId, sessionId } = req.body;
      const response = await handleStudentQuery(question, studentId, sessionId);
      res.json(response);
    } catch (error) {
      res.status(500).json({ error: 'Failed to process query' });
    }
});

export default router;
