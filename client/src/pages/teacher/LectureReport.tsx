import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { aiApi } from '../../services/api';
import { LectureReport } from '../../types';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend,
} from 'chart.js';
import {
  FileText, ArrowLeft, Users, TrendingUp, MessageCircle,
  BookOpen, Lightbulb, CheckCircle, AlertCircle, Download,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

export default function LectureReportPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [report, setReport] = useState<LectureReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (!sessionId) return;
    aiApi.getReport(sessionId)
      .then(setReport)
      .catch(() => {
        setGenerating(true);
        aiApi.generateReport(sessionId).then(setReport).catch(console.error).finally(() => setGenerating(false));
      })
      .finally(() => setLoading(false));
  }, [sessionId]);

  const downloadPDF = () => {
    if (!report) return;

    const doc = new jsPDF();

    // Header Band
    doc.setFillColor(15, 98, 254); // IBM Blue
    doc.rect(0, 0, 210, 40, 'F');

    // Title text inside header
    doc.setTextColor(255, 255, 255);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('ClassPulse AI - Lecture Report', 14, 23);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Generated on ${new Date(report.createdAt).toLocaleDateString()}`, 14, 31);

    // Section: Class Info
    doc.setTextColor(22, 22, 22);
    doc.setFontSize(14);
    doc.setFont('Helvetica', 'bold');
    doc.text('Lecture Metadata', 14, 52);

    doc.setFontSize(10);
    doc.setFont('Helvetica', 'normal');
    
    // Parse subject and topic safely from summary if possible
    const subjectMatch = report.summary.match(/\*\*Subject:\*\*\s*(.*)/);
    const topicMatch = report.summary.match(/## Lecture Summary:\s*(.*)/);
    
    doc.text([
      `Subject: ${subjectMatch ? subjectMatch[1] : 'Live Lecture'}`,
      `Topic: ${topicMatch ? topicMatch[1] : 'Lecture Topic'}`,
      `Participation Rate: ${report.participationRate}%`,
      `Overall Understanding Score: ${report.understandingTrend.length > 0 ? report.understandingTrend[report.understandingTrend.length - 1] : 0}%`,
    ], 14, 60);

    // Section: Attendance Summary
    doc.setFontSize(14);
    doc.setFont('Helvetica', 'bold');
    doc.text('Attendance Summary', 14, 85);

    autoTable(doc, {
      startY: 90,
      head: [['Metric', 'Value']],
      body: [
        ['Total Students Registered', String(report.attendanceSummary.total)],
        ['Present', String(report.attendanceSummary.present)],
        ['Late', String(report.attendanceSummary.late)],
        ['Absent', String(report.attendanceSummary.absent)],
      ],
      theme: 'grid',
      headStyles: { fillColor: [15, 98, 254] },
    });

    // Section: AI Teaching Summary
    let currentY = (doc as any).lastAutoTable.finalY + 15;
    doc.setFontSize(14);
    doc.setFont('Helvetica', 'bold');
    doc.text('AI Lecture Analysis', 14, currentY);

    doc.setFontSize(10);
    doc.setFont('Helvetica', 'normal');
    const summaryText = report.summary
      .replace(/##\s.*/g, '')
      .replace(/\*\*/g, '')
      .trim();
    const splitSummary = doc.splitTextToSize(summaryText, 182);
    
    let summaryY = currentY + 6;
    for (const line of splitSummary) {
      if (summaryY > 280) {
        doc.addPage();
        summaryY = 15;
      }
      doc.text(line, 14, summaryY);
      summaryY += 5;
    }

    // Add a new page for Recommendations & Quiz
    doc.addPage();
    doc.setFillColor(138, 63, 252); // IBM Purple
    doc.rect(0, 0, 210, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Teaching Recommendations & Assessments', 14, 10);

    doc.setTextColor(22, 22, 22);
    doc.setFontSize(14);
    doc.setFont('Helvetica', 'bold');
    doc.text('AI Teaching Recommendations', 14, 25);

    doc.setFontSize(10);
    doc.setFont('Helvetica', 'normal');
    let recY = 32;
    report.recommendations.forEach((rec, index) => {
      const splitRec = doc.splitTextToSize(`${index + 1}. ${rec}`, 182);
      for (const line of splitRec) {
        if (recY > 280) {
          doc.addPage();
          recY = 15;
        }
        doc.text(line, 14, recY);
        recY += 5;
      }
    });

    // Section: Quiz Questions
    currentY = recY + 10;
    doc.setFontSize(14);
    doc.setFont('Helvetica', 'bold');
    doc.text('Generated Quiz Questions', 14, currentY);

    const quizRows = report.quiz.map((q, idx) => {
      const optionsStr = q.options.filter(o => o).map((o, oidx) => `${String.fromCharCode(65 + oidx)}) ${o}`).join('\n');
      return [
        `${idx + 1}. ${q.question}`,
        optionsStr,
        `${String.fromCharCode(65 + q.correctAnswer)}\n\nExplanation: ${q.explanation}`
      ];
    });

    autoTable(doc, {
      startY: currentY + 5,
      head: [['Question', 'Options', 'Correct Answer & Explanation']],
      body: quizRows,
      theme: 'striped',
      headStyles: { fillColor: [138, 63, 252] },
      columnStyles: {
        0: { cellWidth: 70 },
        1: { cellWidth: 50 },
        2: { cellWidth: 62 },
      },
    });

    // Revision notes page
    doc.addPage();
    doc.setFillColor(218, 30, 40); // IBM Red
    doc.rect(0, 0, 210, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Revision Guide & Study Material', 14, 10);

    doc.setTextColor(22, 22, 22);
    doc.setFontSize(14);
    doc.setFont('Helvetica', 'bold');
    doc.text('Student Revision Notes', 14, 25);

    doc.setFontSize(10);
    doc.setFont('Helvetica', 'normal');
    const cleanedNotes = report.revisionNotes.replace(/#+\s/g, '').replace(/\*\*/g, '');
    const splitNotes = doc.splitTextToSize(cleanedNotes, 182);
    
    let notesY = 32;
    for (const line of splitNotes) {
      if (notesY > 280) {
        doc.addPage();
        notesY = 15;
      }
      doc.text(line, 14, notesY);
      notesY += 5;
    }

    doc.save(`Lecture_Report_${sessionId}.pdf`);
  };

  if (loading || generating) {
    return (
      <div className="page-container" style={{ textAlign: 'center', paddingTop: 80 }}>
        <div className="animate-spin" style={{ width: 40, height: 40, border: '3px solid var(--border-color)', borderTopColor: 'var(--blue-60)', borderRadius: '50%', margin: '0 auto 16px' }} />
        <p style={{ color: 'var(--text-secondary)' }}>{generating ? 'Generating AI Report...' : 'Loading report...'}</p>
      </div>
    );
  }

  if (!report) return <div className="page-container"><p>Report not found</p></div>;

  const trendData = {
    labels: report.understandingTrend.map((_, i) => `${i + 1}`),
    datasets: [{
      label: 'Understanding Score',
      data: report.understandingTrend,
      borderColor: '#0f62fe',
      backgroundColor: 'rgba(15,98,254,0.1)',
      fill: true,
      tension: 0.4,
    }],
  };

  return (
    <div className="page-container" style={{ maxWidth: 900 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <button onClick={() => navigate(-1)} className="btn btn-secondary" style={{ gap: 6 }}>
          <ArrowLeft size={16} /> Back
        </button>
        <button onClick={downloadPDF} className="btn btn-primary" style={{ gap: 6, background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)' }}>
          <Download size={16} /> Download PDF
        </button>
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="card" style={{ marginBottom: 24, borderLeft: '4px solid var(--blue-60)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <FileText size={24} color="var(--blue-60)" />
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>AI Lecture Report</h1>
          </div>
          <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.9375rem', lineHeight: 1.8 }}
            dangerouslySetInnerHTML={{ __html: report.summary.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/##\s(.*)/g, '<h3 style="margin-top:16px;font-size:1.125rem">$1</h3>').replace(/\n/g, '<br>') }} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 14, marginBottom: 24 }}>
          {[
            { label: 'Total Students', value: report.attendanceSummary.total, icon: Users, color: '#0f62fe' },
            { label: 'Present', value: report.attendanceSummary.present, icon: CheckCircle, color: '#24a148' },
            { label: 'Late', value: report.attendanceSummary.late, icon: AlertCircle, color: '#f1c21b' },
            { label: 'Participation', value: `${report.participationRate}%`, icon: TrendingUp, color: '#8a3ffc' },
          ].map(s => (
            <div key={s.label} className="card" style={{ padding: 16, textAlign: 'center' }}>
              <s.icon size={20} color={s.color} style={{ marginBottom: 6 }} />
              <div style={{ fontSize: '1.375rem', fontWeight: 700 }}>{s.value}</div>
              <div style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)' }}>{s.label}</div>
            </div>
          ))}
        </div>

        {report.understandingTrend.length > 1 && (
          <div className="card" style={{ padding: 20, marginBottom: 24 }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 12 }}>Understanding Trend</h3>
            <div style={{ height: 220 }}>
              <Line data={trendData} options={{ responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } }} />
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: 20, marginBottom: 24 }}>
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <Lightbulb size={18} color="#f1c21b" />
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>Recommendations</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {report.recommendations.map((r, i) => (
                <div key={i} style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 8, fontSize: '0.875rem' }}>{r}</div>
              ))}
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <BookOpen size={18} color="#8a3ffc" />
              <h3 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>Quiz Questions</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {report.quiz.map((q, i) => (
                <div key={i} style={{ padding: 14, background: 'var(--bg-secondary)', borderRadius: 10 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: 8 }}>{i + 1}. {q.question}</div>
                  {q.options.filter(o => o).map((opt, j) => (
                    <div key={j} style={{ padding: '6px 10px', fontSize: '0.8125rem', color: j === q.correctAnswer ? '#24a148' : 'var(--text-secondary)', fontWeight: j === q.correctAnswer ? 600 : 400 }}>
                      {String.fromCharCode(65 + j)}. {opt} {j === q.correctAnswer && ' ✓'}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {report.homeworkSuggestions.length > 0 && (
          <div className="card" style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 14 }}>📝 Homework Suggestions</h3>
            <ul style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {report.homeworkSuggestions.map((h, i) => <li key={i} style={{ fontSize: '0.9375rem' }}>{h}</li>)}
            </ul>
          </div>
        )}
      </motion.div>
    </div>
  );
}
