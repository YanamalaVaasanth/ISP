import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Users, Quote, X } from 'lucide-react';
import { Misconception } from '../../types';

interface MisconceptionAlertProps {
  misconceptions: Misconception[];
  onDismiss?: (id: string) => void;
}

const severityColors = {
  high: '#da1e28',
  medium: '#ff832b',
  low: '#f1c21b'
};

const MisconceptionAlert: React.FC<MisconceptionAlertProps> = ({ misconceptions, onDismiss }) => {
  if (!misconceptions || misconceptions.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <AnimatePresence>
        {misconceptions.map((misconception) => (
          <motion.div
            key={misconception.id}
            initial={{ opacity: 0, height: 0, marginBottom: 0 }}
            animate={{ opacity: 1, height: 'auto', marginBottom: 16 }}
            exit={{ opacity: 0, height: 0, marginBottom: 0, overflow: 'hidden' }}
            className="card"
            style={{ 
              borderLeft: `4px solid ${severityColors[misconception.severity]}`,
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div style={{ padding: '16px' }}>
              {onDismiss && (
                <button
                  onClick={() => onDismiss(misconception.id)}
                  style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  <X size={16} color="var(--text-secondary)" />
                </button>
              )}
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <AlertTriangle size={18} color={severityColors[misconception.severity]} />
                <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {misconception.concept}
                </h4>
                <div style={{ marginLeft: 'auto', marginRight: onDismiss ? '24px' : '0', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-primary)', padding: '2px 8px', borderRadius: '12px' }}>
                  <Users size={14} />
                  {misconception.studentCount} students
                </div>
              </div>
              
              <p style={{ margin: '0 0 12px 0', fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                {misconception.description}
              </p>

              {misconception.evidence && misconception.evidence.length > 0 && (
                <div style={{ backgroundColor: 'var(--bg-primary)', padding: '12px', borderRadius: '6px', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <Quote size={14} color="var(--blue-60)" style={{ marginTop: '2px', flexShrink: 0 }} />
                    <div style={{ fontSize: '13px', fontStyle: 'italic', color: 'var(--text-primary)' }}>
                      "{misconception.evidence[0]}"
                    </div>
                  </div>
                </div>
              )}

              <div style={{ fontSize: '13px' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Action needed: </strong>
                <span style={{ color: 'var(--text-secondary)' }}>{misconception.recommendedAction}</span>
              </div>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default MisconceptionAlert;
