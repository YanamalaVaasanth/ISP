import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { User, Mail, Building2, BookOpen, Save, Camera } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Profile() {
  const { teacher, updateProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: teacher?.name || '',
    department: teacher?.department || '',
    subjects: teacher?.subjects?.join(', ') || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProfile({
        name: form.name,
        department: form.department,
        subjects: form.subjects.split(',').map(s => s.trim()).filter(Boolean),
      } as any);
      toast.success('Profile updated!');
      setEditing(false);
    } catch (err: any) {
      toast.error(err.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  if (!teacher) return null;

  return (
    <div className="page-container" style={{ maxWidth: 640 }}>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 24 }}>Profile</h1>

        <div className="card" style={{ padding: 32, textAlign: 'center', marginBottom: 24 }}>
          <div style={{
            width: 80, height: 80, borderRadius: 20, margin: '0 auto 16px',
            background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '2rem', color: '#fff', fontWeight: 700,
          }}>
            {teacher.name.charAt(0).toUpperCase()}
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>{teacher.name}</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>{teacher.email}</p>
          <span className="badge badge-info" style={{ marginTop: 8, display: 'inline-block' }}>{teacher.department}</span>
        </div>

        <div className="card" style={{ padding: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>Personal Information</h3>
            <button onClick={() => setEditing(!editing)} className="btn btn-secondary btn-sm">
              {editing ? 'Cancel' : 'Edit'}
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="input-group">
              <label><User size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Full Name</label>
              {editing ? (
                <input className="input-field" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
              ) : (
                <div style={{ padding: '10px 0', fontSize: '0.9375rem' }}>{teacher.name}</div>
              )}
            </div>
            <div className="input-group">
              <label><Mail size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Email</label>
              <div style={{ padding: '10px 0', fontSize: '0.9375rem', color: 'var(--text-secondary)' }}>{teacher.email}</div>
            </div>
            <div className="input-group">
              <label><Building2 size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Department</label>
              {editing ? (
                <input className="input-field" value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} />
              ) : (
                <div style={{ padding: '10px 0', fontSize: '0.9375rem' }}>{teacher.department}</div>
              )}
            </div>
            <div className="input-group">
              <label><BookOpen size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} /> Subjects</label>
              {editing ? (
                <input className="input-field" value={form.subjects} onChange={e => setForm(p => ({ ...p, subjects: e.target.value }))} placeholder="Comma-separated" />
              ) : (
                <div style={{ padding: '10px 0', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {teacher.subjects.map((s, i) => <span key={i} className="badge badge-info">{s}</span>)}
                </div>
              )}
            </div>

            {editing && (
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={handleSave} disabled={saving}
                className="btn btn-primary btn-lg" style={{ alignSelf: 'flex-end', gap: 8, background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)' }}>
                <Save size={18} /> {saving ? 'Saving...' : 'Save Changes'}
              </motion.button>
            )}
          </div>
        </div>

        <div className="card" style={{ padding: 24, marginTop: 24 }}>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)', textAlign: 'center' }}>
            Member since {new Date(teacher.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </motion.div>
    </div>
  );
}
