import { Server, Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database.js';
import {
  AnonymousQuestion,
  FeedbackEntry,
  LiveSessionState,
  UnderstandingSnapshot,
  ClassSession,
} from '../types/index.js';
import { generateRecommendations, clusterQuestions } from '../services/aiService.js';
import { InterventionPredictor } from '../ml/interventionModel.js';
import { extractFeatures } from '../ml/featureEngineering.js';
import { generateWarnings } from '../ml/earlyWarningSystem.js';
import { generateRiskExplanation } from '../ml/explainability.js';
import { analyzeTrend } from '../ml/timeSeriesAnalysis.js';

const activeSessions = new Map<string, LiveSessionState>();
const studentSockets = new Map<string, string>(); // socketId -> sessionId
const feedbackMap = new Map<string, Map<string, FeedbackEntry>>(); // sessionId -> Map<socketId, FeedbackEntry>
const screenShareStates = new Map<string, { active: boolean; teacherSocketId: string | null; startedAt: string | null }>();
const activeQuizzes = new Map<string, string>(); // sessionId -> quizId



// ML model instance (lazy loaded)
let interventionPredictor: InterventionPredictor | null = null;

function getPredictor(): InterventionPredictor {
  if (!interventionPredictor) {
    interventionPredictor = new InterventionPredictor();
  }
  return interventionPredictor;
}

function calculateScore(counts: { understand: number; needExample: number; dontUnderstand: number }): number {
  const total = counts.understand + counts.needExample + counts.dontUnderstand;
  if (total === 0) return 100;
  return Math.round((counts.understand * 100 + counts.needExample * 50 + counts.dontUnderstand * 0) / total);
}

function getScoreLabel(score: number): string {
  if (score >= 80) return 'Excellent';
  if (score >= 60) return 'Good';
  if (score >= 40) return 'Average';
  if (score >= 20) return 'Poor';
  return 'Critical';
}

export function initializeWebSocket(io: Server): void {
  io.on('connection', (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);

    socket.on('teacher:join', async (sessionId: string) => {
      socket.join(`teacher:${sessionId}`);
      if (!activeSessions.has(sessionId)) {
        activeSessions.set(sessionId, {
          sessionId,
          connectedStudents: 0,
          feedbackCounts: { understand: 0, needExample: 0, dontUnderstand: 0 },
          understandingScore: 100,
          scoreLabel: 'Excellent',
          questions: [],
          recommendations: [],
          timeline: [],
        });
        feedbackMap.set(sessionId, new Map());
      }
      socket.emit('session:state', activeSessions.get(sessionId));
    });

    socket.on('student:join', async (data: { sessionId: string }) => {
      const { sessionId } = data;
      socket.join(`student:${sessionId}`);
      studentSockets.set(socket.id, sessionId);

      // Check if the session has already ended in the DB
      const session = await db.sessions.findOne({ id: sessionId }) as ClassSession | null;
      if (session && session.status === 'ended') {
        socket.emit('lecture:ended', { sessionId });
        return;
      }

      if (!activeSessions.has(sessionId)) {
        activeSessions.set(sessionId, {
          sessionId,
          connectedStudents: 0,
          feedbackCounts: { understand: 0, needExample: 0, dontUnderstand: 0 },
          understandingScore: 100,
          scoreLabel: 'Excellent',
          questions: [],
          recommendations: [],
          timeline: [],
        });
        feedbackMap.set(sessionId, new Map());
      }

      const state = activeSessions.get(sessionId)!;
      state.connectedStudents++;
      io.to(`teacher:${sessionId}`).emit('session:state', state);

      // Notify late joining/refreshing student if screen share is currently active
      const screenState = screenShareStates.get(sessionId);
      if (screenState && screenState.active) {
        socket.emit('screen:started', { teacherSocketId: screenState.teacherSocketId });
      }

      // Notify late joining/refreshing student if a quiz is currently active
      const activeQuizId = activeQuizzes.get(sessionId);
      if (activeQuizId) {
        socket.emit('quiz:started', {
          quizId: activeQuizId,
          timestamp: new Date().toISOString()
        });
      }
    });

    socket.on('student:feedback', async (data: { sessionId: string; response: 'understand' | 'need-example' | 'dont-understand' }) => {
      const { sessionId, response } = data;
      const sessionFeedback = feedbackMap.get(sessionId);
      if (!sessionFeedback) return;

      const previousFeedback = sessionFeedback.get(socket.id);
      const state = activeSessions.get(sessionId);
      if (!state) return;

      if (previousFeedback) {
        const prev = previousFeedback.response;
        if (prev === 'understand') state.feedbackCounts.understand--;
        else if (prev === 'need-example') state.feedbackCounts.needExample--;
        else if (prev === 'dont-understand') state.feedbackCounts.dontUnderstand--;
      }

      if (response === 'understand') state.feedbackCounts.understand++;
      else if (response === 'need-example') state.feedbackCounts.needExample++;
      else if (response === 'dont-understand') state.feedbackCounts.dontUnderstand++;

      const entry: FeedbackEntry = {
        id: uuidv4(),
        sessionId,
        socketId: socket.id,
        response,
        timestamp: new Date().toISOString(),
      };
      sessionFeedback.set(socket.id, entry);

      state.understandingScore = calculateScore(state.feedbackCounts);
      state.scoreLabel = getScoreLabel(state.understandingScore);

      const snapshot: UnderstandingSnapshot = {
        timestamp: new Date().toISOString(),
        understand: state.feedbackCounts.understand,
        needExample: state.feedbackCounts.needExample,
        dontUnderstand: state.feedbackCounts.dontUnderstand,
        score: state.understandingScore,
      };
      state.timeline.push(snapshot);

      // Generate recommendations when understanding is low
      if (state.understandingScore < 50) {
        const session = await db.sessions.findOne({ id: sessionId }) as ClassSession | null;
        const topic = session?.topic || 'current topic';
        const recs = generateRecommendations(
          state.understandingScore,
          state.timeline.map(t => t.score),
          state.questions.length,
          topic
        );
        state.recommendations = recs.map(msg => ({
          id: uuidv4(),
          sessionId,
          type: 'suggestion' as const,
          message: msg,
          priority: state.understandingScore < 30 ? 'high' as const : 'medium' as const,
          timestamp: new Date().toISOString(),
          dismissed: false,
        }));
      }

      io.to(`teacher:${sessionId}`).emit('session:state', state);
      socket.emit('feedback:confirmed', { response });

      // === AI/ML INTEGRATION ===
      // Run ML prediction and early warning every 5 feedback events
      if (state.timeline.length % 5 === 0 && state.timeline.length > 0) {
        try {
          const session = await db.sessions.findOne({ id: sessionId }) as ClassSession | null;
          const scores = state.timeline.map(t => t.score);
          const totalFeedback = state.feedbackCounts.understand + state.feedbackCounts.needExample + state.feedbackCounts.dontUnderstand;
          const elapsedMinutes = session?.startedAt
            ? (Date.now() - new Date(session.startedAt).getTime()) / 60000
            : 0;

          // ML Risk Prediction
          const features = extractFeatures(
            {
              understandingScore: state.understandingScore,
              feedbackCounts: state.feedbackCounts,
              connectedStudents: state.connectedStudents,
              questions: state.questions,
              timeline: state.timeline,
            },
            {
              topic: session?.topic || '',
              subject: session?.subject || '',
              duration: session?.duration || 60,
              startedAt: session?.startedAt || null,
            },
            { previousScores: [], topicHistory: [], interventionHistory: [] }
          );
          const predictor = getPredictor();
          const prediction = predictor.predict(features);
          const explanation = generateRiskExplanation({
            risk: prediction.risk,
            features: prediction.features,
            featureImportance: prediction.featureImportance,
          });

          io.to(`teacher:${sessionId}`).emit('ai:risk-update', {
            risk: prediction.risk,
            needsIntervention: prediction.needsIntervention,
            confidence: prediction.confidence,
            modelUsed: prediction.modelUsed,
            explanation: explanation.summary,
            topFactors: explanation.topFactors.slice(0, 3),
          });

          // Early Warning
          const questionRate = elapsedMinutes > 0 ? state.questions.length / elapsedMinutes : 0;
          const participationRate = state.connectedStudents > 0 ? (totalFeedback / state.connectedStudents) * 100 : 0;
          const warning = generateWarnings(scores, questionRate, participationRate);

          if (warning.riskLevel === 'HIGH' || warning.riskLevel === 'CRITICAL') {
            io.to(`teacher:${sessionId}`).emit('ai:recommendation', {
              type: 'early-warning',
              riskLevel: warning.riskLevel,
              currentScore: warning.currentScore,
              predictedScore: warning.predictedScore,
              triggers: warning.triggers,
              timestamp: warning.timestamp,
            });
          }

          // Trend analysis
          if (scores.length >= 3) {
            const trend = analyzeTrend(state.timeline.map(t => ({ timestamp: t.timestamp, score: t.score })));
            if (trend.trend === 'rapidly_declining') {
              io.to(`teacher:${sessionId}`).emit('ai:recommendation', {
                type: 'trend-alert',
                trend: trend.trend,
                changePoints: trend.changePoints,
                predictedScore: trend.predictedScore10Min,
                timestamp: new Date().toISOString(),
              });
            }
          }
        } catch (error) {
          console.error('ML prediction error (non-blocking):', error);
        }
      }
    });

    socket.on('student:question', async (data: { sessionId: string; question: string }) => {
      const { sessionId, question } = data;
      const state = activeSessions.get(sessionId);
      if (!state) return;

      const newQuestion: AnonymousQuestion = {
        id: uuidv4(),
        sessionId,
        question: question.trim(),
        category: 'General',
        timestamp: new Date().toISOString(),
      };

      const clustered = clusterQuestions([newQuestion]);
      for (const [category] of clustered) {
        newQuestion.category = category;
        break;
      }

      state.questions.push(newQuestion);
      await db.questions.insert(newQuestion);

      io.to(`teacher:${sessionId}`).emit('session:state', state);
      socket.emit('question:confirmed', { id: newQuestion.id });
    });

    // === NEW EVENTS ===

    socket.on('intervention:start', async (data: { sessionId: string; type: string; topic: string }) => {
      const { sessionId } = data;
      io.to(`teacher:${sessionId}`).emit('intervention:started', {
        ...data,
        timestamp: new Date().toISOString(),
      });
      io.to(`student:${sessionId}`).emit('intervention:started', {
        type: data.type,
        topic: data.topic,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('intervention:complete', async (data: { sessionId: string; interventionId: string }) => {
      const { sessionId } = data;
      io.to(`teacher:${sessionId}`).emit('intervention:completed', {
        ...data,
        timestamp: new Date().toISOString(),
      });
      io.to(`student:${sessionId}`).emit('intervention:completed', {
        interventionId: data.interventionId,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('quiz:start', async (data: { sessionId: string; quizId: string }) => {
      const { sessionId } = data;
      activeQuizzes.set(sessionId, data.quizId);
      io.to(`student:${sessionId}`).emit('quiz:started', {
        quizId: data.quizId,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('quiz:complete', async (data: { sessionId: string; quizId: string; avgScore: number }) => {
      const { sessionId } = data;
      activeQuizzes.delete(sessionId);
      io.to(`teacher:${sessionId}`).emit('quiz:completed', {
        quizId: data.quizId,
        avgScore: data.avgScore,
        timestamp: new Date().toISOString(),
      });
      io.to(`student:${sessionId}`).emit('quiz:completed');
    });

    // WebRTC Screen Share Signaling
    socket.on('screen:start', async (data: { sessionId: string }) => {
      const { sessionId } = data;
      const isTeacher = socket.rooms.has(`teacher:${sessionId}`);
      if (!isTeacher) {
        socket.emit('screen:error', { message: 'Unauthorized: Only teachers can share screen.' });
        return;
      }
      screenShareStates.set(sessionId, {
        active: true,
        teacherSocketId: socket.id,
        startedAt: new Date().toISOString()
      });
      io.to(`student:${sessionId}`).emit('screen:started', { teacherSocketId: socket.id });
    });

    socket.on('screen:offer', (data: { sessionId: string; targetId: string; offer: any }) => {
      const { sessionId, targetId, offer } = data;
      const state = screenShareStates.get(sessionId);
      if (state && state.active && state.teacherSocketId === socket.id) {
        io.to(targetId).emit('screen:offer', { offer, senderId: socket.id });
      }
    });

    socket.on('screen:answer', (data: { sessionId: string; targetId: string; answer: any }) => {
      const { sessionId, targetId, answer } = data;
      io.to(targetId).emit('screen:answer', { answer, senderId: socket.id });
    });

    socket.on('screen:ice-candidate', (data: { sessionId: string; targetId: string; candidate: any }) => {
      const { targetId, candidate } = data;
      // Relay ICE candidate to the target peer (teacher→student or student→teacher)
      io.to(targetId).emit('screen:ice-candidate', { candidate, senderId: socket.id });
    });

    socket.on('screen:stop', (data: { sessionId: string }) => {
      const { sessionId } = data;
      const state = screenShareStates.get(sessionId);
      if (state && state.teacherSocketId === socket.id) {
        state.active = false;
        state.teacherSocketId = null;
        io.to(`student:${sessionId}`).emit('screen:stopped');
      }
    });

    socket.on('screen:request-offer', (data: { sessionId: string }) => {
      const { sessionId } = data;
      const state = screenShareStates.get(sessionId);
      if (state && state.active && state.teacherSocketId) {
        io.to(state.teacherSocketId).emit('screen:request-offer', { senderId: socket.id });
      }
    });

    socket.on('teacher:end-lecture', async (sessionId: string) => {
      const state = activeSessions.get(sessionId);
      if (state) {
        const allFeedback = feedbackMap.get(sessionId);
        if (allFeedback) {
          for (const [, entry] of allFeedback) {
            await db.feedback.insert(entry);
          }
        }
      }
      const screenState = screenShareStates.get(sessionId);
      if (screenState) {
        io.to(`student:${sessionId}`).emit('screen:stopped');
        screenShareStates.delete(sessionId);
      }
      activeQuizzes.delete(sessionId);

      // Mark session as ended in the DB
      await db.sessions.update({ id: sessionId }, { $set: { status: 'ended', endedAt: new Date().toISOString() } });

      io.to(`student:${sessionId}`).emit('lecture:ended', { sessionId });
      io.to(`teacher:${sessionId}`).emit('lecture:ended', { sessionId });
      activeSessions.delete(sessionId);
      feedbackMap.delete(sessionId);
    });

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
      const sessionId = studentSockets.get(socket.id);
      if (sessionId) {
        const state = activeSessions.get(sessionId);
        if (state) {
          state.connectedStudents = Math.max(0, state.connectedStudents - 1);
          io.to(`teacher:${sessionId}`).emit('session:state', state);
        }
        // Clean up feedback for this socket so counts stay accurate
        const sessionFeedback = feedbackMap.get(sessionId);
        if (sessionFeedback && state) {
          const previousFeedback = sessionFeedback.get(socket.id);
          if (previousFeedback) {
            const prev = previousFeedback.response;
            if (prev === 'understand') state.feedbackCounts.understand = Math.max(0, state.feedbackCounts.understand - 1);
            else if (prev === 'need-example') state.feedbackCounts.needExample = Math.max(0, state.feedbackCounts.needExample - 1);
            else if (prev === 'dont-understand') state.feedbackCounts.dontUnderstand = Math.max(0, state.feedbackCounts.dontUnderstand - 1);
            sessionFeedback.delete(socket.id);
          }
        }
        studentSockets.delete(socket.id);
      }
      // Check if this was a teacher sharing screen
      for (const [sId, sState] of screenShareStates.entries()) {
        if (sState.teacherSocketId === socket.id) {
          sState.active = false;
          sState.teacherSocketId = null;
          io.to(`student:${sId}`).emit('screen:stopped');
          screenShareStates.delete(sId);
        }
      }
    });

  });

  // Start automated lecture timeout checking (every 30 seconds)
  setInterval(() => {
    checkLectureTimeouts(io);
  }, 30000);
}

export function getSessionState(sessionId: string): LiveSessionState | undefined {
  return activeSessions.get(sessionId);
}

async function checkLectureTimeouts(io: Server) {
  const now = new Date();
  
  for (const sessionId of activeSessions.keys()) {
    try {
      const session = await db.sessions.findOne({ id: sessionId }) as ClassSession | null;
      if (!session || session.status !== 'active' || !session.startedAt) continue;
      
      const startedTime = new Date(session.startedAt);
      const elapsedMinutes = (now.getTime() - startedTime.getTime()) / 60000;
      const totalAllowedMinutes = session.duration + 5; // duration + 5 minutes grace period
      
      if (elapsedMinutes >= totalAllowedMinutes) {
        console.log(`[Auto-End] Session ${sessionId} elapsed ${elapsedMinutes.toFixed(1)} mins (max ${totalAllowedMinutes} mins). Ending session.`);
        
        // Persist feedbacks
        const state = activeSessions.get(sessionId);
        if (state) {
          const allFeedback = feedbackMap.get(sessionId);
          if (allFeedback) {
            for (const [, entry] of allFeedback) {
              await db.feedback.insert(entry);
            }
          }
        }
        
        // Clean screen share
        const screenState = screenShareStates.get(sessionId);
        if (screenState) {
          io.to(`student:${sessionId}`).emit('screen:stopped');
          screenShareStates.delete(sessionId);
        }
        
        // Clean quizzes
        activeQuizzes.delete(sessionId);
        
        // Update NeDB session status
        const endedAtTime = now.toISOString();
        await db.sessions.update({ id: sessionId }, { $set: { status: 'ended', endedAt: endedAtTime } });
        
        // Notify clients
        io.to(`student:${sessionId}`).emit('lecture:ended', { sessionId });
        io.to(`teacher:${sessionId}`).emit('lecture:ended', { sessionId });
        
        // Remove from active caches
        activeSessions.delete(sessionId);
        feedbackMap.delete(sessionId);
      }
    } catch (err) {
      console.error(`[Auto-End] Error processing session ${sessionId}:`, err);
    }
  }
}
