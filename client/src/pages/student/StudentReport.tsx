import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { aiApi } from '../../services/api';
import { StudentReport } from '../../types';
import { BookOpen, FileText, Brain, Link2, CheckCircle } from 'lucide-react';
import StudentHeader from '../../components/layout/StudentHeader';

export default function StudentReportPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<StudentReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (!sessionId) return;
    aiApi.getStudentReport(sessionId).then(setReport).catch(console.error).finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="animate-spin" style={{ width: 40, height: 40, border: '3px solid var(--border-color)', borderTopColor: 'var(--blue-60)', borderRadius: '50%' }} />
      </div>
    );
  }

  if (!report) return <div className="page-container"><p>Report not available</p></div>;

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', width: '100%' }}>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, margin: '0 auto 12px', background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={28} color="white" />
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Your Lecture Report</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>Personalized for your learning</p>
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <BookOpen size={18} color="var(--blue-60)" />
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>Lecture Summary</h2>
            </div>
            <p style={{ fontSize: '0.9375rem', lineHeight: 1.7 }}>{report.lectureSummary}</p>
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Brain size={18} color="#8a3ffc" />
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>AI Explanation</h2>
            </div>
            <p style={{ fontSize: '0.9375rem', lineHeight: 1.7 }}>{report.aiExplanation}</p>
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle size={18} color="#24a148" />
                <h2 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>Quiz</h2>
              </div>
              {!showResults && Object.keys(selectedAnswers).length === report.quiz.length && (
                <button onClick={() => setShowResults(true)} className="btn btn-primary" style={{ fontSize: '0.8125rem' }}>
                  Check Answers
                </button>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {report.quiz.map((q, qi) => (
                <div key={qi} style={{ padding: 16, background: 'var(--bg-secondary)', borderRadius: 12 }}>
                  <div style={{ fontWeight: 600, marginBottom: 10 }}>{qi + 1}. {q.question}</div>
                  {q.options.filter(o => o).map((opt, oi) => {
                    const selected = selectedAnswers[qi] === oi;
                    const correct = showResults && oi === q.correctAnswer;
                    const wrong = showResults && selected && oi !== q.correctAnswer;
                    return (
                      <button key={oi} onClick={() => !showResults && setSelectedAnswers(prev => ({ ...prev, [qi]: oi }))}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 10, width: '100%',
                          padding: '10px 14px', marginTop: 6, borderRadius: 8, border: 'none',
                          background: correct ? 'rgba(36,161,72,0.1)' : wrong ? 'rgba(218,30,40,0.1)' : selected ? 'rgba(15,98,254,0.1)' : 'var(--bg-primary)',
                          color: correct ? '#24a148' : wrong ? '#da1e28' : 'var(--text-primary)',
                          fontWeight: selected ? 600 : 400, cursor: showResults ? 'default' : 'pointer',
                          fontSize: '0.9375rem',
                          transition: 'all 150ms',
                        }}>
                        <span style={{ width: 24, height: 24, borderRadius: '50%', border: `2px solid ${selected ? 'var(--blue-60)' : 'var(--border-color)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '0.75rem', background: selected ? 'var(--blue-60)' : 'transparent', color: selected ? '#fff' : 'var(--text-secondary)' }}>
                          {String.fromCharCode(65 + oi)}
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                  {showResults && <p style={{ marginTop: 8, fontSize: '0.8125rem', color: '#24a148', fontStyle: 'italic' }}>💡 {q.explanation}</p>}
                </div>
              ))}
            </div>
            {showResults && (
              <div style={{ marginTop: 16, padding: 14, background: 'rgba(15,98,254,0.08)', borderRadius: 10, textAlign: 'center' }}>
                <span style={{ fontWeight: 600, fontSize: '1.125rem' }}>
                  Score: {Object.entries(selectedAnswers).filter(([qi, ai]) => report.quiz[parseInt(qi)].correctAnswer === ai).length} / {report.quiz.length}
                </span>
              </div>
            )}
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <Link2 size={18} color="#f1c21b" />
              <h2 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>Recommended Resources</h2>
            </div>
            <ul style={{ paddingLeft: 20 }}>
              {report.recommendedResources.map((r, i) => <li key={i} style={{ fontSize: '0.9375rem', marginBottom: 6, lineHeight: 1.5 }}>{r}</li>)}
            </ul>
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, marginBottom: 12 }}>📝 Revision Notes</h2>
            <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.9375rem', lineHeight: 1.8 }}
              dangerouslySetInnerHTML={{ __html: report.revisionNotes.replace(/# (.*)/g, '<h2 style="font-size:1.25rem;font-weight:700;margin:16px 0 8px">$1</h2>').replace(/## (.*)/g, '<h3 style="font-size:1.0625rem;font-weight:600;margin:12px 0 6px">$1</h3>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/- (.*)/g, '<div style="padding-left:16px;margin:4px 0">• $1</div>') }} />
          </div>

          <div style={{ textAlign: 'center', marginTop: 24 }}>
            <button onClick={() => navigate('/join')} className="btn btn-primary" style={{ background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)' }}>
              Join Another Class
            </button>
          </div>
        </motion.div>
      </div>
  );
}
