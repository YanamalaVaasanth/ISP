import React from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { Radio, FileText, GraduationCap } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';

export default function StudentHeader() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { theme } = useTheme();
  const studentId = localStorage.getItem('studentId') || 'anonymous-student';

  if (!sessionId) return null;

  const headerBg = theme === 'dark' ? '#010409' : '#161616';
  const borderBottom = '1px solid rgba(255,255,255,0.08)';

  const navLinkStyle = (isActive: boolean) => ({
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 16px',
    borderRadius: 8,
    textDecoration: 'none',
    background: isActive ? 'rgba(120, 169, 255, 0.12)' : 'transparent',
    color: isActive ? '#78a9ff' : 'var(--text-secondary)',
    fontWeight: isActive ? 600 : 500,
    fontSize: '0.875rem',
    transition: 'all 200ms ease',
  } as const);

  return (
    <header style={{
      background: headerBg,
      borderBottom,
      padding: '12px 24px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 1000,
      width: '100%',
    }}>
      {/* Branding */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <GraduationCap size={16} color="white" />
        </div>
        <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: '#fff' }}>
          ClassPulse Student
        </span>
      </div>

      {/* Nav Links */}
      <nav style={{ display: 'flex', gap: 10 }}>
        <NavLink to={`/student/live/${sessionId}`} style={({ isActive }) => navLinkStyle(isActive)}>
          <Radio size={16} />
          <span>Live Class</span>
        </NavLink>

        <NavLink to={`/student/report/${sessionId}?studentId=${studentId}`} style={({ isActive }) => navLinkStyle(isActive)}>
          <FileText size={16} />
          <span>My Report</span>
        </NavLink>
      </nav>
    </header>
  );
}
