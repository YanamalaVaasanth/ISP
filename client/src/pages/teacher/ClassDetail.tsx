import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { classApi, attendanceApi, aiApi } from '../../services/api';
import { QRCodeSVG } from 'qrcode.react';
import { useSocket } from '../../contexts/SocketContext';
import {
  Copy, Play, Square, Users, Clock, Download, CheckCircle2,
  AlertCircle, QrCode, ArrowLeft, FileText, Radio,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export default function ClassDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<any>(null);
  const [attendance, setAttendance] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showQR, setShowQR] = useState(false);
  const { joinAsTeacher } = useSocket();

  useEffect(() => {
    if (!id) return;
    Promise.all([
      classApi.get(id),
      attendanceApi.get(id).catch(() => null),
    ]).then(([cls, att]) => {
      setSession(cls);
      if (att) setAttendance(att);
    }).catch(console.error).finally(() => setLoading(false));
  }, [id]);

  const handleStart = async () => {
    if (!id) return;
    try {
      const updated = await classApi.start(id);
      setSession({ ...session, ...updated, status: 'active' });
      joinAsTeacher(id);
      toast.success('Lecture started!');
      navigate(`/teacher/live/${id}`);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleEnd = async () => {
    if (!id) return;
    try {
      await classApi.end(id);
      setSession({ ...session, status: 'ended', endedAt: new Date().toISOString() });
      toast.success('Lecture ended!');
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleExport = async (format: string) => {
    if (!id) return;
    try {
      const response = await attendanceApi.export(id, format);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported as ${format.toUpperCase()}`);
    } catch {
      toast.error('Export failed');
    }
  };

  const handleExportPDF = () => {
    if (!session || !attendance) return;

    const doc = new jsPDF();

    // Header Band
    doc.setFillColor(15, 98, 254); // IBM Blue
    doc.rect(0, 0, 210, 35, 'F');

    // Title text inside header
    doc.setTextColor(255, 255, 255);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('ClassPulse AI - Attendance Report', 14, 20);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Generated on ${new Date().toLocaleDateString()}`, 14, 28);

    // Section: Class Info
    doc.setTextColor(22, 22, 22);
    doc.setFontSize(12);
    doc.setFont('Helvetica', 'bold');
    doc.text('Class Session Details', 14, 45);

    doc.setFontSize(10);
    doc.setFont('Helvetica', 'normal');
    doc.text([
      `Topic: ${session.topic || 'N/A'}`,
      `Subject: ${session.subject || 'N/A'}`,
      `Semester: ${session.semester || 'N/A'}  |  Section: ${session.section || 'N/A'}`,
      `Status: ${session.status || 'N/A'}`,
    ], 14, 52);

    // Summary Stats
    doc.setFontSize(12);
    doc.setFont('Helvetica', 'bold');
    doc.text('Summary Statistics', 14, 80);

    autoTable(doc, {
      startY: 85,
      head: [['Metric', 'Value']],
      body: [
        ['Total Registered Students', String(attendance.summary.total)],
        ['Present Count', String(attendance.summary.present)],
        ['Late Count', String(attendance.summary.late)],
        ['Attendance Percentage', `${attendance.summary.percentage}%`],
      ],
      theme: 'grid',
      headStyles: { fillColor: [15, 98, 254] },
    });

    // Section: Attendance List
    const currentY = (doc as any).lastAutoTable.finalY + 15;
    doc.setFontSize(12);
    doc.setFont('Helvetica', 'bold');
    doc.text('Attendance Register', 14, currentY);

    const records = attendance.records || [];
    const tableRows = records.map((r: any) => [
      r.studentName,
      r.rollNumber,
      r.department,
      new Date(r.joinTime).toLocaleTimeString(),
      r.status.toUpperCase()
    ]);

    autoTable(doc, {
      startY: currentY + 5,
      head: [['Student Name', 'Roll Number', 'Department', 'Join Time', 'Status']],
      body: tableRows,
      theme: 'striped',
      headStyles: { fillColor: [138, 63, 252] }, // Purple
      columnStyles: {
        4: { fontStyle: 'bold' }
      }
    });

    doc.save(`Attendance_${session.classCode}_${session.topic.replace(/\s+/g, '_')}.pdf`);
    toast.success('Exported as PDF');
  };

  const handleExportXLSX = () => {
    if (!session || !attendance) return;
    const records = attendance.records || [];
    
    const rows = records.map((r: any) => ({
      'Student Name': r.studentName,
      'Roll Number': r.rollNumber,
      'Department': r.department,
      'Join Time': new Date(r.joinTime).toLocaleTimeString(),
      'Status': r.status.toUpperCase()
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance');
    XLSX.writeFile(workbook, `Attendance_${session.classCode}_${session.topic.replace(/\s+/g, '_')}.xlsx`);
    toast.success('Exported as Excel');
  };

  const copyCode = () => {
    if (session?.classCode) {
      navigator.clipboard.writeText(session.classCode);
      toast.success('Class code copied!');
    }
  };

  const handleGenerateReport = async () => {
    if (!id) return;
    try {
      toast.loading('Generating AI report...', { id: 'report' });
      await aiApi.generateReport(id);
      toast.success('Report generated!', { id: 'report' });
      navigate(`/teacher/report/${id}`);
    } catch (err: any) {
      toast.error(err.message, { id: 'report' });
    }
  };

  if (loading) return <div className="page-container"><div className="skeleton" style={{ height: 400, borderRadius: 16 }} /></div>;
  if (!session) return <div className="page-container"><p>Class not found</p></div>;

  const joinUrl = `${window.location.origin}/join?code=${session.classCode}`;

  return (
    <div className="page-container" style={{ maxWidth: 900 }}>
      <button onClick={() => navigate(-1)} className="btn btn-secondary" style={{ marginBottom: 20, gap: 6 }}>
        <ArrowLeft size={16} /> Back
      </button>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="card" style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>{session.topic}</h1>
              <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>{session.subject} • Semester {session.semester} • Section {session.section}</p>
              {session.description && <p style={{ color: 'var(--text-secondary)', marginTop: 8, fontSize: '0.875rem' }}>{session.description}</p>}
            </div>
            <span className={`badge ${session.status === 'active' ? 'badge-success' : session.status === 'waiting' ? 'badge-warning' : 'badge-info'}`} style={{ fontSize: '0.875rem', padding: '6px 16px' }}>
              {session.status === 'active' ? '● Live' : session.status === 'waiting' ? '◉ Waiting' : '○ Ended'}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 16, marginTop: 24, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--bg-secondary)', padding: '10px 16px', borderRadius: 10 }}>
              <span style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>Class Code:</span>
              <span style={{ fontSize: '1.25rem', fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: '0.1em' }}>{session.classCode}</span>
              <button onClick={copyCode} className="btn btn-icon" style={{ background: 'transparent' }}><Copy size={16} /></button>
            </div>
            <button onClick={() => setShowQR(!showQR)} className="btn btn-secondary" style={{ gap: 6 }}>
              <QrCode size={16} /> {showQR ? 'Hide' : 'Show'} QR Code
            </button>
          </div>

          {showQR && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} style={{ marginTop: 20, textAlign: 'center' }}>
              <div style={{ display: 'inline-block', padding: 20, background: '#fff', borderRadius: 16 }}>
                <QRCodeSVG value={joinUrl} size={200} level="H" />
              </div>
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginTop: 8 }}>Students scan this to join</p>
            </motion.div>
          )}

          <div style={{ display: 'flex', gap: 12, marginTop: 24, flexWrap: 'wrap' }}>
            {session.status === 'waiting' && (
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={handleStart} className="btn btn-success btn-lg" style={{ gap: 8 }}>
                <Play size={18} /> Start Lecture
              </motion.button>
            )}
            {session.status === 'active' && (
              <>
                <Link to={`/teacher/live/${id}`} className="btn btn-primary btn-lg" style={{ gap: 8, textDecoration: 'none' }}>
                  <Radio size={18} /> Open Live Dashboard
                </Link>
                <button onClick={handleEnd} className="btn btn-danger btn-lg" style={{ gap: 8 }}>
                  <Square size={18} /> End Lecture
                </button>
              </>
            )}
            {session.status === 'ended' && (
              <button onClick={handleGenerateReport} className="btn btn-primary btn-lg" style={{ gap: 8, background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)' }}>
                <FileText size={18} /> Generate AI Report
              </button>
            )}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>Attendance ({attendance?.summary?.total || session.attendance?.length || 0})</h2>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => handleExport('csv')} className="btn btn-sm btn-secondary" style={{ gap: 4 }}>
                <Download size={14} /> CSV
              </button>
              <button onClick={handleExportPDF} className="btn btn-sm btn-secondary" style={{ gap: 4 }}>
                <Download size={14} /> PDF
              </button>
              <button onClick={handleExportXLSX} className="btn btn-sm btn-secondary" style={{ gap: 4 }}>
                <Download size={14} /> Excel
              </button>
            </div>
          </div>

          {attendance?.summary && (
            <div style={{ display: 'flex', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
              <div className="badge badge-success" style={{ padding: '6px 14px', fontSize: '0.8125rem' }}>
                <CheckCircle2 size={14} style={{ marginRight: 4 }} /> Present: {attendance.summary.present}
              </div>
              <div className="badge badge-warning" style={{ padding: '6px 14px', fontSize: '0.8125rem' }}>
                <Clock size={14} style={{ marginRight: 4 }} /> Late: {attendance.summary.late}
              </div>
            </div>
          )}

          {(attendance?.records || session.attendance || []).length > 0 ? (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                    <th style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-secondary)', fontWeight: 600 }}>Name</th>
                    <th style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-secondary)', fontWeight: 600 }}>Roll No</th>
                    <th style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-secondary)', fontWeight: 600 }}>Department</th>
                    <th style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-secondary)', fontWeight: 600 }}>Join Time</th>
                    <th style={{ textAlign: 'left', padding: '10px 12px', color: 'var(--text-secondary)', fontWeight: 600 }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(attendance?.records || session.attendance || []).map((r: any) => (
                    <tr key={r.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '10px 12px', fontWeight: 500 }}>{r.studentName}</td>
                      <td style={{ padding: '10px 12px', fontFamily: "'IBM Plex Mono', monospace" }}>{r.rollNumber}</td>
                      <td style={{ padding: '10px 12px' }}>{r.department}</td>
                      <td style={{ padding: '10px 12px' }}>{new Date(r.joinTime).toLocaleTimeString()}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <span className={`badge ${r.status === 'present' ? 'badge-success' : 'badge-warning'}`}>{r.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-tertiary)' }}>
              <Users size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
              <p>No students have joined yet</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
