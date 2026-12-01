import { createContext, useContext, useEffect, useRef, useState, ReactNode, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { LiveSessionState, MLPrediction, EarlyWarning, MicroQuiz } from '../types';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3001';

interface SocketContextType {
  socket: Socket | null;
  connected: boolean;
  sessionState: LiveSessionState | null;
  joinAsTeacher: (sessionId: string) => void;
  joinAsStudent: (sessionId: string) => void;
  sendFeedback: (sessionId: string, response: 'understand' | 'need-example' | 'dont-understand') => void;
  sendQuestion: (sessionId: string, question: string) => void;
  endLecture: (sessionId: string) => void;
  startIntervention: (sessionId: string, type: string, topic: string) => void;
  completeIntervention: (sessionId: string, interventionId: string) => void;
  startQuiz: (sessionId: string, quizId: string) => void;
  completeQuiz: (sessionId: string, quizId: string, avgScore: number) => void;
  lectureEnded: boolean;
  currentFeedback: string | null;
  // New AI state
  riskUpdate: MLPrediction | null;
  earlyWarning: EarlyWarning | null;
  interventionActive: boolean;
  activeQuiz: { quizId: string } | null;
  screenShareActive: boolean;
  isScreenSharing: boolean;
  setIsScreenSharing: (sharing: boolean) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export function SocketProvider({ children }: { children: ReactNode }) {
  const socketRef = useRef<Socket | null>(null);
  const [socketReady, setSocketReady] = useState(false);
  const [connected, setConnected] = useState(false);
  const [sessionState, setSessionState] = useState<LiveSessionState | null>(null);
  const [lectureEnded, setLectureEnded] = useState(false);
  const [currentFeedback, setCurrentFeedback] = useState<string | null>(null);

  // New AI state
  const [riskUpdate, setRiskUpdate] = useState<MLPrediction | null>(null);
  const [earlyWarning, setEarlyWarning] = useState<EarlyWarning | null>(null);
  const [interventionActive, setInterventionActive] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<{ quizId: string } | null>(null);
  const [screenShareActive, setScreenShareActive] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  useEffect(() => {
    const socket = io(WS_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      timeout: 20000,
    });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('session:state', (state: LiveSessionState) => setSessionState(state));
    socket.on('feedback:confirmed', (data: { response: string }) => setCurrentFeedback(data.response));
    socket.on('lecture:ended', () => {
      setLectureEnded(true);
      setScreenShareActive(false);
      setIsScreenSharing(false);
    });

    // New AI events
    socket.on('ai:risk-update', (data: MLPrediction) => setRiskUpdate(data));
    socket.on('ai:recommendation', (data: any) => {
      if (data.type === 'early-warning') {
        setEarlyWarning(data as EarlyWarning);
      }
    });
    socket.on('intervention:started', () => setInterventionActive(true));
    socket.on('intervention:completed', () => setInterventionActive(false));
    socket.on('quiz:started', (data: { quizId: string }) => setActiveQuiz(data));
    socket.on('quiz:completed', () => setActiveQuiz(null));

    // Screen sharing signaling events
    socket.on('screen:started', () => setScreenShareActive(true));
    socket.on('screen:stopped', () => {
      setScreenShareActive(false);
      setIsScreenSharing(false);
    });

    socketRef.current = socket;
    setSocketReady(true);

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setSocketReady(false);
    };
  }, []);

  const joinAsTeacher = useCallback((sessionId: string) => {
    setLectureEnded(false);
    setRiskUpdate(null);
    setEarlyWarning(null);
    setInterventionActive(false);
    setActiveQuiz(null);
    setScreenShareActive(false);
    setIsScreenSharing(false);
    socketRef.current?.emit('teacher:join', sessionId);
  }, []);

  const joinAsStudent = useCallback((sessionId: string) => {
    setLectureEnded(false);
    setActiveQuiz(null);
    setScreenShareActive(false);
    setIsScreenSharing(false);
    socketRef.current?.emit('student:join', { sessionId });
  }, []);

  const sendFeedback = useCallback((sessionId: string, response: 'understand' | 'need-example' | 'dont-understand') => {
    socketRef.current?.emit('student:feedback', { sessionId, response });
  }, []);

  const sendQuestion = useCallback((sessionId: string, question: string) => {
    socketRef.current?.emit('student:question', { sessionId, question });
  }, []);

  const endLecture = useCallback((sessionId: string) => {
    socketRef.current?.emit('teacher:end-lecture', sessionId);
  }, []);

  const startIntervention = useCallback((sessionId: string, type: string, topic: string) => {
    socketRef.current?.emit('intervention:start', { sessionId, type, topic });
  }, []);

  const completeIntervention = useCallback((sessionId: string, interventionId: string) => {
    socketRef.current?.emit('intervention:complete', { sessionId, interventionId });
  }, []);

  const startQuiz = useCallback((sessionId: string, quizId: string) => {
    socketRef.current?.emit('quiz:start', { sessionId, quizId });
  }, []);

  const completeQuiz = useCallback((sessionId: string, quizId: string, avgScore: number) => {
    socketRef.current?.emit('quiz:complete', { sessionId, quizId, avgScore });
  }, []);

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current, connected, sessionState,
      joinAsTeacher, joinAsStudent, sendFeedback, sendQuestion, endLecture,
      startIntervention, completeIntervention, startQuiz, completeQuiz,
      lectureEnded, currentFeedback,
      riskUpdate, earlyWarning, interventionActive, activeQuiz,
      screenShareActive, isScreenSharing, setIsScreenSharing
    }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within SocketProvider');
  return context;
}
