import { Router } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { startIntervention, completeIntervention, getSessionInterventions, getInterventionResults } from '../services/interventionService.js';
const router = Router();
const startSchema = z.object({
    sessionId: z.string(),
    type: z.string(),
    topic: z.string(),
    concept: z.string().optional(),
    preScore: z.number()
});
const completeSchema = z.object({
    postScore: z.number()
});
router.post('/', authMiddleware, validate(startSchema), async (req, res) => {
    try {
        const { sessionId, type, topic, concept, preScore } = req.body;
        const intervention = await startIntervention({ sessionId, teacherId: req.teacherId, type: type, topic, concept, preScore });
        res.json(intervention);
    }
    catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});
router.post('/:id/complete', authMiddleware, validate(completeSchema), async (req, res) => {
    try {
        const { postScore } = req.body;
        const id = req.params.id;
        const result = await completeIntervention(id, postScore);
        res.json(result);
    }
    catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});
router.get('/:sessionId', authMiddleware, async (req, res) => {
    try {
        const sessionId = req.params.sessionId;
        const interventions = await getSessionInterventions(sessionId);
        res.json(interventions);
    }
    catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});
router.get('/:sessionId/results', authMiddleware, async (req, res) => {
    try {
        const sessionId = req.params.sessionId;
        const results = await getInterventionResults(sessionId);
        res.json(results);
    }
    catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});
export default router;
