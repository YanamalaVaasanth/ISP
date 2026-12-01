import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database.js';
import { authMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
const router = Router();
const joinSchema = z.object({
    classCode: z.string().min(4).max(10),
    name: z.string().min(1).max(100),
    rollNumber: z.string().min(1).max(50),
    department: z.string().min(1).max(100),
    semester: z.number().int().min(1).max(10),
    section: z.string().min(1).max(10),
});
router.post('/join', validate(joinSchema), async (req, res) => {
    try {
        const { classCode, name, rollNumber, department, semester, section } = req.body;
        const session = await db.sessions.findOne({ classCode: classCode.toUpperCase() });
        if (!session) {
            res.status(404).json({ error: 'Invalid class code' });
            return;
        }
        if (session.status === 'ended') {
            res.status(400).json({ error: 'This class has already ended' });
            return;
        }
        const existing = await db.attendance.findOne({
            sessionId: session.id,
            rollNumber: rollNumber.toUpperCase(),
        });
        if (existing) {
            res.json({ attendance: existing, session: { id: session.id, subject: session.subject, topic: session.topic, status: session.status } });
            return;
        }
        const now = new Date();
        // Use startedAt for window calculation, fall back to createdAt if not yet started
        const windowStart = session.startedAt ? new Date(session.startedAt) : new Date(session.createdAt);
        const windowEnd = new Date(windowStart.getTime() + session.attendanceWindow * 60000);
        let status = 'present';
        if (session.status === 'active' && now > windowEnd) {
            status = 'late';
        }
        const record = {
            id: uuidv4(),
            sessionId: session.id,
            studentName: name,
            rollNumber: rollNumber.toUpperCase(),
            department,
            semester,
            section: section.toUpperCase(),
            joinTime: now.toISOString(),
            status,
        };
        await db.attendance.insert(record);
        res.status(201).json({
            attendance: record,
            session: { id: session.id, subject: session.subject, topic: session.topic, status: session.status },
        });
    }
    catch (error) {
        console.error('Join error:', error);
        res.status(500).json({ error: 'Failed to record attendance' });
    }
});
router.get('/:sessionId', authMiddleware, async (req, res) => {
    try {
        const session = await db.sessions.findOne({ id: req.params.sessionId, teacherId: req.teacherId });
        if (!session) {
            res.status(404).json({ error: 'Class not found' });
            return;
        }
        const records = await db.attendance.find({ sessionId: req.params.sessionId }).sort({ joinTime: 1 });
        const present = records.filter((r) => r.status === 'present').length;
        const late = records.filter((r) => r.status === 'late').length;
        res.json({
            records,
            summary: {
                total: records.length,
                present,
                late,
                absent: 0,
                percentage: records.length > 0 ? Math.round(((present + late) / records.length) * 100) : 0,
            },
        });
    }
    catch (error) {
        console.error('Get attendance error:', error);
        res.status(500).json({ error: 'Failed to get attendance' });
    }
});
router.get('/:sessionId/export', authMiddleware, async (req, res) => {
    try {
        const records = await db.attendance.find({ sessionId: req.params.sessionId }).sort({ joinTime: 1 });
        const format = req.query.format || 'json';
        if (format === 'csv') {
            // Sanitize CSV fields to prevent formula injection (=, +, -, @, \t, \r)
            const sanitizeCsv = (val) => {
                const str = String(val);
                if (/^[=+\-@\t\r]/.test(str))
                    return `'${str}`;
                return str.replace(/"/g, '""');
            };
            const csvHeader = 'Name,Roll Number,Department,Semester,Section,Join Time,Status\n';
            const csvRows = records.map((r) => `"${sanitizeCsv(r.studentName)}","${sanitizeCsv(r.rollNumber)}","${sanitizeCsv(r.department)}",${r.semester},"${sanitizeCsv(r.section)}","${r.joinTime}","${r.status}"`).join('\n');
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=attendance.csv');
            res.send(csvHeader + csvRows);
            return;
        }
        res.json(records);
    }
    catch (error) {
        console.error('Export error:', error);
        res.status(500).json({ error: 'Failed to export attendance' });
    }
});
export default router;
