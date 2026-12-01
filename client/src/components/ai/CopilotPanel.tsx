import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Brain, TrendingDown, TrendingUp, MessageCircle, Target, X, Zap } from 'lucide-react';
import { Misconception, QuestionCluster } from '../../types';

interface CopilotPanelProps {
  sessionId: string;
  score: number;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  riskScore: number;
  mainIssue: string;
  recommendedActions: string[];
  misconceptions: Misconception[];
  questionClusters: QuestionCluster[];
  trend: string;
  predictedScore: number;
  onStartIntervention: () => void;
  isOpen: boolean;
  onClose: () => void;
}

const riskColors = {
  LOW: '#24a148',
  MODERATE: '#f1c21b',
  HIGH: '#ff832b',
  CRITICAL: '#da1e28'
};

const CopilotPanel: React.FC<CopilotPanelProps> = ({
  score,
  riskLevel,
  riskScore,
  mainIssue,
  recommendedActions,
  misconceptions,
  questionClusters,
  trend,
  predictedScore,
  onStartIntervention,
  isOpen,
  onClose
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.4)',
              zIndex: 40
            }}
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            style={{
              position: 'fixed',
              top: 0,
              right: 0,
              bottom: 0,
              width: '380px',
              backgroundColor: 'var(--bg-card, #ffffff)',
              boxShadow: '-4px 0 16px rgba(0,0,0,0.1)',
              zIndex: 50,
              display: 'flex',
              flexDirection: 'column',
              fontFamily: '"IBM Plex Sans", sans-serif'
            }}
          >
            <div style={{ padding: '20px', borderBottom: '1px solid var(--border-color, #e0e0e0)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Brain size={24} color="var(--blue-60, #0f62fe)" />
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: 'var(--text-primary, #161616)' }}>AI Copilot</h2>
              </div>
              <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
                <X size={20} color="var(--text-secondary, #525252)" />
              </button>
            </div>

            <div style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Status Header */}
              <div style={{ display: 'flex', gap: '16px' }}>
                <div style={{ flex: 1, padding: '16px', borderRadius: '8px', backgroundColor: 'var(--bg-primary, #f4f4f4)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary, #525252)' }}>Understanding</span>
                  <div style={{ fontSize: '28px', fontWeight: 600, color: 'var(--text-primary, #161616)' }}>
                    {score.toFixed(1)}%
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: trend === 'rising' ? '#24a148' : '#da1e28' }}>
                    {trend === 'rising' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                    Predicted: {predictedScore.toFixed(1)}%
                  </div>
                </div>
                <div style={{ flex: 1, padding: '16px', borderRadius: '8px', borderLeft: `4px solid ${riskColors[riskLevel]}`, backgroundColor: 'var(--bg-primary, #f4f4f4)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary, #525252)' }}>Intervention Risk</span>
                  <div style={{ fontSize: '18px', fontWeight: 600, color: riskColors[riskLevel] }}>
                    {riskLevel}
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary, #525252)' }}>Score: {(riskScore * 100).toFixed(0)}%</span>
                </div>
              </div>

              {/* Main Issue */}
              <div>
                <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary, #161616)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={16} color={riskColors.HIGH} />
                  Main Issue Detected
                </h3>
                <div style={{ fontSize: '14px', color: 'var(--text-primary, #161616)', padding: '12px', backgroundColor: 'var(--bg-primary, #f4f4f4)', borderRadius: '4px' }}>
                  {mainIssue}
                </div>
              </div>

              {/* Recommended Actions */}
              <div>
                <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary, #161616)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Target size={16} color="var(--blue-60, #0f62fe)" />
                  Recommended Actions
                </h3>
                <ol style={{ margin: 0, paddingLeft: '20px', fontSize: '14px', color: 'var(--text-primary, #161616)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {recommendedActions.map((action, index) => (
                    <li key={index}>{action}</li>
                  ))}
                </ol>
              </div>

              {/* Question Clusters */}
              {questionClusters.length > 0 && (
                <div>
                  <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary, #161616)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <MessageCircle size={16} color="var(--text-secondary, #525252)" />
                    Top Question Clusters
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {questionClusters.map((cluster, i) => (
                      <div key={i} style={{ fontSize: '13px', padding: '8px 12px', backgroundColor: 'var(--bg-primary, #f4f4f4)', borderRadius: '4px', borderLeft: '2px solid var(--blue-60, #0f62fe)' }}>
                        <div style={{ fontWeight: 500 }}>{cluster.title}</div>
                        <div style={{ color: 'var(--text-secondary, #525252)', marginTop: '4px' }}>{cluster.size} students asking</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div style={{ padding: '20px', borderTop: '1px solid var(--border-color, #e0e0e0)' }}>
              <button
                className="btn btn-primary"
                onClick={onStartIntervention}
                style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', padding: '12px', borderRadius: '4px', border: 'none', backgroundColor: 'var(--blue-60, #0f62fe)', color: 'white', fontWeight: 600, cursor: 'pointer' }}
              >
                <Zap size={16} />
                Start Intervention
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default CopilotPanel;
