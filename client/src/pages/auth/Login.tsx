import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { GraduationCap, Mail, Lock, User, Building2, BookOpen, Eye, EyeOff } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [subjects, setSubjects] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isRegister) {
        await register({
          name,
          email,
          password,
          department,
          subjects: subjects.split(',').map(s => s.trim()).filter(Boolean),
        });
      } else {
        await login(email, password);
      }
      navigate('/teacher/dashboard');
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #0d1117 0%, #161b22 50%, #0d1117 100%)',
      padding: 20, position: 'relative', overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', width: 600, height: 600, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(15,98,254,0.08) 0%, transparent 70%)',
        top: '-200px', right: '-200px',
      }} />
      <div style={{
        position: 'absolute', width: 400, height: 400, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(138,63,252,0.06) 0%, transparent 70%)',
        bottom: '-100px', left: '-100px',
      }} />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        style={{
          background: 'rgba(22, 27, 34, 0.9)', backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20,
          padding: '48px 40px', maxWidth: 440, width: '100%',
          boxShadow: '0 32px 64px rgba(0,0,0,0.4)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16, margin: '0 auto 16px',
            background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <GraduationCap size={28} color="white" />
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#e6edf3', margin: 0 }}>
            {isRegister ? 'Create Account' : 'Welcome Back'}
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#8b949e', marginTop: 8 }}>
            {isRegister ? 'Register as a teacher to get started' : 'Sign in to ClassPulse AI'}
          </p>
        </div>

        {error && (
          <div style={{
            padding: '10px 14px', borderRadius: 8, marginBottom: 20,
            background: 'rgba(255,131,137,0.1)', border: '1px solid rgba(255,131,137,0.2)',
            color: '#ff8389', fontSize: '0.8125rem',
          }}>{error}</div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {isRegister && (
            <>
              <div className="input-group">
                <label style={{ color: '#8b949e' }}>Full Name</label>
                <div style={{ position: 'relative' }}>
                  <User size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6e7681' }} />
                  <input className="input-field" value={name} onChange={e => setName(e.target.value)}
                    placeholder="Dr. John Smith" required
                    style={{ paddingLeft: 40, background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.1)', color: '#e6edf3', width: '100%' }} />
                </div>
              </div>
              <div className="input-group">
                <label style={{ color: '#8b949e' }}>Department</label>
                <div style={{ position: 'relative' }}>
                  <Building2 size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6e7681' }} />
                  <input className="input-field" value={department} onChange={e => setDepartment(e.target.value)}
                    placeholder="Computer Science" required
                    style={{ paddingLeft: 40, background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.1)', color: '#e6edf3', width: '100%' }} />
                </div>
              </div>
              <div className="input-group">
                <label style={{ color: '#8b949e' }}>Subjects (comma-separated)</label>
                <div style={{ position: 'relative' }}>
                  <BookOpen size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6e7681' }} />
                  <input className="input-field" value={subjects} onChange={e => setSubjects(e.target.value)}
                    placeholder="Data Structures, Algorithms" required
                    style={{ paddingLeft: 40, background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.1)', color: '#e6edf3', width: '100%' }} />
                </div>
              </div>
            </>
          )}

          <div className="input-group">
            <label style={{ color: '#8b949e' }}>Email</label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6e7681' }} />
              <input className="input-field" type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="teacher@university.edu" required
                style={{ paddingLeft: 40, background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.1)', color: '#e6edf3', width: '100%' }} />
            </div>
          </div>

          <div className="input-group">
            <label style={{ color: '#8b949e' }}>Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6e7681' }} />
              <input className="input-field" type={showPassword ? 'text' : 'password'} value={password}
                onChange={e => setPassword(e.target.value)} placeholder="••••••••" required minLength={6}
                style={{ paddingLeft: 40, paddingRight: 40, background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.1)', color: '#e6edf3', width: '100%' }} />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#6e7681', cursor: 'pointer' }}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            type="submit"
            disabled={loading}
            style={{
              background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
              color: '#fff', padding: '14px 24px', borderRadius: 10,
              fontWeight: 600, fontSize: '0.9375rem', border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1, marginTop: 8,
              transition: 'opacity 150ms',
            }}
          >
            {loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
          </motion.button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 24 }}>
          <p style={{ fontSize: '0.8125rem', color: '#8b949e' }}>
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button onClick={() => { setIsRegister(!isRegister); setError(''); }}
              style={{ background: 'none', border: 'none', color: '#78a9ff', cursor: 'pointer', fontWeight: 500, fontSize: '0.8125rem' }}>
              {isRegister ? 'Sign In' : 'Register'}
            </button>
          </p>
        </div>

        <div style={{ textAlign: 'center', marginTop: 20, paddingTop: 20, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <Link to="/join" style={{ fontSize: '0.8125rem', color: '#8b949e', textDecoration: 'none' }}>
            🎓 Are you a student? <span style={{ color: '#78a9ff', fontWeight: 500 }}>Join a class</span>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
