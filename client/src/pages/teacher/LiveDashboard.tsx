import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { classApi, aiApi, quizApi } from '../../services/api';
import { useSocket } from '../../contexts/SocketContext';
import {
  Users, Clock, TrendingUp, MessageCircle, Lightbulb, Square,
  CheckCircle, HelpCircle, XCircle, Radio, AlertTriangle, FileText,
  Upload
} from 'lucide-react';
import { ScreenShare } from '../../components/live/ScreenShare';
import { TeacherLiveQuizzes } from '../../components/quiz/TeacherLiveQuizzes';
import { Pie, Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale,
  LinearScale, PointElement, LineElement, BarElement, Filler,
} from 'chart.js';
import toast from 'react-hot-toast';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Filler);

export default function LiveDashboard() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { joinAsTeacher, sessionState, endLecture, lectureEnded, riskUpdate, earlyWarning, interventionActive } = useSocket();
  const [session, setSession] = useState<any>(null);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval>>(undefined);



  useEffect(() => {
    if (!sessionId) return;
    joinAsTeacher(sessionId);
    classApi.get(sessionId).then(setSession).catch(console.error);
  }, [sessionId]);

  useEffect(() => {
    if (!session?.startedAt) return;
    const start = new Date(session.startedAt).getTime();
    timerRef.current = setInterval(() => {
      setElapsed(Math.floor((Date.now() - start) / 1000));
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [session?.startedAt]);

  useEffect(() => {
    if (lectureEnded) {
      clearInterval(timerRef.current);
    }
  }, [lectureEnded]);

  const handleEndLecture = async () => {
    if (!sessionId) return;
    try {
      endLecture(sessionId);
      await classApi.end(sessionId);
      toast.success('Lecture ended!');
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleGenerateReport = async () => {
    if (!sessionId) return;
    toast.loading('Generating AI report...', { id: 'report' });
    try {
      await aiApi.generateReport(sessionId);
      toast.success('Report ready!', { id: 'report' });
      navigate(`/teacher/report/${sessionId}`);
    } catch (err: any) {
      toast.error(err.message, { id: 'report' });
    }
  };

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0 ? `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}` : `${m}:${String(sec).padStart(2,'0')}`;
  };

  const counts = sessionState?.feedbackCounts || { understand: 0, needExample: 0, dontUnderstand: 0 };
  const score = sessionState?.understandingScore ?? 100;
  const label = sessionState?.scoreLabel || 'Excellent';
  const questions = sessionState?.questions || [];
  const recommendations = sessionState?.recommendations || [];
  const timeline = sessionState?.timeline || [];



  const scoreColor = score >= 80 ? '#24a148' : score >= 60 ? '#78a9ff' : score >= 40 ? '#f1c21b' : '#da1e28';

  const pieData = {
    labels: ['Understand', 'Need Example', "Don't Understand"],
    datasets: [{
      data: [counts.understand, counts.needExample, counts.dontUnderstand],
      backgroundColor: ['#24a148', '#f1c21b', '#da1e28'],
      borderWidth: 0,
    }],
  };

  const lineData = {
    labels: timeline.map((_, i) => `${i + 1}`),
    datasets: [{
      label: 'Understanding Score',
      data: timeline.map(t => t.score),
      borderColor: '#0f62fe',
      backgroundColor: 'rgba(15,98,254,0.1)',
      fill: true,
      tension: 0.4,
      pointRadius: 3,
    }],
  };

  const categoryMap: Record<string, number> = {};
  questions.forEach(q => { categoryMap[q.category] = (categoryMap[q.category] || 0) + 1; });

  const barData = {
    labels: Object.keys(categoryMap),
    datasets: [{
      label: 'Questions',
      data: Object.values(categoryMap),
      backgroundColor: '#8a3ffc',
      borderRadius: 6,
    }],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: 'var(--text-primary)', font: { family: "'IBM Plex Sans'" } } } },
    scales: { x: { ticks: { color: 'var(--text-secondary)' }, grid: { display: false } }, y: { ticks: { color: 'var(--text-secondary)' }, grid: { color: 'rgba(127,127,127,0.1)' } } },
  };

  if (lectureEnded) {
    return (
      <div className="page-container" style={{ textAlign: 'center', paddingTop: 80 }}>
        <div style={{ fontSize: '4rem', marginBottom: 16 }}>✅</div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 8 }}>Lecture Ended</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>
          Final score: <strong style={{ color: scoreColor }}>{score}% ({label})</strong>
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button onClick={handleGenerateReport} className="btn btn-primary btn-lg" style={{ gap: 8, background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)' }}>
            <FileText size={18} /> Generate AI Report
          </button>
          <button onClick={() => navigate(`/teacher/class/${sessionId}`)} className="btn btn-secondary btn-lg">
            View Class Details
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <Radio size={20} color="#da1e28" className="animate-pulse" />
            <h1 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Live Dashboard</h1>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            {session?.topic} — {session?.subject}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {sessionId && <ScreenShare sessionId={sessionId} />}
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => navigate(`/teacher/documents/${sessionId}`)} className="btn btn-secondary btn-lg" 
            style={{ gap: 8, display: 'flex', alignItems: 'center' }}>
            <Upload size={18} /> Upload Materials
          </motion.button>
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={handleEndLecture} className="btn btn-danger btn-lg" style={{ gap: 8 }}>
            <Square size={16} /> End Lecture
          </motion.button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Elapsed', value: formatTime(elapsed), icon: Clock, color: '#0f62fe' },
          { label: 'Students', value: sessionState?.connectedStudents || 0, icon: Users, color: '#8a3ffc' },
          { label: 'Score', value: `${score}%`, icon: TrendingUp, color: scoreColor },
          { label: 'Understand', value: counts.understand, icon: CheckCircle, color: '#24a148' },
          { label: 'Need Example', value: counts.needExample, icon: HelpCircle, color: '#f1c21b' },
          { label: "Don't Understand", value: counts.dontUnderstand, icon: XCircle, color: '#da1e28' },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }} className="card" style={{ padding: 16, textAlign: 'center' }}>
            <stat.icon size={22} color={stat.color} style={{ marginBottom: 6 }} />
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: stat.color, lineHeight: 1.1 }}>{stat.value}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 4 }}>{stat.label}</div>
          </motion.div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 20, alignItems: 'start' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
            <div style={{ flex: 1, height: 10, background: 'var(--bg-tertiary)', borderRadius: 5, overflow: 'hidden' }}>
              <motion.div animate={{ width: `${score}%` }} transition={{ duration: 0.5 }}
                style={{ height: '100%', background: `linear-gradient(90deg, ${scoreColor}, ${scoreColor}aa)`, borderRadius: 5 }} />
            </div>
            <span style={{ fontWeight: 700, fontSize: '1rem', color: scoreColor, minWidth: 80, textAlign: 'right' }}>
              {label}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20, marginBottom: 24 }}>
            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: 12 }}>Understanding Distribution</h3>
              <div style={{ height: 220 }}>
                <Pie data={pieData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: 'var(--text-primary)', font: { family: "'IBM Plex Sans'" }, padding: 16 } } } }} />
              </div>
            </div>

            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: 12 }}>Understanding Over Time</h3>
              <div style={{ height: 220 }}>
                {timeline.length > 0 ? <Line data={lineData} options={chartOptions} /> : <p style={{ color: 'var(--text-tertiary)', textAlign: 'center', paddingTop: 80 }}>Waiting for feedback...</p>}
              </div>
            </div>

            {Object.keys(categoryMap).length > 0 && (
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, marginBottom: 12 }}>Question Categories</h3>
                <div style={{ height: 220 }}>
                  <Bar data={barData} options={chartOptions} />
                </div>
              </div>
            )}

            <div className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <MessageCircle size={18} color="#0f62fe" />
                <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, margin: 0 }}>Anonymous Questions ({questions.length})</h3>
              </div>
              <div style={{ maxHeight: 250, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {questions.length > 0 ? questions.slice().reverse().map(q => (
                  <div key={q.id} style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 10, fontSize: '0.875rem' }}>
                    <p style={{ margin: 0 }}>{q.question}</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                      <span className="badge badge-purple" style={{ fontSize: '0.7rem' }}>{q.category}</span>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>{new Date(q.timestamp).toLocaleTimeString()}</span>
                    </div>
                  </div>
                )) : <p style={{ color: 'var(--text-tertiary)', textAlign: 'center', padding: 32 }}>No questions yet</p>}
              </div>
            </div>
          </div>

          {recommendations.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card" style={{ borderLeft: `4px solid ${scoreColor}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Lightbulb size={18} color={scoreColor} />
                <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, margin: 0 }}>AI Teaching Recommendations</h3>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {recommendations.map((rec, i) => (
                  <div key={i} style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 8, fontSize: '0.875rem' }}>
                    {rec.message}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>

        <div>
          <TeacherLiveQuizzes sessionId={sessionId || ''} />
        </div>
      </div>
    </div>
  );
}
