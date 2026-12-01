import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileQuestion, Plus, Play, Square, BarChart2, CheckCircle, Clock } from 'lucide-react';
import { quizApi } from '../../services/api';
import { useSocket } from '../../contexts/SocketContext';
import toast from 'react-hot-toast';

interface TeacherLiveQuizzesProps {
  sessionId: string;
}

export const TeacherLiveQuizzes: React.FC<TeacherLiveQuizzesProps> = ({ sessionId }) => {
  const navigate = useNavigate();
  const { startQuiz, completeQuiz, activeQuiz } = useSocket();
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchQuizzes = async () => {
    try {
      const data = await quizApi.listBySession(sessionId);
      setQuizzes(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuizzes();
    const interval = setInterval(fetchQuizzes, 10000);
    return () => clearInterval(interval);
  }, [sessionId]);

  const handleStart = (quizId: string) => {
    try {
      startQuiz(sessionId, quizId);
      toast.success('Quiz broadcasted to students!');
      fetchQuizzes();
    } catch (e) {
      toast.error('Failed to start quiz');
    }
  };

  const handleEnd = (quizId: string) => {
    try {
      completeQuiz(sessionId, quizId, 85);
      toast.success('Quiz ended successfully!');
      fetchQuizzes();
    } catch (e) {
      toast.error('Failed to end quiz');
    }
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 20, background: 'var(--bg-card)', height: '100%', minHeight: 400 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileQuestion size={18} color="var(--blue-60)" />
          <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>Session Quizzes</h3>
        </div>
        <button
          onClick={() => navigate(`/teacher/quiz/create?sessionId=${sessionId}`)}
          style={{
            display: 'flex', alignItems: 'center', gap: 4,
            padding: '6px 12px', borderRadius: 8, border: 'none',
            background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
            color: 'white', fontWeight: 600, fontSize: '0.75rem',
            cursor: 'pointer',
          }}
        >
          <Plus size={12} /> Create
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Loading quizzes...</div>
      ) : quizzes.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, padding: '40px 0', border: '1px dashed var(--border-color)', borderRadius: 12 }}>
          <FileQuestion size={36} color="var(--text-tertiary)" style={{ marginBottom: 8 }} />
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: 0, textAlign: 'center' }}>No quizzes for this session yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', flex: 1, maxHeight: '70vh' }}>
          {quizzes.map((quiz) => {
            const isQuizActive = activeQuiz?.quizId === quiz.id;
            
            return (
              <div
                key={quiz.id}
                style={{
                  padding: 14,
                  background: 'var(--bg-secondary)',
                  borderRadius: 12,
                  border: isQuizActive ? '1px solid var(--blue-60)' : '1px solid var(--border-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {quiz.title}
                    </h4>
                    {isQuizActive && (
                      <span className="badge badge-purple" style={{ fontSize: '0.65rem' }}>
                        LIVE
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 8, fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                    <span>{quiz.questionCount} Qs</span>
                    <span>•</span>
                    <span>{quiz.duration} mins</span>
                    <span>•</span>
                    <span style={{ textTransform: 'capitalize' }}>{quiz.difficulty}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  {isQuizActive ? (
                    <button
                      onClick={() => handleEnd(quiz.id)}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                        padding: '6px 12px', borderRadius: 6, border: 'none',
                        background: '#da1e28', color: 'white', fontSize: '0.75rem',
                        fontWeight: 600, cursor: 'pointer',
                      }}
                    >
                      <Square size={12} /> Stop Quiz
                    </button>
                  ) : (
                    <>
                      {quiz.status === 'draft' ? (
                        <button
                          onClick={async () => {
                            try {
                              await quizApi.publish(quiz.id);
                              toast.success('Quiz published!');
                              fetchQuizzes();
                            } catch (e) {
                              toast.error('Failed to publish');
                            }
                          }}
                          style={{
                            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                            padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border-color)',
                            background: 'transparent', color: 'var(--text-primary)', fontSize: '0.75rem',
                            fontWeight: 600, cursor: 'pointer',
                          }}
                        >
                          Publish
                        </button>
                      ) : (
                        <button
                          onClick={() => handleStart(quiz.id)}
                          disabled={!!activeQuiz}
                          style={{
                            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                            padding: '6px 12px', borderRadius: 6, border: 'none',
                            background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', color: 'white', fontSize: '0.75rem',
                            fontWeight: 600, cursor: activeQuiz ? 'not-allowed' : 'pointer', opacity: activeQuiz ? 0.5 : 1,
                          }}
                        >
                          <Play size={12} /> Start
                        </button>
                      )}
                      
                      <button
                        onClick={() => navigate(`/teacher/quiz/${quiz.id}/analytics`)}
                        style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border-color)',
                          background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer',
                        }}
                      >
                        <BarChart2 size={12} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
