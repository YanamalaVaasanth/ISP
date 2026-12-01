import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { quizApi } from '../../services/api';
import { FileQuestion, Clock, CheckCircle2, ChevronRight, Play } from 'lucide-react';
import { motion } from 'framer-motion';
import { QuizAttempt } from '../../components/quiz/QuizAttempt';
import { QuizResult } from '../../components/quiz/QuizResult';

export default function StudentQuizzes() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [attempts, setAttempts] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  // Active quiz attempt states
  const [activeQuiz, setActiveQuiz] = useState<any | null>(null);
  const [activeResult, setActiveResult] = useState<any | null>(null);

  const studentId = localStorage.getItem('studentId') || 'anonymous-student';
  const studentName = localStorage.getItem('studentName') || 'Student';

  useEffect(() => {
    if (!sessionId) return;
    const loadData = async () => {
      try {
        const available = await quizApi.getAvailable(sessionId);
        setQuizzes(available);

        // Fetch attempt status for each quiz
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
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [sessionId, studentId]);

  const handleQuizComplete = (result: any) => {
    setAttempts(prev => ({ ...prev, [result.quizId]: result }));
    setActiveResult(result);
    setActiveQuiz(null);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
        <div className="animate-spin" style={{ width: 40, height: 40, border: '3px solid var(--border-color)', borderTopColor: 'var(--blue-60)', borderRadius: '50%' }} />
      </div>
    );
  }

  if (activeQuiz) {
    return (
      <QuizAttempt
        quiz={activeQuiz}
        studentId={studentId}
        studentName={studentName}
        onComplete={handleQuizComplete}
        onClose={() => setActiveQuiz(null)}
      />
    );
  }

  if (activeResult) {
    const quiz = quizzes.find(q => q.id === activeResult.quizId);
    return (
      <QuizResult
        result={activeResult}
        quiz={quiz}
        onClose={() => setActiveResult(null)}
      />
    );
  }

  return (
    <div className="page-container" style={{ maxWidth: 900 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
        <div style={{
          width: 48, height: 48, borderRadius: 14,
          background: 'linear-gradient(135deg, #8a3ffc, #0f62fe)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <FileQuestion size={24} color="white" />
        </div>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>Session Quizzes</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
            View, take, and check results of published quizzes
          </p>
        </div>
      </div>

      {quizzes.length === 0 ? (
        <div className="card" style={{ padding: 48, textAlign: 'center', background: 'var(--bg-card)' }}>
          <FileQuestion size={48} style={{ margin: '0 auto 16px', color: 'var(--text-secondary)' }} />
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>No Quizzes Published Yet</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', margin: 0 }}>
            Quizzes published by the instructor will appear here for you to attempt.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 16 }}>
          {quizzes.map((q, idx) => {
            const attempt = attempts[q.id];
            const isCompleted = attempt !== undefined;

            return (
              <motion.div
                key={q.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="card"
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '20px 24px', background: 'var(--bg-card)', borderRadius: 16,
                  border: isCompleted ? '1px solid rgba(36, 161, 72, 0.2)' : '1px solid var(--border-color)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{
                    width: 40, height: 40, borderRadius: 10,
                    background: isCompleted ? 'rgba(36, 161, 72, 0.05)' : 'rgba(15, 98, 254, 0.05)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: isCompleted ? '#24a148' : '#78a9ff',
                  }}>
                    {isCompleted ? <CheckCircle2 size={20} /> : <FileQuestion size={20} />}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px' }}>
                      {q.title}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      <span>{q.questionCount} Questions</span>
                      <span>•</span>
                      <span style={{ textTransform: 'capitalize' }}>Difficulty: {q.difficulty}</span>
                      {isCompleted && (
                        <>
                          <span>•</span>
                          <span style={{ color: '#24a148', fontWeight: 600 }}>
                            Score: {attempt.totalScore} / {attempt.maxPossibleScore} ({Math.round(attempt.percentage)}%)
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    if (isCompleted) {
                      setActiveResult(attempt);
                    } else {
                      // Fetch full quiz questions before launching
                      quizApi.getAvailable(sessionId!).then((available) => {
                        const matched = available.find(item => item.id === q.id);
                        if (matched) setActiveQuiz(matched);
                      });
                    }
                  }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '8px 16px', borderRadius: 8, border: 'none',
                    background: isCompleted ? 'rgba(255,255,255,0.04)' : 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
                    color: '#fff', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer',
                    boxShadow: isCompleted ? 'none' : '0 4px 12px rgba(15, 98, 254, 0.25)',
                    transition: 'all 150ms ease',
                  }}
                >
                  {isCompleted ? (
                    <>View Results <ChevronRight size={16} /></>
                  ) : (
                    <>Start Quiz <Play size={14} /></>
                  )}
                </button>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
