import { useState } from 'react';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import {
  LayoutDashboard, Radio, History, BarChart3, FileText,
  User, Settings, LogOut, Sun, Moon, Menu, X, GraduationCap, ChevronLeft,
  Upload, FileQuestion, BookOpen
} from 'lucide-react';

export default function StudentSidebar() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const studentName = localStorage.getItem('studentName') || 'Student';
  const studentRoll = localStorage.getItem('studentRoll') || 'Roll No';

  const studentItems = [
    { to: `/student/live/${sessionId}`, icon: Radio, label: 'Live Feedback' },
    { to: `/student/materials/${sessionId}`, icon: BookOpen, label: 'Materials' },
  ];

  const handleExit = () => {
    navigate('/join');
  };

  const navLinkStyle = (isActive: boolean) => ({
    display: 'flex', alignItems: 'center', gap: 12,
    padding: collapsed ? '10px 12px' : '10px 14px',
    borderRadius: 8, textDecoration: 'none',
    background: isActive ? 'rgba(15, 98, 254, 0.15)' : 'transparent',
    color: isActive ? '#78a9ff' : '#8b949e',
    fontWeight: isActive ? 600 : 400,
    fontSize: '0.875rem',
    transition: 'all 150ms ease',
    justifyContent: collapsed ? 'center' : 'flex-start',
  } as const);

  const sidebarContent = (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100%',
      background: theme === 'dark' ? '#010409' : '#161616',
      color: '#e6edf3',
    }}>
      <div style={{
        padding: collapsed ? '20px 12px' : '20px 20px',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{
          width: 38, height: 38, borderRadius: 10,
          background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0,
        }}>
          <GraduationCap size={20} color="white" />
        </div>
        {!collapsed && (
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '1rem', letterSpacing: '-0.01em', color: '#fff' }}>ClassPulse</div>
            <div style={{ fontSize: '0.7rem', color: '#8b949e', letterSpacing: '0.06em' }}>Student Hub</div>
          </div>
        )}
      </div>

      <nav style={{ flex: 1, padding: '8px 8px', display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto' }}>
        {studentItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            style={({ isActive }) => navLinkStyle(isActive)}
          >
            <item.icon size={20} />
            {!collapsed && item.label}
          </NavLink>
        ))}
      </nav>

      <div style={{ padding: '12px 8px', borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {!collapsed && (
          <div style={{ padding: '8px 14px', marginBottom: 8 }}>
            <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#e6edf3' }}>{studentName}</div>
            <div style={{ fontSize: '0.7rem', color: '#6e7681', marginTop: 2 }}>{studentRoll}</div>
          </div>
        )}
        <button onClick={toggleTheme} style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: collapsed ? '10px 12px' : '10px 14px',
          borderRadius: 8, background: 'transparent', color: '#8b949e',
          fontSize: '0.875rem', cursor: 'pointer', border: 'none', width: '100%',
          justifyContent: collapsed ? 'center' : 'flex-start', transition: 'color 150ms',
        }}>
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          {!collapsed && (theme === 'dark' ? 'Light Mode' : 'Dark Mode')}
        </button>
        <button onClick={handleExit} style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: collapsed ? '10px 12px' : '10px 14px',
          borderRadius: 8, background: 'transparent', color: '#ff8389',
          fontSize: '0.875rem', cursor: 'pointer', border: 'none', width: '100%',
          justifyContent: collapsed ? 'center' : 'flex-start', transition: 'color 150ms',
        }}>
          <LogOut size={20} />
          {!collapsed && 'Exit Class'}
        </button>
      </div>

      <button onClick={() => setCollapsed(!collapsed)} style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 8, margin: '8px 8px 16px', borderRadius: 8,
        background: 'rgba(255,255,255,0.05)', color: '#8b949e',
        border: 'none', cursor: 'pointer',
      }} className="collapse-btn-desktop">
        <ChevronLeft size={18} style={{ transform: collapsed ? 'rotate(180deg)' : 'none', transition: 'transform 200ms' }} />
      </button>
    </div>
  );

  return (
    <>
      <button onClick={() => setMobileOpen(true)} style={{
        position: 'fixed', top: 16, left: 16, zIndex: 1001,
        width: 44, height: 44, borderRadius: 10,
        background: 'var(--blue-60)', color: '#fff',
        display: 'none', alignItems: 'center', justifyContent: 'center',
        border: 'none', cursor: 'pointer', boxShadow: 'var(--shadow-lg)',
      }} className="mobile-menu-btn">
        <Menu size={20} />
      </button>

      {mobileOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1001 }}
          onClick={() => setMobileOpen(false)} className="mobile-overlay" />
      )}

      <aside style={{
        width: collapsed ? 72 : 260, flexShrink: 0, height: '100vh',
        position: 'sticky', top: 0, transition: 'width 250ms ease',
        zIndex: 1002, overflow: 'hidden',
      }} className={`sidebar-desktop ${mobileOpen ? 'sidebar-mobile-open' : ''}`}>
        {mobileOpen && (
          <button onClick={() => setMobileOpen(false)} style={{
            position: 'absolute', top: 16, right: 16, zIndex: 10,
            background: 'transparent', border: 'none', color: '#8b949e', cursor: 'pointer',
          }}>
            <X size={20} />
          </button>
        )}
        {sidebarContent}
      </aside>

      <style>{`
        @media (max-width: 768px) {
          .mobile-menu-btn { display: flex !important; }
          .sidebar-desktop { position: fixed !important; left: -280px; width: 260px !important; transition: left 250ms ease; }
          .sidebar-mobile-open { left: 0 !important; }
          .collapse-btn-desktop { display: none !important; }
        }
      `}</style>
    </>
  );
}
