import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BarChart2, Check, Edit2, AlertCircle, TrendingUp, ThumbsUp, HelpCircle, ArrowLeft, Send } from 'lucide-react';
import { motion } from 'framer-motion';
import { quizApi } from '../../services/api';
import toast from 'react-hot-toast';

export const QuizAnalytics: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [reviewQueue, setReviewQueue] = useState<any[]>([]);

  // Score override state
  const [overrideTarget, setOverrideTarget] = useState<any>(null);
  const [overrideScore, setOverrideScore] = useState<number>(0);
  const [overrideReason, setOverrideReason] = useState<string>('');

  const fetchData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await quizApi.getAnalytics(id);
      setAnalytics(data);

      const queue = await quizApi.getReviewQueue();
      // Filter review queue for this specific quiz
      const filtered = queue.filter((q: any) => q.questionId && data.questionStats.some((qs: any) => qs.questionId === q.questionId));
      setReviewQueue(filtered);
    } catch (e) {
      toast.error('Failed to load quiz analytics');
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleOverrideSubmit = async () => {
    if (!overrideTarget) return;
    try {
      await quizApi.overrideScore(overrideTarget.id, overrideScore, overrideReason);
      toast.success('Evaluation updated successfully!');
      setOverrideTarget(null);
      setOverrideReason('');
      fetchData();
    } catch (e: any) {
      toast.error(e.message || 'Failed to update score');
    }
  };

  if (loading) {
    return <div style={{ padding: '80px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading analytics...</div>;
  }

  if (!analytics) {
    return (
      <div style={{ textAlign: 'center', padding: 40 }}>
        <p>Analytics not found.</p>
        <button onClick={() => navigate('/teacher/quizzes')} className="btn btn-secondary">Back</button>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ maxWidth: 900 }}>
      {/* Back button */}
      <button
        onClick={() => navigate('/teacher/quizzes')}
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: 'none', border: 'none', color: 'var(--text-secondary)',
          cursor: 'pointer', marginBottom: 20, fontSize: '0.875rem', fontWeight: 500,
        }}
      >
        <ArrowLeft size={16} /> Back to Quizzes
      </button>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
        <div style={{
          width: 48, height: 48, borderRadius: 14,
          background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <BarChart2 size={24} color="white" />
        </div>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>Quiz Analytics</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>Class-level performance, AI insights, and evaluation overrides</p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 28 }}>
        {[
          { label: 'Attempts', value: analytics.totalAttempts, color: '#0f62fe' },
          { label: 'Average Score', value: `${analytics.averageScore}%`, color: '#8a3ffc' },
          { label: 'Highest Score', value: `${analytics.highestScore}%`, color: '#24a148' },
          { label: 'Lowest Score', value: `${analytics.lowestScore}%`, color: '#da1e28' },
        ].map((stat, i) => (
          <motion.div
            key={stat.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }} className="card" style={{ padding: 18, textAlign: 'center' }}
          >
            <div style={{ fontSize: '1.75rem', fontWeight: 700, color: stat.color, lineHeight: 1.1 }}>{stat.value}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 6, fontWeight: 500 }}>{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Question Performance List */}
      <div className="card" style={{ padding: 20, marginBottom: 28 }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 16, color: 'var(--text-primary)' }}>Question Breakdown</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {analytics.questionStats.map((stat: any, idx: number) => (
            <div key={stat.questionId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 16, borderBottom: idx < analytics.questionStats.length - 1 ? '1px solid var(--border-color)' : 'none' }}>
              <div style={{ maxWidth: '75%' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  Question {idx + 1} ({stat.questionType})
                </span>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-primary)', margin: 0 }}>{stat.questionText}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{
                  fontSize: '1.125rem', fontWeight: 700,
                  color: stat.percentCorrect >= 70 ? '#24a148' : stat.percentCorrect >= 40 ? '#f1c21b' : '#ff8389',
                }}>
                  {stat.percentCorrect}% correct
                </div>
                {stat.questionType === 'short-answer' && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Avg score: {stat.averageScore} pts
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Teacher Override / Review Queue Panel */}
      {reviewQueue.length > 0 && (
        <div className="card" style={{ padding: 20, border: '1px solid rgba(241,194,27,0.3)', background: 'rgba(241,194,27,0.02)', marginBottom: 28 }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#fddc69', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertCircle size={18} /> Low Confidence AI Evaluations ({reviewQueue.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {reviewQueue.map((item: any) => (
              <div key={item.id} style={{ padding: 16, borderRadius: 10, background: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.8125rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Confidence: <strong style={{ color: '#ff8389' }}>{Math.round(item.confidence * 100)}%</strong></span>
                  <span style={{ color: 'var(--text-secondary)' }}>AI Grade: <strong>{item.score} / {item.maxScore}</strong></span>
                </div>
                <div style={{ fontSize: '0.875rem', color: 'var(--text-primary)', marginBottom: 8 }}>
                  <strong>Feedback:</strong> {item.feedback}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    onClick={() => {
                      setOverrideTarget(item);
                      setOverrideScore(item.score);
                    }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 4,
                      padding: '6px 12px', borderRadius: 6, border: '1px solid #78a9ff',
                      background: 'transparent', color: '#78a9ff', fontSize: '0.75rem',
                      fontWeight: 600, cursor: 'pointer',
                    }}
                  >
                    <Edit2 size={12} /> Override Score
                  </button>
                  <button
                    onClick={async () => {
                      try {
                        await quizApi.overrideScore(item.id, item.score, 'Approved AI evaluation');
                        toast.success('AI Score approved!');
                        fetchData();
                      } catch (err) { toast.error('Failed to approve score'); }
                    }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 4,
                      padding: '6px 12px', borderRadius: 6, border: 'none',
                      background: '#24a148', color: 'white', fontSize: '0.75rem',
                      fontWeight: 600, cursor: 'pointer',
                    }}
                  >
                    <Check size={12} /> Accept AI Score
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Override Dialog Modal */}
      {overrideTarget && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 1000,
        }}>
          <div className="card" style={{ padding: 28, maxWidth: 440, width: '100%', background: '#161b22', border: '1px solid rgba(255,255,255,0.1)' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 16 }}>Override Evaluation Score</h3>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Adjusted Score (Max {overrideTarget.maxScore})</label>
              <input
                type="number" value={overrideScore} onChange={e => setOverrideScore(Math.min(overrideTarget.maxScore, Math.max(0, parseInt(e.target.value) || 0)))}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                }}
              />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Override Reason</label>
              <textarea
                value={overrideReason} onChange={e => setOverrideReason(e.target.value)}
                placeholder="Reason for change..." rows={3}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                  resize: 'none', fontFamily: 'inherit',
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setOverrideTarget(null)}
                style={{
                  padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border-color)',
                  background: 'transparent', color: 'var(--text-secondary)', fontSize: '0.875rem', cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleOverrideSubmit}
                style={{
                  padding: '8px 16px', borderRadius: 8, border: 'none',
                  background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', color: 'white',
                  fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer',
                }}
              >
                Submit Override
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default QuizAnalytics;
