import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { createServer } from 'http';
import { Server } from 'socket.io';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config/env.js';
import { initializeDatabase } from './config/database.js';
import { initializeWebSocket } from './websocket/lectureSocket.js';
// Existing routes
import authRoutes from './routes/auth.js';
import classRoutes from './routes/classes.js';
import attendanceRoutes from './routes/attendance.js';
import analyticsRoutes from './routes/analytics.js';
import aiRoutes from './routes/ai.js';
// New routes
import interventionRoutes from './routes/interventions.js';
import quizRoutes from './routes/quiz.js';
import mlRoutes from './routes/ml.js';
import studentRoutes from './routes/student.js';
import documentRoutes from './routes/documents.js';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: config.corsOrigin,
        methods: ['GET', 'POST'],
    },
});
// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '..', config.uploadDir);
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
    origin: (origin, callback) => {
        // In development, allow localhost. In production, only allow config.corsOrigin
        const isDev = config.nodeEnv === 'development';
        if (!origin) {
            // Allow non-browser requests (e.g. mobile apps)
            return callback(null, true);
        }
        if (origin === config.corsOrigin) {
            return callback(null, true);
        }
        if (isDev && (origin === 'http://localhost:5173' || origin === 'http://127.0.0.1:5173')) {
            return callback(null, true);
        }
        callback(new Error('Not allowed by CORS'));
    },
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
});
app.use(limiter);
// Existing API routes
app.use('/api/auth', authRoutes);
app.use('/api/classes', classRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/ai', aiRoutes);
// New API routes
app.use('/api/interventions', interventionRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/ml', mlRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/documents', documentRoutes);
app.get('/api/health', (_req, res) => {
    const aiProvider = config.watsonxApiKey && config.watsonxProjectId ? 'IBM watsonx' : 'Local Fallback';
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        aiProvider,
        modelId: config.watsonxModelId,
        demoMode: config.demoMode,
        version: '2.0.0',
    });
});
// Global error handler — catches multer errors and unhandled errors
app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            res.status(413).json({ error: 'File too large. Maximum size is 10MB.' });
            return;
        }
        res.status(400).json({ error: `Upload error: ${err.message}` });
        return;
    }
    if (err.message === 'Invalid file type') {
        res.status(400).json({ error: 'Invalid file type. Only PDF, DOCX, and TXT files are allowed.' });
        return;
    }
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
});
initializeWebSocket(io);
async function start() {
    await initializeDatabase();
    const aiMode = config.watsonxApiKey ? 'IBM watsonx + Local Fallback' : 'Local Algorithmic Engine';
    httpServer.listen(config.port, () => {
        console.log(`\n🚀 ClassPulse AI Server v2.0 running on http://localhost:${config.port}`);
        console.log(`📡 WebSocket server ready`);
        console.log(`🔑 AI Mode: ${aiMode}`);
        console.log(`🧠 ML Model ID: ${config.watsonxModelId}`);
        console.log(`💾 Database: NeDB (file-based)`);
        console.log(`📊 Demo Mode: ${config.demoMode ? 'ON' : 'OFF'}\n`);
    });
}
start().catch(console.error);
