import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { classApi } from '../../services/api';
import { BookOpen, FileText, Hash, Users, Clock, AlignLeft, Timer } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CreateLecture() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    subject: '', topic: '', semester: 3, section: 'A',
    duration: 60, description: '', attendanceWindow: 10,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const session = await classApi.create(form);
      toast.success('Class created successfully!');
      navigate(`/teacher/class/${session.id}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to create class');
    } finally {
      setLoading(false);
    }
  };

  const updateForm = (key: string, value: any) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="page-container" style={{ maxWidth: 720 }}>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 8 }}>Create New Lecture</h1>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>Set up a new class session for your students</p>

        <form onSubmit={handleSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: 32 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
            <div className="input-group">
              <label><BookOpen size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />Subject</label>
              <input className="input-field" value={form.subject} onChange={e => updateForm('subject', e.target.value)}
                placeholder="e.g. Data Structures" required />
            </div>
            <div className="input-group">
              <label><FileText size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />Topic</label>
              <input className="input-field" value={form.topic} onChange={e => updateForm('topic', e.target.value)}
                placeholder="e.g. Recursion" required />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 20 }}>
            <div className="input-group">
              <label><Hash size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />Semester</label>
              <select className="input-field" value={form.semester} onChange={e => updateForm('semester', parseInt(e.target.value))}
                style={{ background: '#161b22', color: '#e6edf3' }}>
                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s} style={{ backgroundColor: '#161b22', color: '#e6edf3' }}>Semester {s}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label><Users size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />Section</label>
              <select className="input-field" value={form.section} onChange={e => updateForm('section', e.target.value)}
                style={{ background: '#161b22', color: '#e6edf3' }}>
                {['A','B','C','D','E'].map(s => <option key={s} value={s} style={{ backgroundColor: '#161b22', color: '#e6edf3' }}>Section {s}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label><Clock size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />Duration (min)</label>
              <input className="input-field" type="number" min={5} max={300} value={form.duration}
                onChange={e => updateForm('duration', parseInt(e.target.value))} required />
            </div>
            <div className="input-group">
              <label><Timer size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />Attendance Window (min)</label>
              <input className="input-field" type="number" min={1} max={60} value={form.attendanceWindow}
                onChange={e => updateForm('attendanceWindow', parseInt(e.target.value))} required />
            </div>
          </div>

          <div className="input-group">
            <label><AlignLeft size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />Description (optional)</label>
            <textarea className="input-field" rows={3} value={form.description}
              onChange={e => updateForm('description', e.target.value)}
              placeholder="Brief description of the lecture..." style={{ resize: 'vertical' }} />
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              type="submit" className="btn btn-primary btn-lg" disabled={loading}
              style={{ background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', minWidth: 180 }}>
              {loading ? 'Creating...' : 'Create Class'}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
