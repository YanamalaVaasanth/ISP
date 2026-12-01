import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { UploadCloud, File, Trash2, CheckCircle, AlertCircle, Loader, FileText, BookOpen, ChevronLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { documentApi } from '../../services/api';
import toast from 'react-hot-toast';

interface Doc {
  id: string;
  name: string;
  size: number;
  status: 'processing' | 'ready' | 'error';
  chunkCount: number;
  sessionId?: string;
}

const DocumentUpload: React.FC = () => {
  const { sessionId: paramSessionId } = useParams<{ sessionId?: string }>();
  const navigate = useNavigate();
  const [sessionId, setSessionId] = useState<string>(paramSessionId || 'general');
  const [documents, setDocuments] = useState<Doc[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const fetchDocuments = useCallback(async () => {
    try {
      const docs = await documentApi.list(sessionId);
      setDocuments(docs);
    } catch (error) {
      console.error('Failed to fetch documents', error);
    }
  }, [sessionId]);

  useEffect(() => { fetchDocuments(); }, [fetchDocuments]);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); };
  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) handleFiles(Array.from(e.dataTransfer.files));
  };
  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) handleFiles(Array.from(e.target.files));
  };

  const handleFiles = async (files: File[]) => {
    const validFormats = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    setUploading(true);
    for (const file of files) {
      if (!validFormats.includes(file.type) && !file.name.endsWith('.pdf') && !file.name.endsWith('.docx') && !file.name.endsWith('.txt')) {
        toast.error(`Invalid file format: ${file.name}`); continue;
      }
      try {
        const res = await documentApi.upload(sessionId || '', file);
        if (res && (res.error || res.message === 'Failed to process document')) {
          throw new Error(res.error || res.message || 'Failed to process document');
        }
        toast.success(`Uploaded ${file.name} successfully`);
      } catch (error: any) { toast.error(error.message || `Failed to upload ${file.name}`); }
      finally { fetchDocuments(); }
    }
    setUploading(false);
  };

  const handleDelete = async (id: string) => {
    try { await documentApi.delete(id); toast.success('Document deleted'); fetchDocuments(); }
    catch (error) { toast.error('Failed to delete document'); }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="page-container" style={{ maxWidth: 800 }}>
      {/* Back button */}
      {paramSessionId && paramSessionId !== 'general' && (
        <button
          onClick={() => navigate(`/teacher/live/${paramSessionId}`)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'none',
            border: 'none',
            color: 'var(--blue-60)',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '0.875rem',
            marginBottom: 20,
            padding: 0,
          }}
        >
          <ChevronLeft size={16} /> Back to Live Class
        </button>
      )}

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
          <div style={{
            width: 48, height: 48, borderRadius: 14,
            background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <BookOpen size={24} color="white" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>Knowledge Base</h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>Upload course materials for the RAG AI Tutor to reference</p>
          </div>
        </div>
      </motion.div>

      {/* Session Selector */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="card" style={{ padding: '16px 20px', marginTop: 24, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <FileText size={18} color="var(--text-secondary)" />
          <label style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>Target Course:</label>
          <select value={sessionId} onChange={(e) => setSessionId(e.target.value)}
            style={{
              flex: 1, padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)',
              fontSize: '0.875rem', fontWeight: 500, outline: 'none', cursor: 'pointer',
            }}>
            <option value="general" style={{ backgroundColor: '#161b22', color: '#e6edf3' }}>General Knowledge Base</option>
            {paramSessionId && paramSessionId !== 'general' && (
              <option value={paramSessionId} style={{ backgroundColor: '#161b22', color: '#e6edf3' }}>
                Active Lecture Session ({paramSessionId.substring(0, 8)}...)
              </option>
            )}
            <option value="session-1" style={{ backgroundColor: '#161b22', color: '#e6edf3' }}>Session 1: Introduction</option>
            <option value="session-2" style={{ backgroundColor: '#161b22', color: '#e6edf3' }}>Session 2: Advanced Concepts</option>
          </select>
        </div>
      </motion.div>

      {/* Drag & Drop Upload Zone */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
        onClick={() => document.getElementById('file-upload')?.click()}
        style={{
          border: `2px dashed ${isDragging ? '#0f62fe' : 'var(--border-color)'}`,
          borderRadius: 16, padding: '48px 24px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', background: isDragging ? 'rgba(15, 98, 254, 0.06)' : 'var(--bg-card)',
          transition: 'all 200ms ease', marginBottom: 20,
        }}>
        <input id="file-upload" type="file" multiple accept=".pdf,.docx,.txt" style={{ display: 'none' }} onChange={handleFileInput} />
        <div style={{
          width: 64, height: 64, borderRadius: 16,
          background: isDragging ? 'rgba(15, 98, 254, 0.15)' : 'rgba(138, 63, 252, 0.1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: 16, transition: 'all 200ms ease',
        }}>
          <UploadCloud size={30} color={isDragging ? '#0f62fe' : '#8a3ffc'} />
        </div>
        <p style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 6px' }}>
          {isDragging ? 'Drop files here' : 'Drag & drop files here'}
        </p>
        <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', margin: '0 0 12px' }}>or click to browse from your computer</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          {['PDF', 'DOCX', 'TXT'].map(fmt => (
            <span key={fmt} style={{
              fontSize: '0.6875rem', fontWeight: 600, padding: '4px 10px', borderRadius: 6,
              background: 'var(--bg-secondary)', color: 'var(--text-secondary)', letterSpacing: '0.04em',
            }}>{fmt}</span>
          ))}
          <span style={{ fontSize: '0.6875rem', fontWeight: 500, padding: '4px 10px', borderRadius: 6, background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>Max 50MB</span>
        </div>
        {uploading && (
          <div style={{ marginTop: 20, display: 'flex', alignItems: 'center', gap: 8, color: '#0f62fe', fontSize: '0.875rem', fontWeight: 500 }}>
            <Loader size={16} className="animate-spin" /> Uploading and processing...
          </div>
        )}
      </motion.div>

      {/* Uploaded Documents */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>Uploaded Documents</h2>
          <span style={{ fontSize: '0.75rem', fontWeight: 500, padding: '3px 10px', borderRadius: 20, background: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>
            {documents.length} {documents.length === 1 ? 'file' : 'files'}
          </span>
        </div>
        {documents.length === 0 ? (
          <div style={{ padding: '48px 24px', textAlign: 'center' }}>
            <File size={32} color="var(--text-secondary)" style={{ margin: '0 auto 12px', opacity: 0.4 }} />
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0 }}>No documents uploaded yet</p>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '4px 0 0', opacity: 0.7 }}>Upload PDF, DOCX, or TXT files to build your knowledge base</p>
          </div>
        ) : (
          <div>
            {documents.map((doc, i) => (
              <div key={doc.id} style={{
                padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                borderBottom: i < documents.length - 1 ? '1px solid var(--border-color)' : 'none',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <File size={18} color="var(--text-secondary)" />
                  </div>
                  <div>
                    <p style={{ fontSize: '0.875rem', fontWeight: 500, margin: 0, color: 'var(--text-primary)' }}>{doc.name}</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{formatSize(doc.size)}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', opacity: 0.5 }}>•</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{doc.chunkCount} chunks</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {doc.status === 'ready' && <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontWeight: 500, padding: '4px 10px', borderRadius: 6, background: 'rgba(36, 161, 72, 0.12)', color: '#24a148' }}><CheckCircle size={12} /> Ready</span>}
                  {doc.status === 'processing' && <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontWeight: 500, padding: '4px 10px', borderRadius: 6, background: 'rgba(15, 98, 254, 0.12)', color: '#78a9ff' }}><Loader size={12} className="animate-spin" /> Processing</span>}
                  {doc.status === 'error' && <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', fontWeight: 500, padding: '4px 10px', borderRadius: 6, background: 'rgba(218, 30, 40, 0.12)', color: '#ff8389' }}><AlertCircle size={12} /> Error</span>}
                  <button onClick={(e) => { e.stopPropagation(); handleDelete(doc.id); }}
                    style={{ width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 150ms' }}
                    onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(218,30,40,0.1)'; e.currentTarget.style.color = '#ff8389'; }}
                    onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-secondary)'; }}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default DocumentUpload;

