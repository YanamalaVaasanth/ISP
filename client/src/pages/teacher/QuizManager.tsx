import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, BookOpen, Clock, BarChart2, Eye, Edit2, Play, Calendar } from 'lucide-react';
import { motion } from 'framer-motion';
import { quizApi } from '../../services/api';
import toast from 'react-hot-toast';

export const QuizManager: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'drafts' | 'published' | 'completed'>('drafts');
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchQuizzes = async () => {
    try {
      setLoading(true);
      const data = await quizApi.getDrafts();
      setQuizzes(data);
    } catch (e) {
      toast.error('Failed to load quizzes');
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const handlePublish = async (quizId: string) => {
    try {
      await quizApi.publish(quizId);
      toast.success('Quiz published successfully!');
      fetchQuizzes();
    } catch (e: any) {
      toast.error(e.message || 'Failed to publish quiz');
    }
  };

  const filteredQuizzes = quizzes.filter(q => {
    if (activeTab === 'drafts') return q.status === 'draft';
    if (activeTab === 'published') return q.status === 'published';
    return q.status === 'completed';
  });

  const getDifficultyColor = (diff: string) => {
    if (diff === 'easy') return '#24a148';
    if (diff === 'medium') return '#f1c21b';
    return '#da1e28';
  };

  return (
    <div className="page-container">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 14,
            background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <BookOpen size={24} color="white" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>Quiz Manager</h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>Manage draft, published, and completed classroom quizzes</p>
          </div>
        </div>

        <button
          onClick={() => navigate('/teacher/quiz/create')}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 20px', borderRadius: 10, border: 'none',
            background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
            color: 'white', fontWeight: 600, fontSize: '0.875rem',
            cursor: 'pointer', boxShadow: '0 4px 12px rgba(15, 98, 254, 0.25)',
          }}
        >
          <Plus size={16} /> Create Quiz
        </button>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex', borderBottom: '1px solid var(--border-color)',
        marginBottom: 24, gap: 24,
      }}>
        {(['drafts', 'published', 'completed'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '12px 4px', border: 'none', background: 'transparent',
              color: activeTab === tab ? '#78a9ff' : 'var(--text-secondary)',
              fontSize: '0.9375rem', fontWeight: 600, cursor: 'pointer',
              borderBottom: activeTab === tab ? '2px solid #78a9ff' : '2px solid transparent',
              textTransform: 'capitalize', transition: 'all 200ms ease',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading quizzes...</div>
      ) : filteredQuizzes.length === 0 ? (
        <div className="card" style={{ padding: '60px 20px', textAlign: 'center', background: 'var(--bg-card)' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: 12, opacity: 0.6 }}>📝</div>
          <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px' }}>No quizzes found</h3>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0 }}>Create a manual or AI generated quiz to get started</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {filteredQuizzes.map((quiz, i) => (
            <motion.div
              key={quiz.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="card"
              style={{
                background: 'var(--bg-card)', border: '1px solid var(--border-color)',
                borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <span style={{
                    fontSize: '0.6875rem', fontWeight: 600, textTransform: 'uppercase',
                    padding: '3px 8px', borderRadius: 4, letterSpacing: '0.05em',
                    background: `${getDifficultyColor(quiz.difficulty)}15`,
                    color: getDifficultyColor(quiz.difficulty),
                  }}>
                    {quiz.difficulty}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={12} /> {quiz.duration} mins
                  </span>
                </div>

                <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px' }}>{quiz.title}</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0 0 16px', display: 'flex', alignItems: 'center', gap: 6 }}>
                  Topic: <strong style={{ color: 'var(--text-primary)' }}>{quiz.topic}</strong>
                </p>
                <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
                  Contains {quiz.questionCount} {quiz.questionCount === 1 ? 'question' : 'questions'} ({quiz.source === 'ai' ? 'AI generated' : 'Manual'})
                </div>
              </div>

              <div style={{
                display: 'flex', gap: 12, borderTop: '1px solid var(--border-color)',
                paddingTop: 16, marginTop: 'auto',
              }}>
                {quiz.status === 'draft' && (
                  <>
                    <button
                      onClick={() => navigate(`/teacher/quiz/${quiz.id}/edit`)}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        padding: '8px 14px', borderRadius: 8, border: '1px solid var(--border-color)',
                        background: 'transparent', color: 'var(--text-primary)', fontSize: '0.8125rem',
                        fontWeight: 600, cursor: 'pointer', transition: 'all 200ms',
                      }}
                    >
                      <Edit2 size={14} /> Edit
                    </button>
                    <button
                      onClick={() => handlePublish(quiz.id)}
                      style={{
                        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        padding: '8px 14px', borderRadius: 8, border: 'none',
                        background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', color: 'white',
                        fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', transition: 'all 200ms',
                      }}
                    >
                      <Play size={14} /> Publish
                    </button>
                  </>
                )}

                {(quiz.status === 'published' || quiz.status === 'completed') && (
                  <button
                    onClick={() => navigate(`/teacher/quiz/${quiz.id}/analytics`)}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                      padding: '10px 14px', borderRadius: 8, border: '1px solid #78a9ff',
                      background: 'rgba(120, 169, 255, 0.05)', color: '#78a9ff', fontSize: '0.875rem',
                      fontWeight: 600, cursor: 'pointer', transition: 'all 200ms',
                    }}
                  >
                    <BarChart2 size={16} /> View Analytics
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
export default QuizManager;
