import React, { useState, useEffect } from 'react';
import { Award, CheckCircle, XCircle, ChevronRight, HelpCircle, FileText, Check } from 'lucide-react';
import { quizApi } from '../../services/api';

interface QuizResultProps {
  result: any;
  quiz: any;
  onClose: () => void;
}

export const QuizResult: React.FC<QuizResultProps> = ({ result, quiz, onClose }) => {
  const [currentResult, setCurrentResult] = useState(result);

  useEffect(() => {
    const hasPending = currentResult.answers.some((a: any) => a.gradingMethod === 'pending');
    if (!hasPending) return;

    const interval = setInterval(async () => {
      try {
        const data = await quizApi.getStudentResults(currentResult.quizId, currentResult.studentId);
        if (data) {
          setCurrentResult(data);
          const stillPending = data.answers.some((a: any) => a.gradingMethod === 'pending');
          if (!stillPending) {
            clearInterval(interval);
          }
        }
      } catch (e) {
        console.error('Error fetching updated results:', e);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [currentResult.quizId, currentResult.studentId, currentResult.answers]);

  const getPercentageColor = (pct: number) => {
    if (pct >= 85) return '#24a148';
    if (pct >= 60) return '#f1c21b';
    return '#da1e28';
  };

  return (
    <div
      style={{
        position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
        background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column',
        zIndex: 9999, overflowY: 'auto', padding: '32px 16px',
      }}
    >
      <div style={{ maxWidth: 600, width: '100%', margin: '0 auto' }}>
        {/* Score Card Summary */}
        <div
          className="card"
          style={{
            padding: 32, textAlign: 'center', background: 'var(--bg-card)',
            border: '1px solid var(--border-color)', borderRadius: 20, marginBottom: 28,
            boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
          }}
        >
          <div style={{
            width: 72, height: 72, borderRadius: '50%',
            background: 'rgba(120, 169, 255, 0.1)', display: 'flex',
            alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px',
          }}>
            <Award size={36} color="#78a9ff" />
          </div>

          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 6px', color: 'var(--text-primary)' }}>
            Quiz Completed!
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0 0 24px' }}>
            Here is your performance breakdown for <strong>{quiz.title}</strong>
          </p>

          <div style={{
            fontSize: '3.5rem', fontWeight: 800,
            color: getPercentageColor(currentResult.percentage), lineHeight: 1.1,
          }}>
            {currentResult.percentage}%
          </div>
          <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: 8, fontWeight: 500 }}>
            Scored {currentResult.totalScore} out of {currentResult.maxPossibleScore} total points
          </div>
        </div>

        {/* Detailed Question Review */}
        <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>
          Review Questions
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, marginBottom: 32 }}>
          {quiz.questions.map((q: any, idx: number) => {
            const studentAnsObj = currentResult.answers.find((a: any) => a.questionId === q.id);
            const isCorrect = studentAnsObj?.isCorrect;
            const isShortAnswer = q.type === 'short-answer';

            return (
              <div
                key={q.id}
                className="card"
                style={{
                  padding: 20, background: 'var(--bg-card)',
                  border: isShortAnswer
                    ? '1px solid var(--border-color)'
                    : `1px solid ${isCorrect ? 'rgba(36, 161, 72, 0.3)' : 'rgba(218, 30, 40, 0.3)'}`,
                  borderRadius: 16,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                    Question {idx + 1} ({q.type})
                  </span>

                  {!isShortAnswer ? (
                    isCorrect ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontWeight: 600, color: '#24a148' }}>
                        <CheckCircle size={14} /> Correct
                      </span>
                    ) : (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontWeight: 600, color: '#ff8389' }}>
                        <XCircle size={14} /> Incorrect
                      </span>
                    )
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontWeight: 600, color: '#78a9ff' }}>
                      <FileText size={14} /> AI Evaluated
                    </span>
                  )}
                </div>

                <h4 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 16px', lineHeight: 1.4 }}>
                  {q.question}
                </h4>

                {/* Review MCQ choices */}
                {q.type === 'mcq' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                    {q.options.map((opt: string, oIdx: number) => {
                      const isSelected = studentAnsObj?.answer === String(oIdx);
                      const isAnsCorrect = q.correctAnswer === oIdx;

                      return (
                        <div
                          key={oIdx}
                          style={{
                            padding: '10px 14px', borderRadius: 8, fontSize: '0.875rem',
                            background: isAnsCorrect
                              ? 'rgba(36, 161, 72, 0.1)'
                              : isSelected
                              ? 'rgba(218, 30, 40, 0.1)'
                              : 'transparent',
                            border: isAnsCorrect
                              ? '1px solid #24a148'
                              : isSelected
                              ? '1px solid #da1e28'
                              : '1px solid var(--border-color)',
                            color: isAnsCorrect ? '#42be65' : isSelected ? '#ff8389' : 'var(--text-primary)',
                            display: 'flex', alignItems: 'center', gap: 8,
                          }}
                        >
                          <span style={{ fontWeight: 700 }}>{String.fromCharCode(65 + oIdx)}.</span>
                          {opt}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Review Short Answer */}
                {isShortAnswer && (
                  <div style={{ padding: 14, borderRadius: 10, background: 'var(--bg-secondary)', marginBottom: 16, border: '1px solid var(--border-color)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Your Answer:</div>
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-primary)', margin: '0 0 12px', lineHeight: 1.5 }}>
                      "{studentAnsObj?.answer || 'No answer submitted.'}"
                    </p>

                    {studentAnsObj?.gradingMethod === 'pending' ? (
                      <div style={{ fontSize: '0.8125rem', color: '#f1c21b', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f1c21b', display: 'inline-block' }} />
                        AI Grading is in progress. Check back soon.
                      </div>
                    ) : (
                      <>
                        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: 12, marginTop: 8 }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Score: <strong>{studentAnsObj?.score} / {studentAnsObj?.maxScore}</strong></span>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Explanation text */}
                {q.explanation && (
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', background: 'var(--bg-secondary)', padding: '10px 14px', borderRadius: 8, lineHeight: 1.4 }}>
                    <strong>Explanation:</strong> {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          onClick={onClose}
          style={{
            width: '100%', padding: '14px 20px', borderRadius: 10, border: 'none',
            background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', color: 'white',
            fontWeight: 600, fontSize: '0.9375rem', cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(15, 98, 254, 0.25)',
          }}
        >
          Close Review
        </button>
      </div>
    </div>
  );
};
export default QuizResult;
