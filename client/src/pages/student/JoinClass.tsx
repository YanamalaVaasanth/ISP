import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { attendanceApi, classApi } from '../../services/api';
import { useSocket } from '../../contexts/SocketContext';
import { GraduationCap, QrCode, Hash, User, Building2, BookOpen, Layers } from 'lucide-react';
import toast from 'react-hot-toast';
import { Html5QrcodeScanner } from 'html5-qrcode';

export default function JoinClass() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [step, setStep] = useState<'code' | 'info' | 'joined'>('code');
  const [classCode, setClassCode] = useState(searchParams.get('code') || '');
  const [sessionInfo, setSessionInfo] = useState<any>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', rollNumber: '', department: '', semester: 3, section: 'A' });
  const [sessionId, setSessionId] = useState('');
  const { joinAsStudent } = useSocket();

  useEffect(() => {
    if (searchParams.get('code')) {
      handleFindClass(searchParams.get('code')!);
    }
  }, []);

  useEffect(() => {
    if (!showScanner) return;
    const scanner = new Html5QrcodeScanner('qr-reader', { fps: 10, qrbox: 250 }, false);
    scanner.render(
      (text) => {
        scanner.clear();
        setShowScanner(false);
        const url = new URL(text);
        const code = url.searchParams.get('code');
        if (code) {
          setClassCode(code);
          handleFindClass(code);
        }
      },
      () => {}
    );
    return () => { scanner.clear().catch(() => {}); };
  }, [showScanner]);

  const handleFindClass = async (code: string) => {
    setLoading(true);
    try {
      const info = await classApi.findByCode(code);
      setSessionInfo(info);
      setClassCode(code);
      setStep('info');
    } catch (err: any) {
      toast.error(err.message || 'Class not found');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await attendanceApi.join({
        classCode: classCode.toUpperCase(),
        name: form.name,
        rollNumber: form.rollNumber,
        department: form.department,
        semester: form.semester,
        section: form.section,
      });
      setSessionId(result.session.id);
      joinAsStudent(result.session.id);
      toast.success('Joined successfully! Attendance recorded.');
      if (result.session.status === 'active') {
        navigate(`/student/live/${result.session.id}`);
      } else {
        setStep('joined');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to join');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #0d1117 0%, #161b22 50%, #0d1117 100%)', padding: 20,
    }}>
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
        style={{
          background: 'rgba(22, 27, 34, 0.9)', backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20,
          padding: '40px 36px', maxWidth: 480, width: '100%', boxShadow: '0 32px 64px rgba(0,0,0,0.4)',
        }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, margin: '0 auto 16px', background: 'linear-gradient(135deg, #24a148, #0f62fe)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <GraduationCap size={28} color="white" />
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#e6edf3', margin: 0 }}>
            {step === 'code' ? 'Join a Class' : step === 'info' ? 'Enter Your Details' : '✅ You\'re In!'}
          </h1>
        </div>

        {step === 'code' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="input-group">
              <label style={{ color: '#8b949e' }}>Class Code</label>
              <input className="input-field" value={classCode} onChange={e => setClassCode(e.target.value.toUpperCase())}
                placeholder="Enter 6-digit class code" maxLength={6}
                style={{ fontSize: '1.5rem', textAlign: 'center', fontFamily: "'IBM Plex Mono', monospace", letterSpacing: '0.15em', fontWeight: 700, background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.1)', color: '#e6edf3' }} />
            </div>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={() => handleFindClass(classCode)} disabled={classCode.length < 4 || loading}
              style={{ background: 'linear-gradient(135deg, #24a148, #0f62fe)', color: '#fff', padding: '14px', borderRadius: 10, fontWeight: 600, border: 'none', cursor: 'pointer', opacity: classCode.length < 4 ? 0.5 : 1 }}>
              {loading ? 'Finding class...' : 'Find Class'}
            </motion.button>
            <div style={{ textAlign: 'center', color: '#6e7681', fontSize: '0.8125rem' }}>or</div>
            <button onClick={() => setShowScanner(!showScanner)}
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#8b949e', padding: '14px', borderRadius: 10, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <QrCode size={18} /> Scan QR Code
            </button>
            {showScanner && <div id="qr-reader" style={{ marginTop: 8 }} />}
          </div>
        )}

        {step === 'info' && sessionInfo && (
          <form onSubmit={handleJoin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ background: 'rgba(15,98,254,0.08)', border: '1px solid rgba(15,98,254,0.2)', borderRadius: 10, padding: 14, marginBottom: 4 }}>
              <div style={{ fontWeight: 600, color: '#78a9ff' }}>{sessionInfo.topic}</div>
              <div style={{ fontSize: '0.8125rem', color: '#8b949e' }}>{sessionInfo.subject} • Sem {sessionInfo.semester} Sec {sessionInfo.section}</div>
            </div>
            {[
              { key: 'name', label: 'Full Name', icon: User, placeholder: 'Your full name' },
              { key: 'rollNumber', label: 'Roll Number', icon: Hash, placeholder: 'e.g. CS2101' },
              { key: 'department', label: 'Department', icon: Building2, placeholder: 'e.g. Computer Science' },
            ].map(field => (
              <div className="input-group" key={field.key}>
                <label style={{ color: '#8b949e' }}>{field.label}</label>
                <input className="input-field" value={(form as any)[field.key]}
                  onChange={e => setForm(prev => ({ ...prev, [field.key]: e.target.value }))}
                  placeholder={field.placeholder} required
                  style={{ background: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.1)', color: '#e6edf3' }} />
              </div>
            ))}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="input-group">
                <label style={{ color: '#8b949e' }}>Semester</label>
                <select className="input-field" value={form.semester} onChange={e => setForm(prev => ({ ...prev, semester: parseInt(e.target.value) }))}
                  style={{ background: '#161b22', borderColor: 'rgba(255,255,255,0.1)', color: '#e6edf3' }}>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s} style={{ backgroundColor: '#161b22', color: '#e6edf3' }}>Sem {s}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label style={{ color: '#8b949e' }}>Section</label>
                <select className="input-field" value={form.section} onChange={e => setForm(prev => ({ ...prev, section: e.target.value }))}
                  style={{ background: '#161b22', borderColor: 'rgba(255,255,255,0.1)', color: '#e6edf3' }}>
                  {['A','B','C','D','E'].map(s => <option key={s} value={s} style={{ backgroundColor: '#161b22', color: '#e6edf3' }}>Sec {s}</option>)}
                </select>
              </div>
            </div>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" disabled={loading}
              style={{ background: 'linear-gradient(135deg, #24a148, #0f62fe)', color: '#fff', padding: '14px', borderRadius: 10, fontWeight: 600, border: 'none', cursor: 'pointer', marginTop: 8 }}>
              {loading ? 'Joining...' : 'Join Class & Mark Attendance'}
            </motion.button>
          </form>
        )}

        {step === 'joined' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: 16 }}>🎉</div>
            <p style={{ color: '#a7f0ba', fontSize: '1rem', marginBottom: 8 }}>Your attendance has been recorded!</p>
            <p style={{ color: '#8b949e', fontSize: '0.875rem', marginBottom: 24 }}>The lecture hasn't started yet. You'll be redirected when it begins.</p>
            <button onClick={() => navigate(`/student/live/${sessionId}`)}
              style={{ background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', color: '#fff', padding: '12px 24px', borderRadius: 10, fontWeight: 600, border: 'none', cursor: 'pointer' }}>
              Go to Lecture Room
            </button>
          </div>
        )}

        {step !== 'joined' && (
          <div style={{ textAlign: 'center', marginTop: 24, paddingTop: 20, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <a href="/login" style={{ fontSize: '0.8125rem', color: '#8b949e' }}>
              👩‍🏫 Are you a teacher? <span style={{ color: '#78a9ff', fontWeight: 500 }}>Sign in here</span>
            </a>
          </div>
        )}
      </motion.div>
    </div>
  );
}
