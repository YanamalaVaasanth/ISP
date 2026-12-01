import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { analyticsApi, classApi } from '../../services/api';
import {
  Plus, Users, BookOpen, BarChart3, Radio, Clock, TrendingUp,
  CheckCircle2, AlertCircle, ArrowRight,
} from 'lucide-react';

export default function Dashboard() {
  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    analyticsApi.overview().then(setOverview).catch(console.error).finally(() => setLoading(false));
  }, []);

  const stats = [
    { label: 'Total Classes', value: overview?.totalClasses || 0, icon: BookOpen, color: '#0f62fe', bg: 'rgba(15,98,254,0.1)' },
    { label: 'Total Students', value: overview?.totalStudents || 0, icon: Users, color: '#24a148', bg: 'rgba(36,161,72,0.1)' },
    { label: 'Avg Attendance', value: `${overview?.averageAttendance || 0}%`, icon: CheckCircle2, color: '#8a3ffc', bg: 'rgba(138,63,252,0.1)' },
    { label: 'Avg Understanding', value: `${overview?.averageUnderstanding || 0}%`, icon: TrendingUp, color: '#f1c21b', bg: 'rgba(241,194,27,0.1)' },
  ];

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 20, marginBottom: 32 }}>
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 130, borderRadius: 16 }} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, margin: 0, letterSpacing: '-0.02em' }}>Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9375rem', marginTop: 4 }}>Welcome to ClassPulse AI</p>
        </div>
        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
          onClick={() => navigate('/teacher/create')}
          className="btn btn-primary btn-lg" style={{ gap: 8, background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)' }}>
          <Plus size={20} /> Create Class
        </motion.button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 20, marginBottom: 32 }}>
        {stats.map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }} className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 48, height: 48, borderRadius: 12, background: stat.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <stat.icon size={24} color={stat.color} />
            </div>
            <div>
              <div style={{ fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.1 }}>{stat.value}</div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: 2 }}>{stat.label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>Recent Classes</h2>
            <Link to="/teacher/classes" style={{ fontSize: '0.8125rem', color: 'var(--text-link)', display: 'flex', alignItems: 'center', gap: 4 }}>
              View all <ArrowRight size={14} />
            </Link>
          </div>
          {overview?.recentClasses?.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {overview.recentClasses.map((cls: any) => (
                <Link key={cls.id} to={`/teacher/class/${cls.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '12px 14px', borderRadius: 10, border: '1px solid var(--border-color)',
                    transition: 'background 150ms',
                  }} onMouseOver={e => (e.currentTarget.style.background = 'var(--bg-secondary)')}
                    onMouseOut={e => (e.currentTarget.style.background = 'transparent')}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9375rem' }}>{cls.topic}</div>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{cls.subject} • Sem {cls.semester} Sec {cls.section}</div>
                    </div>
                    <span className={`badge ${cls.status === 'active' ? 'badge-success' : cls.status === 'waiting' ? 'badge-warning' : 'badge-info'}`}>
                      {cls.status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-tertiary)' }}>
              <BookOpen size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
              <p style={{ fontSize: '0.9375rem' }}>No classes yet</p>
              <button onClick={() => navigate('/teacher/create')} className="btn btn-primary" style={{ marginTop: 12 }}>
                <Plus size={16} /> Create Your First Class
              </button>
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="card">
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600, margin: '0 0 20px' }}>Quick Actions</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { label: 'Create New Class', desc: 'Start a new lecture session', icon: Plus, to: '/teacher/create', color: '#0f62fe' },
              { label: 'View Analytics', desc: 'Check teaching insights', icon: BarChart3, to: '/teacher/analytics', color: '#8a3ffc' },
              { label: 'My Classes', desc: 'Browse all your classes', icon: BookOpen, to: '/teacher/classes', color: '#24a148' },
            ].map(action => (
              <Link key={action.to} to={action.to} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  padding: '14px 16px', borderRadius: 10, border: '1px solid var(--border-color)',
                  transition: 'all 150ms', cursor: 'pointer',
                }} onMouseOver={e => { e.currentTarget.style.background = 'var(--bg-secondary)'; e.currentTarget.style.borderColor = action.color; }}
                  onMouseOut={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'var(--border-color)'; }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: `${action.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <action.icon size={20} color={action.color} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9375rem' }}>{action.label}</div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{action.desc}</div>
                  </div>
                  <ArrowRight size={16} style={{ marginLeft: 'auto', color: 'var(--text-tertiary)' }} />
                </div>
              </Link>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
