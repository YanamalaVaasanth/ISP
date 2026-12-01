import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Clock, Send, ChevronLeft, ChevronRight, HelpCircle } from 'lucide-react';
import { quizApi } from '../../services/api';
import toast from 'react-hot-toast';

interface QuizAttemptProps {
  quiz: any;
  studentId: string;
  studentName: string;
  onComplete: (result: any) => void;
  onClose: () => void;
}

export const QuizAttempt: React.FC<QuizAttemptProps> = ({
  quiz, studentId, studentName, onComplete, onClose,
}) => {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(quiz.duration * 60);
  const [startedAt] = useState(new Date().toISOString());
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);
  const handleSubmitRef = useRef<() => void>(undefined);

  const handleAutoSubmit = useCallback(() => {
    toast.error('Time is up! Submitting your answers automatically.');
    if (handleSubmitRef.current) handleSubmitRef.current();
  }, []);

  // Timer countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        const next = Math.max(0, prev - 1);
        if (next <= 0 && !submittedRef.current) {
          submittedRef.current = true;
          // Use setTimeout to avoid setState-during-render
          setTimeout(() => handleAutoSubmit(), 0);
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [handleAutoSubmit]);

  const handleAnswerChange = (qId: string, answer: string) => {
    setAnswers(prev => ({ ...prev, [qId]: answer }));
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);

    const formattedAnswers = quiz.questions.map((q: any) => ({
      questionId: q.id,
      answer: answers[q.id] || '',
    }));

    try {
      const result = await quizApi.submitFull(quiz.id, {
        studentId,
        studentName,
        answers: formattedAnswers,
        startedAt,
      });
      toast.success('Quiz submitted successfully!');
      onComplete(result);
    } catch (e: any) {
      toast.error(e.message || 'Failed to submit quiz');
      setSubmitting(false);
    }
  };

  handleSubmitRef.current = handleSubmit;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const currentQ = quiz.questions[currentIdx];
  const isLastQuestion = currentIdx === quiz.questions.length - 1;

  return (
    <div
      style={{
        position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
        background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column',
        zIndex: 9999, overflowY: 'auto', padding: '24px 16px',
      }}
    >
      <div style={{ maxWidth: 640, width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', height: '100%' }}>
        {/* Header bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>{quiz.title}</h2>
            <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Topic: {quiz.topic}</span>
          </div>

          <div style={{
            display: 'flex', alignItems: 'center', gap: 6, padding: '8px 12px',
            borderRadius: 8, background: timeRemaining < 60 ? 'rgba(218,30,40,0.1)' : 'var(--bg-card)',
            border: `1px solid ${timeRemaining < 60 ? '#da1e28' : 'var(--border-color)'}`,
            color: timeRemaining < 60 ? '#ff8389' : 'var(--text-primary)',
          }}>
            <Clock size={16} />
            <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.9375rem' }}>{formatTime(timeRemaining)}</span>
          </div>
        </div>

        {/* Question Counter */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 24 }}>
          {quiz.questions.map((_: any, idx: number) => (
            <div
              key={idx}
              style={{
                flex: 1, height: 6, borderRadius: 3,
                background: idx === currentIdx ? '#78a9ff' : answers[quiz.questions[idx].id] !== undefined ? 'rgba(120, 169, 255, 0.4)' : 'rgba(255,255,255,0.06)',
                transition: 'all 200ms ease',
              }}
            />
          ))}
        </div>

        {/* Current Question view */}
        {currentQ && (
          <div className="card" style={{ padding: 24, background: 'var(--bg-card)', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: 280, marginBottom: 24 }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#78a9ff', textTransform: 'uppercase', display: 'block', marginBottom: 12 }}>
              Question {currentIdx + 1} of {quiz.questions.length} ({currentQ.type})
            </span>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 24px', lineHeight: 1.4 }}>
              {currentQ.question}
            </h3>

            {/* MCQ Option buttons */}
            {currentQ.type === 'mcq' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {currentQ.options.map((opt: string, oIdx: number) => (
                  <button
                    key={oIdx}
                    onClick={() => handleAnswerChange(currentQ.id, String(oIdx))}
                    style={{
                      padding: '16px 20px', borderRadius: 12, border: answers[currentQ.id] === String(oIdx) ? '2px solid #78a9ff' : '1px solid var(--border-color)',
                      background: answers[currentQ.id] === String(oIdx) ? 'rgba(120, 169, 255, 0.08)' : 'rgba(255,255,255,0.02)',
                      color: 'var(--text-primary)', textAlign: 'left', cursor: 'pointer', fontSize: '0.9375rem', fontWeight: 500,
                      transition: 'all 150ms ease',
                    }}
                    onMouseOver={(e) => { if (answers[currentQ.id] !== String(oIdx)) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
                    onMouseOut={(e) => { if (answers[currentQ.id] !== String(oIdx)) e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
                  >
                    <span style={{ marginRight: 12, fontWeight: 700, color: answers[currentQ.id] === String(oIdx) ? '#78a9ff' : 'var(--text-secondary)' }}>
                      {String.fromCharCode(65 + oIdx)}.
                    </span>
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {/* True/False buttons */}
            {currentQ.type === 'true-false' && (
              <div style={{ display: 'flex', gap: 16 }}>
                {['True', 'False'].map((label, oIdx) => (
                  <button
                    key={label}
                    onClick={() => handleAnswerChange(currentQ.id, String(oIdx))}
                    style={{
                      flex: 1, padding: '16px', borderRadius: 12, border: answers[currentQ.id] === String(oIdx) ? '2px solid #78a9ff' : '1px solid var(--border-color)',
                      background: answers[currentQ.id] === String(oIdx) ? 'rgba(120, 169, 255, 0.08)' : 'rgba(255,255,255,0.02)',
                      color: 'var(--text-primary)', cursor: 'pointer', fontSize: '1rem', fontWeight: 600,
                      transition: 'all 150ms ease',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {/* Short Answer text input */}
            {currentQ.type === 'short-answer' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <textarea
                  value={answers[currentQ.id] || ''}
                  onChange={e => handleAnswerChange(currentQ.id, e.target.value)}
                  placeholder="Type your explanation or answer here..."
                  rows={5}
                  style={{
                    width: '100%', padding: '16px', borderRadius: 12, background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                    fontSize: '0.9375rem', fontFamily: 'inherit', resize: 'none', lineHeight: 1.5,
                  }}
                />
                <span style={{ alignSelf: 'flex-end', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Max marks: {currentQ.maxScore || 10}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Footer controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto', gap: 16 }}>
          <button
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx(prev => prev - 1)}
            style={{
              padding: '12px 20px', borderRadius: 10, border: '1px solid var(--border-color)',
              background: 'transparent', color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.875rem',
              cursor: currentIdx === 0 ? 'not-allowed' : 'pointer', opacity: currentIdx === 0 ? 0.4 : 1,
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <ChevronLeft size={16} /> Previous
          </button>

          {isLastQuestion ? (
            <button
              onClick={handleSubmit}
              disabled={submitting}
              style={{
                padding: '12px 24px', borderRadius: 10, border: 'none',
                background: 'linear-gradient(135deg, #24a148, #42be65)', color: 'white',
                fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 6, boxShadow: '0 4px 12px rgba(36, 161, 72, 0.25)',
              }}
            >
              <Send size={16} /> Submit Quiz
            </button>
          ) : (
            <button
              onClick={() => setCurrentIdx(prev => prev + 1)}
              style={{
                padding: '12px 20px', borderRadius: 10, border: 'none',
                background: 'rgba(255,255,255,0.06)', color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.875rem',
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
              }}
            >
              Next <ChevronRight size={16} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
export default QuizAttempt;
