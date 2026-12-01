import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { classApi } from '../../services/api';
import { BookOpen, Radio, Clock, Search, Filter } from 'lucide-react';

export default function MyClasses() {
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    classApi.list().then(setClasses).catch(console.error).finally(() => setLoading(false));
  }, []);

  const filtered = classes.filter(c => {
    const matchesSearch = c.topic.toLowerCase().includes(search.toLowerCase()) || c.subject.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 100, borderRadius: 16 }} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 24 }}>My Classes</h1>

      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
          <input className="input-field" placeholder="Search classes..." value={search}
            onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 40, width: '100%' }} />
        </div>
        <select className="input-field" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ minWidth: 140, background: '#161b22', color: '#e6edf3' }}>
          <option value="all" style={{ backgroundColor: '#161b22', color: '#e6edf3' }}>All Status</option>
          <option value="waiting" style={{ backgroundColor: '#161b22', color: '#e6edf3' }}>Waiting</option>
          <option value="active" style={{ backgroundColor: '#161b22', color: '#e6edf3' }}>Active</option>
          <option value="ended" style={{ backgroundColor: '#161b22', color: '#e6edf3' }}>Ended</option>
        </select>
      </div>

      {filtered.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((cls, i) => (
            <motion.div key={cls.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Link to={`/teacher/class/${cls.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, background: cls.status === 'active' ? 'rgba(36,161,72,0.1)' : 'rgba(15,98,254,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {cls.status === 'active' ? <Radio size={20} color="#24a148" /> : <BookOpen size={20} color="#0f62fe" />}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600 }}>{cls.topic}</div>
                      <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>
                        {cls.subject} • Sem {cls.semester} Sec {cls.section} • {cls.duration} min
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)' }}>
                      {new Date(cls.createdAt).toLocaleDateString()}
                    </span>
                    <span className={`badge ${cls.status === 'active' ? 'badge-success' : cls.status === 'waiting' ? 'badge-warning' : 'badge-info'}`}>
                      {cls.status}
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <BookOpen size={48} style={{ color: 'var(--text-tertiary)', opacity: 0.3, marginBottom: 12 }} />
          <p style={{ color: 'var(--text-tertiary)' }}>{search ? 'No matching classes' : 'No classes yet'}</p>
        </div>
      )}
    </div>
  );
}
