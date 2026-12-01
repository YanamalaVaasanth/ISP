import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database.js';
import { authMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
const router = Router();
function generateClassCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}
const createClassSchema = z.object({
    subject: z.string().min(1).max(200),
    topic: z.string().min(1).max(200),
    semester: z.number().int().min(1).max(10),
    section: z.string().min(1).max(10),
    duration: z.number().int().min(5).max(300),
    description: z.string().max(1000).optional().default(''),
    attendanceWindow: z.number().int().min(1).max(60).default(10),
});
router.post('/', authMiddleware, validate(createClassSchema), async (req, res) => {
    try {
        let classCode;
        let existing;
        do {
            classCode = generateClassCode();
            existing = await db.sessions.findOne({ classCode });
        } while (existing);
        const session = {
            id: uuidv4(),
            teacherId: req.teacherId,
            classCode,
            subject: req.body.subject,
            topic: req.body.topic,
            semester: req.body.semester,
            section: req.body.section,
            duration: req.body.duration,
            description: req.body.description || '',
            attendanceWindow: req.body.attendanceWindow,
            status: 'waiting',
            startedAt: null,
            endedAt: null,
            createdAt: new Date().toISOString(),
        };
        await db.sessions.insert(session);
        res.status(201).json(session);
    }
    catch (error) {
        console.error('Create class error:', error);
        res.status(500).json({ error: 'Failed to create class' });
    }
});
router.get('/', authMiddleware, async (req, res) => {
    try {
        const sessions = await db.sessions.find({ teacherId: req.teacherId }).sort({ createdAt: -1 });
        res.json(sessions);
    }
    catch (error) {
        console.error('List classes error:', error);
        res.status(500).json({ error: 'Failed to list classes' });
    }
});
router.get('/:id', authMiddleware, async (req, res) => {
    try {
        const session = await db.sessions.findOne({ id: req.params.id, teacherId: req.teacherId });
        if (!session) {
            res.status(404).json({ error: 'Class not found' });
            return;
        }
        const attendanceRecords = await db.attendance.find({ sessionId: req.params.id });
        const questionCount = await db.questions.count({ sessionId: req.params.id });
        res.json({ ...session, attendance: attendanceRecords, questionCount });
    }
    catch (error) {
        console.error('Get class error:', error);
        res.status(500).json({ error: 'Failed to get class details' });
    }
});
router.put('/:id/start', authMiddleware, async (req, res) => {
    try {
        const session = await db.sessions.findOne({ id: req.params.id, teacherId: req.teacherId });
        if (!session) {
            res.status(404).json({ error: 'Class not found' });
            return;
        }
        if (session.status !== 'waiting') {
            res.status(400).json({ error: 'Class already started or ended' });
            return;
        }
        const now = new Date().toISOString();
        await db.sessions.update({ id: req.params.id }, { $set: { status: 'active', startedAt: now } });
        res.json({ ...session, status: 'active', startedAt: now });
    }
    catch (error) {
        console.error('Start class error:', error);
        res.status(500).json({ error: 'Failed to start class' });
    }
});
router.put('/:id/end', authMiddleware, async (req, res) => {
    try {
        const session = await db.sessions.findOne({ id: req.params.id, teacherId: req.teacherId });
        if (!session) {
            res.status(404).json({ error: 'Class not found' });
            return;
        }
        if (session.status !== 'active') {
            res.status(400).json({ error: 'Class is not active' });
            return;
        }
        const now = new Date().toISOString();
        await db.sessions.update({ id: req.params.id }, { $set: { status: 'ended', endedAt: now } });
        res.json({ ...session, status: 'ended', endedAt: now });
    }
    catch (error) {
        console.error('End class error:', error);
        res.status(500).json({ error: 'Failed to end class' });
    }
});
router.get('/join/:code', async (req, res) => {
    try {
        const session = await db.sessions.findOne({ classCode: req.params.code.toUpperCase() });
        if (!session) {
            res.status(404).json({ error: 'Invalid class code' });
            return;
        }
        if (session.status === 'ended') {
            res.status(400).json({ error: 'This class has already ended' });
            return;
        }
        res.json({
            id: session.id,
            subject: session.subject,
            topic: session.topic,
            semester: session.semester,
            section: session.section,
            status: session.status,
            classCode: session.classCode,
        });
    }
    catch (error) {
        console.error('Join class error:', error);
        res.status(500).json({ error: 'Failed to find class' });
    }
});
export default router;
