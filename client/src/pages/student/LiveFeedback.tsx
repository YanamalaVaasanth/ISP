import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocket } from '../../contexts/SocketContext';
import { CheckCircle, HelpCircle, XCircle, MessageCircle, Send, X, Play, ChevronRight, CheckCircle2, FileQuestion } from 'lucide-react';
import toast from 'react-hot-toast';
import { quizApi } from '../../services/api';
import MicroQuizComponent from '../../components/ai/MicroQuiz';

import ScreenViewer from '../../components/live/ScreenViewer';
import { QuizAttempt } from '../../components/quiz/QuizAttempt';
import { QuizResult } from '../../components/quiz/QuizResult';
import StudentHeader from '../../components/layout/StudentHeader';

export default function LiveFeedback() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { sendFeedback, sendQuestion, currentFeedback, lectureEnded, sessionState, activeQuiz, joinAsStudent } = useSocket();
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [questionText, setQuestionText] = useState('');
  
  const [quizDetails, setQuizDetails] = useState<any>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [quizResultData, setQuizResultData] = useState<any>(null);
  const [showQuizResult, setShowQuizResult] = useState(false);

  // Available quizzes list side-by-side states
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [attempts, setAttempts] = useState<Record<string, any>>({});
  const [loadingQuizzesList, setLoadingQuizzesList] = useState(false);
  const [selfSelectedQuiz, setSelfSelectedQuiz] = useState<any | null>(null);
  const [selfSelectedResult, setSelfSelectedResult] = useState<any | null>(null);

  const fetchAvailableQuizzes = async () => {
    if (!sessionId) return;
    try {
      setLoadingQuizzesList(true);
      const studentId = localStorage.getItem('studentId') || 'anonymous-student';
      const available = await quizApi.getAvailable(sessionId);
      setQuizzes(available);

      const attemptStatus: Record<string, any> = {};
      await Promise.all(available.map(async (q) => {
        try {
          const res = await quizApi.getStudentResults(q.id, studentId);
          if (res) attemptStatus[q.id] = res;
        } catch (e) {
          // No attempt exists
        }
      }));
      setAttempts(attemptStatus);
    } catch (e) {
      console.error('Failed to load available quizzes', e);
    } finally {
      setLoadingQuizzesList(false);
    }
  };

  useEffect(() => {
    if (sessionId) {
      joinAsStudent(sessionId);
      fetchAvailableQuizzes();
    }
  }, [sessionId, joinAsStudent]);

  useEffect(() => {
    if (activeQuiz?.quizId) {
      const fetchQuiz = async () => {
        try {
          setLoadingQuiz(true);
          const data = await quizApi.getQuestions(activeQuiz.quizId);
          setQuizDetails(data);
          setQuizSubmitted(false);
          setQuizResultData(null);
          setShowQuizResult(false);
        } catch (error) {
          console.error('Failed to load quiz details', error);
        } finally {
          setLoadingQuiz(false);
        }
      };
      fetchQuiz();
    } else {
      setQuizDetails(null);
      setQuizSubmitted(false);
      setQuizResultData(null);
      setShowQuizResult(false);
      fetchAvailableQuizzes();
    }
  }, [activeQuiz]);

  const handleQuizComplete = async (answers: { questionId: string; selectedAnswer: number }[]) => {
    const studentId = localStorage.getItem('studentId') || 'anonymous-student';
    if (!quizDetails) return;
    try {
      const res = await quizApi.submit(quizDetails.id, {
        quizId: quizDetails.id,
        sessionId: sessionId || '',
        studentId,
        answers
      });
      setQuizSubmitted(true);
      if (res) {
        setAttempts(prev => ({ ...prev, [quizDetails.id]: res }));
      }
      toast.success('Quiz submitted successfully!');
    } catch (error) {
      toast.error('Failed to submit quiz.');
    }
  };

  const handleFullQuizComplete = (result: any) => {
    setQuizResultData(result);
    setQuizSubmitted(true);
    setShowQuizResult(true);
    if (result && result.quizId) {
      setAttempts(prev => ({ ...prev, [result.quizId]: result }));
    }
  };

  const handleFeedback = (response: 'understand' | 'need-example' | 'dont-understand') => {
    if (!sessionId) return;
    sendFeedback(sessionId, response);
  };

  const handleSubmitQuestion = () => {
    if (!sessionId || !questionText.trim()) return;
    sendQuestion(sessionId, questionText.trim());
    setQuestionText('');
    setShowQuestionModal(false);
    toast.success('Question submitted anonymously!');
  };

  if (lectureEnded) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(135deg, #0d1117, #161b22)', padding: 20,
      }}>
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
          style={{ textAlign: 'center', background: 'rgba(22,27,34,0.9)', borderRadius: 24, padding: 48, maxWidth: 440, width: '100%', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontSize: '4rem', marginBottom: 16 }}>📚</div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#e6edf3', marginBottom: 8 }}>Lecture Ended</h1>
          <p style={{ color: '#8b949e', marginBottom: 24 }}>Thank you for participating!</p>
          <button onClick={() => navigate(`/student/report/${sessionId}`)}
            style={{ background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', color: '#fff', padding: '14px 28px', borderRadius: 10, fontWeight: 600, border: 'none', cursor: 'pointer' }}>
            View Your Report
          </button>
        </motion.div>
      </div>
    );
  }

  const feedbackButtons = [
    { key: 'understand' as const, label: 'I Understand', icon: CheckCircle, color: '#24a148', gradient: 'linear-gradient(135deg, #24a148, #42be65)' },
    { key: 'need-example' as const, label: 'Need Example', icon: HelpCircle, color: '#f1c21b', gradient: 'linear-gradient(135deg, #f1c21b, #fddc69)' },
    { key: 'dont-understand' as const, label: "Don't Understand", icon: XCircle, color: '#da1e28', gradient: 'linear-gradient(135deg, #da1e28, #fa4d56)' },
  ];

  const renderQuizzesPanel = () => {
    const studentId = localStorage.getItem('studentId') || 'anonymous-student';
    const studentName = localStorage.getItem('studentName') || 'Student';

    // 1. If an active quiz was broadcasted by the teacher
    if (activeQuiz && quizDetails) {
      const isFullQuiz = quizDetails.duration !== undefined;
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10, background: 'rgba(218, 30, 40, 0.1)', border: '1px solid rgba(218, 30, 40, 0.2)', color: '#fa4d56' }}>
            <span style={{ animation: 'pulse 1.5s infinite', display: 'inline-block', width: 8, height: 8, borderRadius: '50%', backgroundColor: '#fa4d56' }} />
            <strong style={{ fontSize: '0.85rem' }}>LIVE BROADCASTED QUIZ ACTIVE</strong>
          </div>
          {attempts[quizDetails.id] ? (
            <div style={{ textAlign: 'center', background: 'var(--bg-card)', borderRadius: 16, padding: 24, border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '2rem', marginBottom: 12 }}>✓</div>
              <h4 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', margin: '0 0 8px' }}>Already Attempted</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: '0 0 16px', lineHeight: 1.4 }}>
                You have already submitted this quiz. Multiple attempts are not allowed.
              </p>
              <button
                onClick={() => setSelfSelectedResult(attempts[quizDetails.id])}
                style={{
                  width: '100%', padding: '10px 16px', borderRadius: 8, border: 'none',
                  background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', color: 'white',
                  fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer'
                }}
              >
                View Your Score ({attempts[quizDetails.id].percentage}%)
              </button>
            </div>
          ) : isFullQuiz ? (
            showQuizResult && quizResultData ? (
              <QuizResult result={quizResultData} quiz={quizDetails} onClose={() => setShowQuizResult(false)} />
            ) : quizSubmitted ? (
              <div style={{ textAlign: 'center', background: 'var(--bg-card)', borderRadius: 16, padding: 24, border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '2rem', marginBottom: 12 }}>⏱️</div>
                <h4 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', margin: '0 0 8px' }}>Quiz Submitted!</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: '0 0 12px' }}>Waiting for instructor to end session...</p>
                {quizResultData && (
                  <button onClick={() => setShowQuizResult(true)} style={{ background: 'transparent', border: '1px solid var(--blue-60)', color: 'var(--blue-60)', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: '0.8rem' }}>
                    View Results
                  </button>
                )}
              </div>
            ) : (
              <QuizAttempt quiz={quizDetails} studentId={studentId} studentName={studentName} onComplete={handleFullQuizComplete} onClose={() => {}} />
            )
          ) : (
            quizSubmitted ? (
              <div style={{ textAlign: 'center', background: 'var(--bg-card)', borderRadius: 16, padding: 24, border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '2rem', marginBottom: 12 }}>⏱️</div>
                <h4 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', margin: '0 0 8px' }}>Quiz Submitted!</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', margin: 0 }}>Waiting for instructor to end session...</p>
              </div>
            ) : (
              <MicroQuizComponent quiz={quizDetails} mode="student" onComplete={handleQuizComplete} />
            )
          )}
        </div>
      );
    }

    // 2. If student is taking a self-selected quiz
    if (selfSelectedQuiz) {
      return (
        <QuizAttempt
          quiz={selfSelectedQuiz}
          studentId={studentId}
          studentName={studentName}
          onComplete={(result) => {
            setAttempts(prev => ({ ...prev, [result.quizId]: result }));
            setSelfSelectedResult(result);
            setSelfSelectedQuiz(null);
          }}
          onClose={() => setSelfSelectedQuiz(null)}
        />
      );
    }

    // 3. If student is viewing the result of a self-selected quiz
    if (selfSelectedResult) {
      const matchedQuiz = quizzes.find(q => q.id === selfSelectedResult.quizId);
      return (
        <QuizResult
          result={selfSelectedResult}
          quiz={matchedQuiz}
          onClose={() => setSelfSelectedResult(null)}
        />
      );
    }

    // 4. Default: Render the list of available quizzes for the session
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <FileQuestion size={18} color="var(--blue-60)" />
          <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>Session Quizzes</h3>
        </div>
        
        {loadingQuizzesList ? (
          <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)' }}>Loading quizzes...</div>
        ) : quizzes.length === 0 ? (
          <div style={{ padding: 24, textAlign: 'center', background: 'var(--bg-secondary)', borderRadius: 12, border: '1px dashed var(--border-color)' }}>
            <FileQuestion size={32} style={{ color: 'var(--text-tertiary)', marginBottom: 8 }} />
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>No Quizzes Published Yet</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: '60vh', overflowY: 'auto', paddingRight: 4 }}>
            {quizzes.map((q) => {
              const attempt = attempts[q.id];
              const isCompleted = attempt !== undefined;

              return (
                <div
                  key={q.id}
                  style={{
                    display: 'flex', flexDirection: 'column', gap: 10,
                    padding: 14, background: 'var(--bg-secondary)', borderRadius: 12,
                    border: isCompleted ? '1px solid rgba(36, 161, 72, 0.15)' : '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 8,
                      background: isCompleted ? 'rgba(36, 161, 72, 0.05)' : 'rgba(15, 98, 254, 0.05)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: isCompleted ? '#24a148' : '#78a9ff', flexShrink: 0
                    }}>
                      {isCompleted ? <CheckCircle2 size={16} /> : <FileQuestion size={16} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {q.title}
                      </h4>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.7rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                        <span>{q.questionCount} Qs</span>
                        <span>•</span>
                        <span style={{ textTransform: 'capitalize' }}>{q.difficulty}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
                    {isCompleted ? (
                      <span style={{ color: '#24a148', fontSize: '0.75rem', fontWeight: 600 }}>
                        Score: {attempt.percentage}%
                      </span>
                    ) : (
                      <span style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem' }}>Not attempted</span>
                    )}

                    <button
                      onClick={() => {
                        if (isCompleted) {
                          setSelfSelectedResult(attempt);
                        } else {
                          // Fetch questions before launching
                          quizApi.getAvailable(sessionId!).then((available) => {
                            const matched = available.find(item => item.id === q.id);
                            if (matched) setSelfSelectedQuiz(matched);
                          });
                        }
                      }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 4,
                        padding: '6px 12px', borderRadius: 6, border: 'none',
                        background: isCompleted ? 'rgba(255,255,255,0.04)' : 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
                        color: '#fff', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer',
                        transition: 'all 150ms ease',
                      }}
                    >
                      {isCompleted ? <>Results <ChevronRight size={12} /></> : <>Start <Play size={10} /></>}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  if (loadingQuiz) {
    return (
      <div style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'linear-gradient(135deg, #0d1117, #161b22)', padding: 20, color: '#e6edf3'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ display: 'inline-block', width: 32, height: 32, borderRadius: '50%', border: '3px solid var(--blue-60)', borderTopColor: 'transparent', animation: 'spin 1s linear infinite' }} />
          <div style={{ marginTop: 12 }}>Loading quiz questions...</div>
        </div>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ maxWidth: 1200, width: '100%', margin: '0 auto', padding: '16px 20px' }}>
      <div className="live-layout" style={{
        display: 'flex',
        flexDirection: 'row',
        gap: 28,
        width: '100%',
      }}>
        {/* Left Column: Screen Share & Feedback */}
        <div style={{ flex: '1 1 60%', minWidth: 0 }}>
          <div className="card" style={{ padding: 24, background: 'var(--bg-card)', borderRadius: 16 }}>
            {sessionId && <ScreenViewer sessionId={sessionId} />}
            
            <div style={{ textAlign: 'center', marginTop: 20 }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>How do you feel?</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 24 }}>
                Your response is <span style={{ color: 'var(--blue-60)', fontWeight: 600 }}>completely anonymous</span>
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 400, margin: '0 auto' }}>
                {feedbackButtons.map((btn, i) => (
                  <motion.button
                    key={btn.key}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleFeedback(btn.key)}
                    style={{
                      background: currentFeedback === btn.key ? btn.gradient : 'rgba(255,255,255,0.03)',
                      border: currentFeedback === btn.key ? 'none' : '1px solid var(--border-color)',
                      color: currentFeedback === btn.key ? '#fff' : 'var(--text-primary)',
                      padding: '16px 20px', borderRadius: 12, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: 12, fontSize: '1rem', fontWeight: 600,
                      transition: 'all 200ms ease',
                      boxShadow: currentFeedback === btn.key ? `0 6px 20px ${btn.color}22` : 'none',
                    }}
                  >
                    <btn.icon size={22} />
                    {btn.label}
                    {currentFeedback === btn.key && (
                      <div style={{ marginLeft: 'auto', fontSize: '0.75rem', background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: 10 }}>
                        Selected ✓
                      </div>
                    )}
                  </motion.button>
                ))}

                <button
                  onClick={() => setShowQuestionModal(true)}
                  style={{
                    background: 'rgba(15,98,254,0.08)', border: '1px solid rgba(15,98,254,0.25)',
                    color: '#78a9ff', padding: '16px 20px', borderRadius: 12, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 12, fontSize: '1rem', fontWeight: 600,
                    marginTop: 4,
                  }}
                >
                  <MessageCircle size={22} />
                  Ask Anonymous Question
                </button>
              </div>

              <p style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem', marginTop: 20 }}>
                You can change your response anytime. Only your latest response is counted.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Quizzes list side-by-side */}
        <div style={{ flex: '0 0 35%', minWidth: 320 }}>
          <div className="card" style={{ padding: 20, background: 'var(--bg-card)', borderRadius: 16, height: '100%', minHeight: '400px' }}>
            {renderQuizzesPanel()}
          </div>
        </div>
      </div>

      {/* CSS styles to make it fully responsive */}
      <style>{`
        @keyframes pulse {
          0% { opacity: 0.6; }
          50% { opacity: 1; }
          100% { opacity: 0.6; }
        }
        @media (max-width: 900px) {
          .live-layout {
            flex-direction: column !important;
          }
          .live-layout > div {
            width: 100% !important;
            flex: none !important;
          }
        }
      `}</style>

      {/* Anonymous Question Modal */}
      <AnimatePresence>
        {showQuestionModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="modal-overlay" onClick={() => setShowQuestionModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={e => e.stopPropagation()}
              style={{ background: '#161b22', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 20, padding: 32, maxWidth: 440, width: '100%', boxShadow: '0 32px 64px rgba(0,0,0,0.5)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#e6edf3', margin: 0 }}>Ask a Question</h3>
                <button onClick={() => setShowQuestionModal(false)}
                  style={{ background: 'none', border: 'none', color: '#8b949e', cursor: 'pointer' }}><X size={20} /></button>
              </div>
              <p style={{ color: '#8b949e', fontSize: '0.8125rem', marginBottom: 16 }}>
                Your question is completely anonymous. The teacher will never know who asked it.
              </p>
              <textarea value={questionText} onChange={e => setQuestionText(e.target.value)}
                placeholder="Type your question here..."
                rows={4} style={{
                  width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 10, padding: 14, color: '#e6edf3', fontSize: '0.9375rem', resize: 'vertical',
                  fontFamily: 'inherit', outline: 'none',
                }} />
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={handleSubmitQuestion} disabled={!questionText.trim()}
                style={{
                  background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', color: '#fff',
                  padding: '12px 24px', borderRadius: 10, fontWeight: 600, border: 'none',
                  cursor: questionText.trim() ? 'pointer' : 'not-allowed', marginTop: 16,
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  opacity: questionText.trim() ? 1 : 0.5,
                }}>
                <Send size={18} /> Submit Anonymously
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
