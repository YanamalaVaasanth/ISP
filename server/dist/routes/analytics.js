import { Router } from 'express';
import { db } from '../config/database.js';
import { authMiddleware } from '../middleware/auth.js';
const router = Router();
router.get('/overview', authMiddleware, async (req, res) => {
    try {
        const sessions = await db.sessions.find({ teacherId: req.teacherId });
        const totalClasses = sessions.length;
        const activeSessions = sessions.filter(s => s.status === 'active').length;
        let totalAttendance = 0;
        let totalStudents = 0;
        let totalPresent = 0;
        let totalLate = 0;
        for (const session of sessions) {
            const records = await db.attendance.find({ sessionId: session.id });
            totalStudents += records.length;
            totalPresent += records.filter(r => r.status === 'present').length;
            totalLate += records.filter(r => r.status === 'late').length;
        }
        totalAttendance = totalStudents > 0 ? Math.round((totalPresent + totalLate) / totalStudents * 100) : 0;
        const sessionIds = sessions.map(s => s.id);
        const feedbackRecords = await db.feedback.find({ sessionId: { $in: sessionIds } });
        const sessionFeedback = {};
        for (const f of feedbackRecords) {
            if (!sessionFeedback[f.sessionId])
                sessionFeedback[f.sessionId] = { total: 0, score: 0 };
            sessionFeedback[f.sessionId].total++;
            if (f.response === 'understand')
                sessionFeedback[f.sessionId].score += 100;
            else if (f.response === 'need-example')
                sessionFeedback[f.sessionId].score += 50;
        }
        let avgUnderstanding = 0;
        const feedbackSessions = Object.values(sessionFeedback);
        if (feedbackSessions.length > 0) {
            avgUnderstanding = Math.round(feedbackSessions.reduce((sum, s) => sum + (s.total > 0 ? s.score / s.total : 0), 0) / feedbackSessions.length);
        }
        const totalQuestions = await db.questions.count({});
        res.json({
            totalClasses,
            activeSessions,
            totalStudents,
            averageAttendance: totalAttendance,
            averageUnderstanding: avgUnderstanding,
            totalQuestions,
            recentClasses: sessions.slice(0, 5).map(s => ({
                id: s.id,
                subject: s.subject,
                topic: s.topic,
                semester: s.semester,
                section: s.section,
                status: s.status,
                createdAt: s.createdAt,
                startedAt: s.startedAt,
                endedAt: s.endedAt,
            })),
        });
    }
    catch (error) {
        console.error('Analytics overview error:', error);
        res.status(500).json({ error: 'Failed to get analytics' });
    }
});
router.get('/attendance', authMiddleware, async (req, res) => {
    try {
        const sessions = await db.sessions.find({ teacherId: req.teacherId }).sort({ createdAt: -1 });
        const attendanceData = [];
        for (const session of sessions.slice(0, 20)) {
            const records = await db.attendance.find({ sessionId: session.id });
            const present = records.filter(r => r.status === 'present').length;
            const late = records.filter(r => r.status === 'late').length;
            attendanceData.push({
                sessionId: session.id,
                subject: session.subject,
                topic: session.topic,
                date: session.createdAt,
                total: records.length,
                present,
                late,
                percentage: records.length > 0 ? Math.round((present + late) / records.length * 100) : 0,
            });
        }
        res.json(attendanceData);
    }
    catch (error) {
        console.error('Attendance analytics error:', error);
        res.status(500).json({ error: 'Failed to get attendance analytics' });
    }
});
router.get('/understanding', authMiddleware, async (req, res) => {
    try {
        const sessions = await db.sessions.find({ teacherId: req.teacherId }).sort({ createdAt: -1 });
        const understandingData = [];
        for (const session of sessions.slice(0, 20)) {
            const feedback = await db.feedback.find({ sessionId: session.id });
            const understand = feedback.filter(f => f.response === 'understand').length;
            const needExample = feedback.filter(f => f.response === 'need-example').length;
            const dontUnderstand = feedback.filter(f => f.response === 'dont-understand').length;
            const total = feedback.length;
            const score = total > 0 ? Math.round((understand * 100 + needExample * 50) / total) : 0;
            understandingData.push({
                sessionId: session.id,
                subject: session.subject,
                topic: session.topic,
                date: session.createdAt,
                understand,
                needExample,
                dontUnderstand,
                score,
            });
        }
        res.json(understandingData);
    }
    catch (error) {
        console.error('Understanding analytics error:', error);
        res.status(500).json({ error: 'Failed to get understanding analytics' });
    }
});
router.get('/topics', authMiddleware, async (req, res) => {
    try {
        const sessions = await db.sessions.find({ teacherId: req.teacherId });
        const topicMap = new Map();
        for (const session of sessions) {
            const key = `${session.subject} - ${session.topic}`;
            if (!topicMap.has(key))
                topicMap.set(key, { scores: [], questions: 0, sessions: 0 });
            const data = topicMap.get(key);
            data.sessions++;
            const feedback = await db.feedback.find({ sessionId: session.id });
            const total = feedback.length;
            if (total > 0) {
                const understand = feedback.filter(f => f.response === 'understand').length;
                const needExample = feedback.filter(f => f.response === 'need-example').length;
                const score = Math.round((understand * 100 + needExample * 50) / total);
                data.scores.push(score);
            }
            const questions = await db.questions.count({ sessionId: session.id });
            data.questions += questions;
        }
        const topics = Array.from(topicMap.entries()).map(([topic, data]) => ({
            topic,
            avgScore: data.scores.length > 0 ? Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length) : 0,
            totalQuestions: data.questions,
            sessions: data.sessions,
        })).sort((a, b) => a.avgScore - b.avgScore);
        res.json(topics);
    }
    catch (error) {
        console.error('Topics analytics error:', error);
        res.status(500).json({ error: 'Failed to get topic analytics' });
    }
});
export default router;
