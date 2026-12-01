import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MicroQuiz } from '../../types';
import { CheckCircle, XCircle, ChevronRight, BarChart2 } from 'lucide-react';

interface MicroQuizProps {
  quiz: MicroQuiz;
  mode: 'student' | 'teacher';
  studentId?: string;
  onComplete?: (answers: { questionId: string; selectedAnswer: number }[]) => void;
}

const MicroQuizComponent: React.FC<MicroQuizProps> = ({ quiz, mode, onComplete }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [answers, setAnswers] = useState<{ questionId: string; selectedAnswer: number }[]>([]);

  // Mock teacher stats for demonstration
  const teacherStats = {
    completed: 24,
    total: 30,
    averageScore: 85,
  };

  const currentQuestion = quiz.questions[currentIndex];

  const handleOptionSelect = (index: number) => {
    if (isAnswered) return;
    setSelectedOptionIndex(index);
    setIsAnswered(true);

    if (index === currentQuestion.correctAnswer) {
      setScore((prev) => prev + 1);
    }
    setAnswers(prev => [...prev, { questionId: currentQuestion.id, selectedAnswer: index }]);
  };

  const handleNext = () => {
    if (currentIndex < quiz.questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOptionIndex(null);
      setIsAnswered(false);
    } else {
      setIsFinished(true);
      if (onComplete) {
        onComplete(answers);
      }
    }
  };

  if (mode === 'teacher') {
    return (
      <div className="card" style={{ padding: '24px', fontFamily: '"IBM Plex Sans", sans-serif' }}>
        <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BarChart2 size={20} color="var(--blue-60)" />
          Live Quiz Status: {quiz.topic}
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
          <div style={{ padding: '16px', backgroundColor: 'var(--bg-primary)', borderRadius: '8px' }}>
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Completion</div>
            <div style={{ fontSize: '28px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {teacherStats.completed} / {teacherStats.total}
            </div>
            <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--border-color)', borderRadius: '3px', marginTop: '8px' }}>
              <div style={{ width: `${(teacherStats.completed / teacherStats.total) * 100}%`, height: '100%', backgroundColor: 'var(--blue-60)', borderRadius: '3px', transition: 'width 0.3s' }} />
            </div>
          </div>

          <div style={{ padding: '16px', backgroundColor: 'var(--bg-primary)', borderRadius: '8px' }}>
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Average Score</div>
            <div style={{ fontSize: '28px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {teacherStats.averageScore}%
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Student Mode
  if (isFinished) {
    const percent = Math.round((score / quiz.questions.length) * 100);
    return (
      <div className="card" style={{ padding: '32px', textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>{percent >= 80 ? '🎉' : '👍'}</div>
        <h2 style={{ fontSize: '24px', fontWeight: 600, marginBottom: '8px' }}>Quiz Complete!</h2>
        <p style={{ fontSize: '16px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
          You scored {score} out of {quiz.questions.length} ({percent}%)
        </p>
        {percent < 80 && (
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', padding: '12px', backgroundColor: 'var(--bg-primary)', borderRadius: '8px' }}>
            Review the material on {quiz.topic} and try again later.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: '24px', maxWidth: '600px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, margin: 0 }}>{quiz.topic} Quiz</h3>
        <div style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 500 }}>
          Question {currentIndex + 1} of {quiz.questions.length}
        </div>
      </div>

      <div style={{ width: '100%', height: '4px', backgroundColor: 'var(--bg-primary)', borderRadius: '2px', marginBottom: '24px' }}>
        <div
          style={{
            width: `${((currentIndex) / quiz.questions.length) * 100}%`,
            height: '100%',
            backgroundColor: 'var(--blue-60)',
            borderRadius: '2px',
            transition: 'width 0.3s ease',
          }}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          <div style={{ fontSize: '18px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '24px', lineHeight: '1.5' }}>
            {currentQuestion.question}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {currentQuestion.options.map((option, index) => {
              const isSelected = selectedOptionIndex === index;
              const isCorrect = index === currentQuestion.correctAnswer;
              let backgroundColor = 'var(--bg-primary)';
              let borderColor = 'var(--border-color)';

              if (isAnswered) {
                if (isCorrect) {
                  backgroundColor = '#defbe6';
                  borderColor = '#24a148';
                } else if (isSelected && !isCorrect) {
                  backgroundColor = '#fff1f1';
                  borderColor = '#da1e28';
                }
              } else if (isSelected) {
                borderColor = 'var(--blue-60)';
              }

              return (
                <button
                  key={index}
                  onClick={() => handleOptionSelect(index)}
                  disabled={isAnswered}
                  style={{
                    padding: '16px',
                    borderRadius: '8px',
                    border: `1px solid ${borderColor}`,
                    backgroundColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: isAnswered ? 'default' : 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.2s',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span style={{ fontSize: '15px' }}>{option}</span>
                  {isAnswered && isCorrect && <CheckCircle size={20} color="#24a148" />}
                  {isAnswered && isSelected && !isCorrect && <XCircle size={20} color="#da1e28" />}
                </button>
              );
            })}
          </div>

          <AnimatePresence>
            {isAnswered && (
              <motion.div
                initial={{ opacity: 0, height: 0, marginTop: 0 }}
                animate={{ opacity: 1, height: 'auto', marginTop: 24 }}
                exit={{ opacity: 0, height: 0 }}
                style={{ overflow: 'hidden' }}
              >
                <div style={{
                  padding: '16px',
                  borderRadius: '8px',
                  backgroundColor: selectedOptionIndex === currentQuestion.correctAnswer ? '#defbe6' : '#fff1f1',
                  borderLeft: `4px solid ${selectedOptionIndex === currentQuestion.correctAnswer ? '#24a148' : '#da1e28'}`,
                }}>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {selectedOptionIndex === currentQuestion.correctAnswer ? 'Correct!' : 'Incorrect'}
                  </div>
                  <div style={{ fontSize: '14px', color: 'var(--text-primary)' }}>
                    {currentQuestion.explanation}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                  <button
                    onClick={handleNext}
                    className="btn btn-primary"
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', borderRadius: '4px', border: 'none', backgroundColor: 'var(--blue-60)', color: 'white', fontWeight: 500, cursor: 'pointer' }}
                  >
                    {currentIndex < quiz.questions.length - 1 ? 'Next Question' : 'Finish'}
                    <ChevronRight size={18} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default MicroQuizComponent;
