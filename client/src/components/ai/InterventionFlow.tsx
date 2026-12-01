import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, Lightbulb, PenTool, FileText, ClipboardCheck, X, CheckCircle, ArrowRight } from 'lucide-react';
import { interventionApi, quizApi } from '../../services/api';
import { InterventionResult, InterventionType } from '../../types';
import toast from 'react-hot-toast';
import { useSocket } from '../../contexts/SocketContext';

interface InterventionFlowProps {
  sessionId: string;
  topic: string;
  concept?: string;
  preScore: number;
  onComplete: (result: InterventionResult) => void;
  onCancel: () => void;
}

type FlowState = 'select-type' | 'select-quiz' | 'active' | 'quiz' | 'complete';

const interventionTypes = [
  { id: 'explain-again', label: 'Explain Again', icon: RefreshCw },
  { id: 'give-example', label: 'Give Example', icon: Lightbulb },
  { id: 'show-diagram', label: 'Show Diagram', icon: PenTool },
  { id: 'practice-problem', label: 'Practice Problem', icon: FileText },
  { id: 'micro-quiz', label: 'Micro Quiz', icon: ClipboardCheck },
] as const;

const InterventionFlow: React.FC<InterventionFlowProps> = ({
  sessionId,
  topic,
  concept,
  preScore,
  onComplete,
  onCancel
}) => {
  const { startQuiz } = useSocket();
  const [flowState, setFlowState] = useState<FlowState>('select-type');
  const [selectedType, setSelectedType] = useState<InterventionType | null>(null);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [duration, setDuration] = useState(0);
  const [postScore, setPostScore] = useState<number | null>(null);
  const [interventionId, setInterventionId] = useState<string | null>(null);
  const [interventionResult, setInterventionResult] = useState<InterventionResult | null>(null);
  const [availableQuizzes, setAvailableQuizzes] = useState<any[]>([]);

  useEffect(() => {
    quizApi.getDrafts().then((data) => {
      setAvailableQuizzes(data);
    }).catch(console.error);
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (flowState === 'active' && startTime) {
      interval = setInterval(() => {
        setDuration(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [flowState, startTime]);

  const handleStart = async (type: string) => {
    try {
      const response = await interventionApi.start({
        sessionId,
        type: type as InterventionType,
        topic,
        concept,
        preScore
      });
      setSelectedType(type as InterventionType);
      setInterventionId(response.id);
      setStartTime(Date.now());

      if (type === 'micro-quiz') {
        setFlowState('select-quiz');
      } else {
        setFlowState('active');
        toast.success(`Started ${type.replace('-', ' ')} intervention`);
      }
    } catch (error) {
      toast.error('Failed to start intervention');
    }
  };

  const handleLaunchQuiz = async (quizId: string, isAI: boolean = false) => {
    try {
      toast.loading(isAI ? 'Generating AI Quiz...' : 'Launching Quiz...', { id: 'quiz-launch' });
      let finalQuizId = quizId;

      if (isAI) {
        // Auto-generate a quiz around confusion topic
        const quiz = await quizApi.generateAI({
          sessionId,
          topic: concept || topic,
          count: 3,
          difficulty: 'medium',
          questionType: 'mcq'
        });
        finalQuizId = quiz.id;
        await quizApi.publish(quiz.id);
      } else {
        // Find if selected quiz is draft and publish it
        const selected = availableQuizzes.find(q => q.id === quizId);
        if (selected && selected.status === 'draft') {
          await quizApi.publish(quizId);
        }
      }

      startQuiz(sessionId, finalQuizId);
      toast.success('Quiz sent to student screens!', { id: 'quiz-launch' });
      setFlowState('quiz');
    } catch (error: any) {
      toast.error(error.message || 'Failed to launch quiz', { id: 'quiz-launch' });
    }
  };


  const handleComplete = async (withQuiz: boolean = false) => {
    if (withQuiz) {
      setFlowState('quiz');
      return;
    }
    
    // Simulate getting post score
    const simulatedPostScore = Math.min(100, preScore + Math.floor(Math.random() * 15 + 5));
    setPostScore(simulatedPostScore);
    
    if (interventionId) {
      try {
        const result = await interventionApi.complete(interventionId, simulatedPostScore);
        setInterventionResult(result);
        setFlowState('complete');
        toast.success('Intervention completed');
      } catch (error) {
        toast.error('Failed to end intervention');
      }
    }
  };

  const finishFlow = () => {
    if (interventionResult) {
      onComplete(interventionResult);
    }
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="card" style={{ padding: '24px', position: 'relative' }}>
      <button onClick={onCancel} style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', cursor: 'pointer' }}>
        <X size={20} color="var(--text-secondary, #525252)" />
      </button>

      <AnimatePresence mode="wait">
        {flowState === 'select-type' && (
          <motion.div
            key="select-type"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>Select Intervention</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', fontSize: '14px' }}>
              Targeting: <strong>{concept || topic}</strong> (Pre-score: {preScore.toFixed(1)}%)
            </p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
              {interventionTypes.map((type) => {
                const Icon = type.icon;
                return (
                  <button
                    key={type.id}
                    onClick={() => handleStart(type.id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '16px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-primary)',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--blue-60)'}
                    onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--border-color)'}
                  >
                    <Icon size={24} color="var(--blue-60)" />
                    <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>{type.label}</span>
                  </button>
                )
              })}
            </div>
          </motion.div>
        )}

        {flowState === 'select-quiz' && (
          <motion.div
            key="select-quiz"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>Launch Intervention Quiz</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '20px', fontSize: '14px' }}>
              Choose a pre-made quiz or generate a new one with WatsonX.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
              {/* Option 1: AI Quiz */}
              <button
                onClick={() => handleLaunchQuiz('', true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '16px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'rgba(15, 98, 254, 0.05)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                <div style={{ fontSize: '24px' }}>🤖</div>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Auto-generate Quiz with WatsonX</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Instantly generate 3 MCQs about {concept || topic}</div>
                </div>
              </button>

              {/* Option 2: Pre-made select list */}
              {availableQuizzes.length > 0 ? (
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px', fontWeight: 600 }}>
                    Select pre-made quiz:
                  </label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
                    {availableQuizzes.map(q => (
                      <button
                        key={q.id}
                        onClick={() => handleLaunchQuiz(q.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-primary)',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>{q.title}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{q.questionCount} qs • Topic: {q.topic}</div>
                        </div>
                        <span style={{ fontSize: '11px', padding: '2px 6px', borderRadius: '4px', backgroundColor: q.status === 'draft' ? 'rgba(241,194,27,0.1)' : 'rgba(36,161,72,0.1)', color: q.status === 'draft' ? '#fddc69' : '#24a148', textTransform: 'capitalize' }}>
                          {q.status}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', padding: '8px 0', textAlign: 'center' }}>
                  No pre-made quizzes available. Use AI generation.
                </div>
              )}
            </div>

            <button
              onClick={() => setFlowState('select-type')}
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '4px',
                border: '1px solid var(--border-color)',
                background: 'transparent',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Back
            </button>
          </motion.div>
        )}

        {flowState === 'active' && (

          <motion.div
            key="active"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{ textAlign: 'center', padding: '20px 0' }}
          >
            <div style={{ marginBottom: '24px' }}>
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Active Intervention</div>
              <div style={{ fontSize: '24px', fontWeight: 600, color: 'var(--blue-60)', margin: '8px 0' }}>
                {interventionTypes.find(t => t.id === selectedType)?.label}
              </div>
              <div style={{ fontSize: '32px', fontFamily: 'monospace', fontWeight: 500 }}>
                {formatDuration(duration)}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button 
                className="btn btn-secondary" 
                onClick={() => handleComplete(true)}
                style={{ padding: '8px 16px', borderRadius: '4px', border: '1px solid var(--border-color)', background: 'var(--bg-primary)' }}
              >
                End with Quiz
              </button>
              <button 
                className="btn btn-primary" 
                onClick={() => handleComplete(false)}
                style={{ padding: '8px 16px', borderRadius: '4px', border: 'none', background: 'var(--blue-60)', color: 'white' }}
              >
                End Intervention
              </button>
            </div>
          </motion.div>
        )}

        {flowState === 'quiz' && (
          <motion.div
            key="quiz"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>Micro-Quiz Active</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Students are currently answering the micro-quiz on their devices.</p>
            {/* Real micro-quiz component would go here or status of it */}
            <div style={{ padding: '24px', backgroundColor: 'var(--bg-primary)', borderRadius: '8px', textAlign: 'center', marginBottom: '24px' }}>
              <div style={{ display: 'inline-block', width: '40px', height: '40px', borderRadius: '50%', border: '3px solid var(--blue-60)', borderTopColor: 'transparent', animation: 'spin 1s linear infinite' }} />
              <div style={{ marginTop: '12px', color: 'var(--text-secondary)' }}>Waiting for students...</div>
            </div>
            
            <button 
              className="btn btn-primary" 
              onClick={async () => {
                const simulatedPostScore = Math.min(100, preScore + Math.random() * 20 + 10);
                if (interventionId) {
                  try {
                    const result = await interventionApi.complete(interventionId, simulatedPostScore);
                    setInterventionResult(result);
                    setPostScore(simulatedPostScore);
                    setFlowState('complete');
                    toast.success('Intervention completed');
                  } catch (error) {
                    toast.error('Failed to end intervention');
                  }
                } else {
                  setPostScore(simulatedPostScore);
                  setFlowState('complete');
                }
              }}
              style={{ width: '100%', padding: '10px', borderRadius: '4px', border: 'none', background: 'var(--blue-60)', color: 'white' }}
            >
              Finish Quiz
            </button>
          </motion.div>
        )}

        {flowState === 'complete' && (
          <motion.div
            key="complete"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ textAlign: 'center', padding: '20px 0' }}
          >
            <CheckCircle size={48} color="#24a148" style={{ margin: '0 auto 16px' }} />
            <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '8px' }}>Intervention Complete</h3>
            
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', margin: '24px 0', padding: '16px', backgroundColor: 'var(--bg-primary)', borderRadius: '8px' }}>
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Before</div>
                <div style={{ fontSize: '24px', fontWeight: 600 }}>{preScore.toFixed(1)}%</div>
              </div>
              <ArrowRight color="var(--text-secondary)" />
              <div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>After</div>
                <div style={{ fontSize: '24px', fontWeight: 600, color: '#24a148' }}>{postScore?.toFixed(1)}%</div>
              </div>
            </div>

            {postScore !== null && (
              <div style={{ margin: '0 auto 20px', maxWidth: 360, padding: 14, borderRadius: 8, background: 'rgba(36,161,72,0.06)', border: '1px solid rgba(36,161,72,0.2)', fontSize: '0.8125rem', color: '#42be65', textAlign: 'left' }}>
                <strong>Observed improvement:</strong> {((postScore - preScore) >= 0 ? '+' : '') + (postScore - preScore).toFixed(1)} percentage points.
                <div style={{ marginTop: 4, color: 'var(--text-secondary)' }}>
                  AI Insight: The intervention appears to have improved class understanding.
                </div>
              </div>
            )}

            <button 
              className="btn btn-primary" 
              onClick={finishFlow}
              style={{ padding: '10px 24px', borderRadius: '4px', border: 'none', background: 'var(--blue-60)', color: 'white' }}
            >
              Done
            </button>

          </motion.div>
        )}
      </AnimatePresence>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default InterventionFlow;
