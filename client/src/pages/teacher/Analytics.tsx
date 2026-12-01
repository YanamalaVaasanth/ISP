import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { analyticsApi } from '../../services/api';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale,
  LinearScale, PointElement, LineElement, BarElement, Filler,
} from 'chart.js';
import { TrendingUp, Users, BookOpen, BarChart3 } from 'lucide-react';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Filler);

export default function Analytics() {
  const [overview, setOverview] = useState<any>(null);
  const [attendanceData, setAttendanceData] = useState<any[]>([]);
  const [understandingData, setUnderstandingData] = useState<any[]>([]);
  const [topicsData, setTopicsData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsApi.overview(),
      analyticsApi.attendance(),
      analyticsApi.understanding(),
      analyticsApi.topics(),
    ]).then(([ov, att, und, top]) => {
      setOverview(ov);
      setAttendanceData(att);
      setUnderstandingData(und);
      setTopicsData(top);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const chartOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { labels: { color: 'var(--text-primary)', font: { family: "'IBM Plex Sans'" } } } },
    scales: { x: { ticks: { color: 'var(--text-secondary)' }, grid: { display: false } }, y: { ticks: { color: 'var(--text-secondary)' }, grid: { color: 'rgba(127,127,127,0.1)' } } },
  };

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 300, borderRadius: 16 }} />)}
        </div>
      </div>
    );
  }

  const stats = [
    { label: 'Total Classes', value: overview?.totalClasses || 0, icon: BookOpen, color: '#0f62fe' },
    { label: 'Total Students', value: overview?.totalStudents || 0, icon: Users, color: '#24a148' },
    { label: 'Avg Attendance', value: `${overview?.averageAttendance || 0}%`, icon: TrendingUp, color: '#8a3ffc' },
    { label: 'Avg Understanding', value: `${overview?.averageUnderstanding || 0}%`, icon: BarChart3, color: '#f1c21b' },
  ];

  const attendanceChart = {
    labels: attendanceData.map(d => d.topic?.substring(0, 15) || 'Class'),
    datasets: [{
      label: 'Attendance %',
      data: attendanceData.map(d => d.percentage),
      backgroundColor: '#0f62fe',
      borderRadius: 6,
    }],
  };

  const understandingChart = {
    labels: understandingData.map(d => d.topic?.substring(0, 15) || 'Class'),
    datasets: [
      { label: 'Understand', data: understandingData.map(d => d.understand), borderColor: '#24a148', backgroundColor: 'rgba(36,161,72,0.1)', fill: false, tension: 0.4 },
      { label: 'Need Example', data: understandingData.map(d => d.needExample), borderColor: '#f1c21b', backgroundColor: 'rgba(241,194,27,0.1)', fill: false, tension: 0.4 },
      { label: "Don't Understand", data: understandingData.map(d => d.dontUnderstand), borderColor: '#da1e28', backgroundColor: 'rgba(218,30,40,0.1)', fill: false, tension: 0.4 },
    ],
  };

  const topicDifficultyChart = {
    labels: topicsData.map(t => t.topic?.substring(0, 20) || 'Topic'),
    datasets: [{
      label: 'Avg Score',
      data: topicsData.map(t => t.avgScore),
      backgroundColor: topicsData.map(t => t.avgScore >= 70 ? '#24a148' : t.avgScore >= 40 ? '#f1c21b' : '#da1e28'),
      borderRadius: 6,
    }],
  };

  return (
    <div className="page-container">
      <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 24 }}>Analytics</h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
        {stats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }} className="card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: `${s.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <s.icon size={22} color={s.color} />
            </div>
            <div>
              <div style={{ fontSize: '1.375rem', fontWeight: 700 }}>{s.value}</div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{s.label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: 20 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 16 }}>Attendance by Class</h3>
          <div style={{ height: 280 }}>
            {attendanceData.length > 0 ? <Bar data={attendanceChart} options={chartOpts} /> : <p style={{ color:'var(--text-tertiary)', textAlign:'center', paddingTop:100 }}>No data yet</p>}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 16 }}>Understanding Trends</h3>
          <div style={{ height: 280 }}>
            {understandingData.length > 0 ? <Line data={understandingChart} options={chartOpts} /> : <p style={{ color:'var(--text-tertiary)', textAlign:'center', paddingTop:100 }}>No data yet</p>}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 16 }}>Topic Difficulty</h3>
          <div style={{ height: 280 }}>
            {topicsData.length > 0 ? <Bar data={topicDifficultyChart} options={chartOpts} /> : <p style={{ color:'var(--text-tertiary)', textAlign:'center', paddingTop:100 }}>No data yet</p>}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
