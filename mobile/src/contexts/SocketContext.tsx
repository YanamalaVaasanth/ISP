import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { API_URL } from '../services/api';

// Derive WebSocket base URL from dynamic API_URL
const WS_URL = API_URL.replace('/api', '');

interface SocketContextType {
  socket: Socket | null;
  connected: boolean;
  sessionState: any;
  joinAsTeacher: (sessionId: string) => void;
  joinAsStudent: (sessionId: string) => void;
  sendFeedback: (sessionId: string, response: 'understand' | 'need-example' | 'dont-understand') => void;
  sendQuestion: (sessionId: string, question: string) => void;
  endLecture: (sessionId: string) => void;
  startIntervention: (sessionId: string, type: string, topic: string) => void;
  completeIntervention: (sessionId: string, interventionId: string) => void;
  startQuiz: (sessionId: string, quizId: string) => void;
  lectureEnded: boolean;
  currentFeedback: string | null;
  riskUpdate: any;
  earlyWarning: any;
  interventionActive: boolean;
  activeQuiz: { quizId: string } | null;
  screenShareActive: boolean;
  isScreenSharing: boolean;
  setIsScreenSharing: (sharing: boolean) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [sessionState, setSessionState] = useState<any>(null);
  const [lectureEnded, setLectureEnded] = useState(false);
  const [currentFeedback, setCurrentFeedback] = useState<string | null>(null);
  const [riskUpdate, setRiskUpdate] = useState<any>(null);
  const [earlyWarning, setEarlyWarning] = useState<any>(null);
  const [interventionActive, setInterventionActive] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<{ quizId: string } | null>(null);
  const [screenShareActive, setScreenShareActive] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  useEffect(() => {
    const socket = io(WS_URL, {
      transports: ['websocket'],
      autoConnect: true,
    });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('session:state', (state: any) => setSessionState(state));
    socket.on('feedback:confirmed', (data: { response: string }) => setCurrentFeedback(data.response));
    socket.on('lecture:ended', () => {
      setLectureEnded(true);
      setScreenShareActive(false);
      setIsScreenSharing(false);
    });

    socket.on('ai:risk-update', (data: any) => setRiskUpdate(data));
    socket.on('ai:recommendation', (data: any) => {
      if (data.type === 'early-warning') {
        setEarlyWarning(data);
      }
    });
    socket.on('intervention:started', () => setInterventionActive(true));
    socket.on('intervention:completed', () => setInterventionActive(false));
    socket.on('quiz:started', (data: { quizId: string }) => setActiveQuiz(data));
    socket.on('quiz:completed', () => setActiveQuiz(null));

    // Screen sharing signaling listeners
    socket.on('screen:started', () => setScreenShareActive(true));
    socket.on('screen:stopped', () => {
      setScreenShareActive(false);
      setIsScreenSharing(false);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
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

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current, connected, sessionState,
      joinAsTeacher, joinAsStudent, sendFeedback, sendQuestion, endLecture,
      startIntervention, completeIntervention, startQuiz,
      lectureEnded, currentFeedback,
      riskUpdate, earlyWarning, interventionActive, activeQuiz,
      screenShareActive, isScreenSharing, setIsScreenSharing
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within SocketProvider');
  return context;
};
