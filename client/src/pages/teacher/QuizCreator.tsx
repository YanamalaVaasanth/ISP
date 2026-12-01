import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { BookOpen, Sparkles, Plus, Trash, AlertTriangle, Check, ArrowLeft, Loader } from 'lucide-react';
import { motion } from 'framer-motion';
import { quizApi, documentApi } from '../../services/api';
import toast from 'react-hot-toast';

export const QuizCreator: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const [activeTab, setActiveTab] = useState<'manual' | 'ai'>('manual');
  
  const queryParams = new URLSearchParams(window.location.search);
  const querySessionId = queryParams.get('sessionId') || 'general';
  
  // Common details
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState(10);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');

  // Manual questions
  const [questions, setQuestions] = useState<any[]>([]);

  // AI Generation configuration
  const [aiCount, setAiCount] = useState(3);
  const [aiQuestionType, setAiQuestionType] = useState<'mcq' | 'true-false' | 'short-answer'>('mcq');
  const [aiObjectives, setAiObjectives] = useState('');
  const [generating, setGenerating] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);
  const [generatedQuizId, setGeneratedQuizId] = useState<string | null>(null);

  // RAG Material configuration
  const [documents, setDocuments] = useState<any[]>([]);
  const [useMaterial, setUseMaterial] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState('');

  useEffect(() => {
    documentApi.list(querySessionId).then((data) => {
      setDocuments(data);
      if (data.length > 0) setSelectedDocId(data[0].id);
    }).catch(console.error);
  }, [querySessionId]);

  // Validate MCQ options, duplicates, explanation
  const validateQuestion = (q: any) => {
    const errs: string[] = [];
    if (!q.question.trim()) errs.push('Question is empty');
    if (!q.explanation.trim()) errs.push('Explanation is empty');
    if (q.type === 'mcq') {
      if (q.options.length !== 4) errs.push('MCQ must have 4 options');
      if (q.options.some((o: string) => !o.trim())) errs.push('Empty option field');
      const uniq = new Set(q.options.map((o: string) => o.toLowerCase().trim()));
      if (uniq.size !== q.options.length) errs.push('MCQ has duplicate options');
      if (q.correctAnswer === null || q.correctAnswer < 0 || q.correctAnswer >= q.options.length) {
        errs.push('Invalid correct option selection');
      }
    } else if (q.type === 'true-false') {
      if (q.correctAnswer === null || q.correctAnswer < 0 || q.correctAnswer > 1) {
        errs.push('Invalid True/False correct answer');
      }
    } else if (q.type === 'short-answer') {
      if (!q.expectedAnswer?.trim()) errs.push('Expected answer is empty');
      if (!q.keyConcepts || q.keyConcepts.length === 0) errs.push('Key concepts are missing');
    }
    return errs;
  };

  const handleAddQuestion = (type: 'mcq' | 'true-false' | 'short-answer') => {
    const newQ = {
      type,
      question: '',
      options: type === 'mcq' ? ['', '', '', ''] : type === 'true-false' ? ['True', 'False'] : [],
      correctAnswer: type === 'short-answer' ? null : 0,
      expectedAnswer: type === 'short-answer' ? '' : null,
      keyConcepts: [],
      explanation: '',
      difficulty,
      maxScore: type === 'short-answer' ? 10 : 1,
    };
    setQuestions([...questions, newQ]);
  };

  const handleRemoveQuestion = (idx: number) => {
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  const handleManualSave = async () => {
    if (!title.trim() || !topic.trim()) {
      toast.error('Title and Topic are required.');
      return;
    }
    if (questions.length === 0) {
      toast.error('Add at least one question.');
      return;
    }

    // Quality check validation
    for (let i = 0; i < questions.length; i++) {
      const errs = validateQuestion(questions[i]);
      if (errs.length > 0) {
        toast.error(`Question ${i + 1} Error: ${errs[0]}`);
        return;
      }
    }

    try {
      if (id) {
        // Save edit
        await quizApi.updateQuestions(id, questions);
        toast.success('Quiz updated successfully!');
      } else {
        // Save new manual quiz
        await quizApi.create({
          sessionId: querySessionId,
          title, topic, description, duration, difficulty, questions,
        });
        toast.success('Quiz created successfully!');
      }
      if (querySessionId !== 'general') {
        navigate(`/teacher/live/${querySessionId}`);
      } else {
        navigate('/teacher/dashboard');
      }
    } catch (e: any) {
      toast.error(e.message || 'Failed to save quiz');
    }
  };

  const handleGenerateAI = async () => {
    if (!useMaterial && !topic.trim()) {
      toast.error('Topic is required for AI generation.');
      return;
    }
    if (useMaterial && !selectedDocId) {
      toast.error('Select a course document first.');
      return;
    }
    setGenerating(true);
    try {
      let quiz;
      if (useMaterial) {
        quiz = await quizApi.generateFromMaterial({
          sessionId: querySessionId,
          documentId: selectedDocId,
          count: aiCount,
          difficulty,
          questionType: aiQuestionType,
        });
      } else {
        quiz = await quizApi.generateAI({
          sessionId: querySessionId,
          topic,
          count: aiCount,
          difficulty,
          questionType: aiQuestionType,
          description,
          objectives: aiObjectives,
        });
      }

      setTitle(quiz.title);
      setTopic(quiz.topic || topic);
      setQuestions(quiz.questions);
      setGeneratedQuizId(quiz.id);
      setReviewMode(true);
      toast.success('AI Quiz questions generated!');
    } catch (e: any) {
      toast.error(e.message || 'AI generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleApproveAIQuiz = async () => {
    if (!generatedQuizId) return;

    // Quality check
    for (let i = 0; i < questions.length; i++) {
      const errs = validateQuestion(questions[i]);
      if (errs.length > 0) {
        toast.error(`Question ${i + 1} Error: ${errs[0]}`);
        return;
      }
    }

    try {
      // First update the draft with any changes the teacher made
      await quizApi.updateQuestions(generatedQuizId, questions);
      // Then publish the quiz
      await quizApi.publish(generatedQuizId);
      toast.success('AI Quiz approved and published!');
      if (querySessionId !== 'general') {
        navigate(`/teacher/live/${querySessionId}`);
      } else {
        navigate('/teacher/dashboard');
      }
    } catch (e: any) {
      toast.error(e.message || 'Failed to approve quiz');
    }
  };

  return (
    <div className="page-container" style={{ maxWidth: 800 }}>
      {/* Back button */}
      <button
        onClick={() => {
          if (querySessionId !== 'general') {
            navigate(`/teacher/live/${querySessionId}`);
          } else {
            navigate('/teacher/dashboard');
          }
        }}
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: 'none', border: 'none', color: 'var(--text-secondary)',
          cursor: 'pointer', marginBottom: 20, fontSize: '0.875rem', fontWeight: 500,
        }}
      >
        <ArrowLeft size={16} /> Back to Live Class
      </button>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
        <div style={{
          width: 48, height: 48, borderRadius: 14,
          background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Sparkles size={24} color="white" />
        </div>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
            {id ? 'Edit Quiz' : reviewMode ? 'Review Generated Quiz' : 'Create New Quiz'}
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
            {reviewMode ? 'Review, edit, and approve AI generated questions' : 'Generate questions using WatsonX AI or build them manually'}
          </p>
        </div>
      </div>

      {!reviewMode && !id && (
        <div style={{
          display: 'flex', borderBottom: '1px solid var(--border-color)',
          marginBottom: 28, gap: 24,
        }}>
          <button
            onClick={() => setActiveTab('manual')}
            style={{
              padding: '12px 4px', border: 'none', background: 'transparent',
              color: activeTab === 'manual' ? '#78a9ff' : 'var(--text-secondary)',
              fontSize: '0.9375rem', fontWeight: 600, cursor: 'pointer',
              borderBottom: activeTab === 'manual' ? '2px solid #78a9ff' : '2px solid transparent',
              transition: 'all 200ms ease',
            }}
          >
            Manual Creation
          </button>
          <button
            onClick={() => setActiveTab('ai')}
            style={{
              padding: '12px 4px', border: 'none', background: 'transparent',
              color: activeTab === 'ai' ? '#78a9ff' : 'var(--text-secondary)',
              fontSize: '0.9375rem', fontWeight: 600, cursor: 'pointer',
              borderBottom: activeTab === 'ai' ? '2px solid #78a9ff' : '2px solid transparent',
              transition: 'all 200ms ease',
            }}
          >
            AI Generation (WatsonX)
          </button>
        </div>
      )}

      {/* Quiz details configuration form */}
      {!reviewMode && (
        <div className="card" style={{ padding: 24, marginBottom: 24, background: 'var(--bg-card)' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 16, color: 'var(--text-primary)' }}>Quiz Details</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Quiz Title</label>
              <input
                type="text" value={title} onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Recursion Basics"
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Topic</label>
              <input
                type="text" value={topic} onChange={e => setTopic(e.target.value)}
                placeholder="e.g. CS101 Recursion"
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Duration (minutes)</label>
              <input
                type="number" value={duration} onChange={e => setDuration(parseInt(e.target.value) || 10)}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Difficulty</label>
              <select
                value={difficulty} onChange={e => setDifficulty(e.target.value as any)}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Description</label>
            <textarea
              value={description} onChange={e => setDescription(e.target.value)}
              placeholder="Short description of the quiz..." rows={3}
              style={{
                width: '100%', padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                resize: 'none', fontFamily: 'inherit',
              }}
            />
          </div>
        </div>
      )}

      {/* MANUAL WORKFLOW */}
      {activeTab === 'manual' && !reviewMode && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Questions ({questions.length})</h3>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => handleAddQuestion('mcq')}
                style={{
                  padding: '6px 12px', background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)', borderRadius: 6, fontSize: '0.75rem', fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                + MCQ
              </button>
              <button
                onClick={() => handleAddQuestion('true-false')}
                style={{
                  padding: '6px 12px', background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)', borderRadius: 6, fontSize: '0.75rem', fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                + True/False
              </button>
              <button
                onClick={() => handleAddQuestion('short-answer')}
                style={{
                  padding: '6px 12px', background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)', borderRadius: 6, fontSize: '0.75rem', fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                + Short Answer
              </button>
            </div>
          </div>

          {questions.map((q, idx) => (
            <motion.div key={idx} className="card" style={{ padding: 20, marginBottom: 20, position: 'relative' }}>
              <button
                onClick={() => handleRemoveQuestion(idx)}
                style={{
                  position: 'absolute', top: 20, right: 20, background: 'transparent',
                  border: 'none', color: '#ff8389', cursor: 'pointer',
                }}
              >
                <Trash size={16} />
              </button>

              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#78a9ff', textTransform: 'uppercase', display: 'block', marginBottom: 12 }}>
                Question {idx + 1} — {q.type}
              </span>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Question Prompt</label>
                <input
                  type="text" value={q.question}
                  onChange={e => {
                    const newQs = [...questions];
                    newQs[idx].question = e.target.value;
                    setQuestions(newQs);
                  }}
                  style={{
                    width: '100%', padding: '8px 12px', borderRadius: 6, background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                  }}
                />
              </div>

              {q.type === 'mcq' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                  {q.options.map((opt: string, oIdx: number) => (
                    <div key={oIdx} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <input
                        type="radio" name={`correct-${idx}`} checked={q.correctAnswer === oIdx}
                        onChange={() => {
                          const newQs = [...questions];
                          newQs[idx].correctAnswer = oIdx;
                          setQuestions(newQs);
                        }}
                      />
                      <input
                        type="text" value={opt} placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                        onChange={e => {
                          const newQs = [...questions];
                          newQs[idx].options[oIdx] = e.target.value;
                          setQuestions(newQs);
                        }}
                        style={{
                          width: '100%', padding: '6px 10px', borderRadius: 6, background: 'var(--bg-secondary)',
                          border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                          fontSize: '0.875rem',
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}

              {q.type === 'true-false' && (
                <div style={{ display: 'flex', gap: 16, marginBottom: 14 }}>
                  {['True', 'False'].map((label, oIdx) => (
                    <label key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.875rem' }}>
                      <input
                        type="radio" name={`tf-${idx}`} checked={q.correctAnswer === oIdx}
                        onChange={() => {
                          const newQs = [...questions];
                          newQs[idx].correctAnswer = oIdx;
                          setQuestions(newQs);
                        }}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              )}

              {q.type === 'short-answer' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 14 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Expected Correct Answer</label>
                    <textarea
                      value={q.expectedAnswer || ''}
                      onChange={e => {
                        const newQs = [...questions];
                        newQs[idx].expectedAnswer = e.target.value;
                        setQuestions(newQs);
                      }}
                      rows={2}
                      style={{
                        width: '100%', padding: '8px 12px', borderRadius: 6, background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                        resize: 'none', fontSize: '0.875rem', fontFamily: 'inherit',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Rubric Concepts (comma separated)</label>
                    <input
                      type="text" placeholder="concept1, concept2"
                      value={q.keyConcepts?.join(', ') || ''}
                      onChange={e => {
                        const newQs = [...questions];
                        newQs[idx].keyConcepts = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                        setQuestions(newQs);
                      }}
                      style={{
                        width: '100%', padding: '8px 12px', borderRadius: 6, background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                        fontSize: '0.875rem',
                      }}
                    />
                  </div>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Explanation</label>
                <input
                  type="text" value={q.explanation}
                  onChange={e => {
                    const newQs = [...questions];
                    newQs[idx].explanation = e.target.value;
                    setQuestions(newQs);
                  }}
                  style={{
                    width: '100%', padding: '8px 12px', borderRadius: 6, background: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                    fontSize: '0.875rem',
                  }}
                />
              </div>
            </motion.div>
          ))}

          {questions.length > 0 && (
            <button
              onClick={handleManualSave}
              style={{
                width: '100%', padding: '12px 20px', borderRadius: 10, border: 'none',
                background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', color: 'white',
                fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer', marginTop: 10,
                boxShadow: '0 4px 12px rgba(15, 98, 254, 0.25)',
              }}
            >
              <Check size={16} style={{ marginRight: 6 }} /> Save Quiz Draft
            </button>
          )}
        </div>
      )}

      {/* AI GENERATION TAB */}
      {activeTab === 'ai' && !reviewMode && (
        <div className="card" style={{ padding: 24, background: 'var(--bg-card)' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: 16, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={16} color="#78a9ff" /> AI Generation Config
          </h3>

          <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.875rem', cursor: 'pointer', color: 'var(--text-primary)' }}>
              <input type="radio" name="ai-source" checked={!useMaterial} onChange={() => setUseMaterial(false)} />
              General Knowledge
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.875rem', cursor: 'pointer', color: 'var(--text-primary)' }}>
              <input type="radio" name="ai-source" checked={useMaterial} onChange={() => setUseMaterial(true)} />
              Course Documents (RAG)
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Number of Questions</label>
              <input
                type="number" value={aiCount} onChange={e => setAiCount(parseInt(e.target.value) || 3)}
                min={1} max={10}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Question Type</label>
              <select
                value={aiQuestionType} onChange={e => setAiQuestionType(e.target.value as any)}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="mcq">Multiple Choice (MCQ)</option>
                <option value="true-false">True/False</option>
                <option value="short-answer">Short Answer (AI Evaluated)</option>
              </select>
            </div>
          </div>

          {useMaterial ? (
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Select Document Context</label>
              <select
                value={selectedDocId} onChange={e => setSelectedDocId(e.target.value)}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                  cursor: 'pointer',
                }}
              >
                {documents.map(doc => (
                  <option key={doc.id} value={doc.id}>{doc.originalName} ({doc.chunkCount} chunks)</option>
                ))}
                {documents.length === 0 && <option value="">No uploaded documents found</option>}
              </select>
            </div>
          ) : (
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: 6 }}>Learning Objectives (optional)</label>
              <input
                type="text" value={aiObjectives} onChange={e => setAiObjectives(e.target.value)}
                placeholder="e.g. Master base-case syntax and recursive call stacks"
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 8, background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                }}
              />
            </div>
          )}

          <button
            onClick={handleGenerateAI}
            disabled={generating || !topic.trim()}
            style={{
              width: '100%', padding: '12px 20px', borderRadius: 10, border: 'none',
              background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', color: 'white',
              fontWeight: 600, fontSize: '0.875rem', cursor: topic.trim() ? 'pointer' : 'not-allowed',
              boxShadow: '0 4px 12px rgba(15, 98, 254, 0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              opacity: topic.trim() ? 1 : 0.6,
            }}
          >
            {generating ? (
              <>
                <Loader size={16} className="animate-spin" /> Generating quiz...
              </>
            ) : (
              <>
                <Sparkles size={16} /> Generate with IBM Granite
              </>
            )}
          </button>
        </div>
      )}

      {/* REVIEW WORKFLOW (AI Generated Output review) */}
      {reviewMode && (
        <div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px',
            borderRadius: 8, background: 'rgba(241,194,27,0.1)', color: '#fddc69',
            fontSize: '0.875rem', border: '1px solid rgba(241,194,27,0.2)', marginBottom: 20,
          }}>
            <AlertTriangle size={16} />
            Review and edit the AI-generated questions before publishing.
          </div>

          {questions.map((q, idx) => {
            const errs = validateQuestion(q);
            return (
              <motion.div key={idx} className="card" style={{ padding: 20, marginBottom: 20, border: errs.length > 0 ? '1px solid #ff8389' : '1px solid var(--border-color)' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#78a9ff', textTransform: 'uppercase', display: 'block', marginBottom: 12 }}>
                  Question {idx + 1} — {q.type}
                </span>

                {errs.length > 0 && (
                  <div style={{ color: '#ff8389', fontSize: '0.75rem', fontWeight: 500, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <AlertTriangle size={12} /> {errs[0]}
                  </div>
                )}

                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Question</label>
                  <input
                    type="text" value={q.question}
                    onChange={e => {
                      const newQs = [...questions];
                      newQs[idx].question = e.target.value;
                      setQuestions(newQs);
                    }}
                    style={{
                      width: '100%', padding: '8px 12px', borderRadius: 6, background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                    }}
                  />
                </div>

                {q.type === 'mcq' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                    {q.options.map((opt: string, oIdx: number) => (
                      <div key={oIdx} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <input
                          type="radio" name={`review-correct-${idx}`} checked={q.correctAnswer === oIdx}
                          onChange={() => {
                            const newQs = [...questions];
                            newQs[idx].correctAnswer = oIdx;
                            setQuestions(newQs);
                          }}
                        />
                        <input
                          type="text" value={opt}
                          onChange={e => {
                            const newQs = [...questions];
                            newQs[idx].options[oIdx] = e.target.value;
                            setQuestions(newQs);
                          }}
                          style={{
                            width: '100%', padding: '6px 10px', borderRadius: 6, background: 'var(--bg-secondary)',
                            border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                            fontSize: '0.875rem',
                          }}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {q.type === 'true-false' && (
                  <div style={{ display: 'flex', gap: 16, marginBottom: 14 }}>
                    {['True', 'False'].map((label, oIdx) => (
                      <label key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.875rem' }}>
                        <input
                          type="radio" name={`review-tf-${idx}`} checked={q.correctAnswer === oIdx}
                          onChange={() => {
                            const newQs = [...questions];
                            newQs[idx].correctAnswer = oIdx;
                            setQuestions(newQs);
                          }}
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                )}

                {q.type === 'short-answer' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 14 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Expected Correct Answer</label>
                      <textarea
                        value={q.expectedAnswer || ''}
                        onChange={e => {
                          const newQs = [...questions];
                          newQs[idx].expectedAnswer = e.target.value;
                          setQuestions(newQs);
                        }}
                        rows={2}
                        style={{
                          width: '100%', padding: '8px 12px', borderRadius: 6, background: 'var(--bg-secondary)',
                          border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                          resize: 'none', fontSize: '0.875rem', fontFamily: 'inherit',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Rubric Concepts (comma separated)</label>
                      <input
                        type="text"
                        value={q.keyConcepts?.join(', ') || ''}
                        onChange={e => {
                          const newQs = [...questions];
                          newQs[idx].keyConcepts = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                          setQuestions(newQs);
                        }}
                        style={{
                          width: '100%', padding: '8px 12px', borderRadius: 6, background: 'var(--bg-secondary)',
                          border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                          fontSize: '0.875rem',
                        }}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 4 }}>Explanation</label>
                  <input
                    type="text" value={q.explanation}
                    onChange={e => {
                      const newQs = [...questions];
                      newQs[idx].explanation = e.target.value;
                      setQuestions(newQs);
                    }}
                    style={{
                      width: '100%', padding: '8px 12px', borderRadius: 6, background: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)', color: 'var(--text-primary)', outline: 'none',
                      fontSize: '0.875rem',
                    }}
                  />
                </div>
              </motion.div>
            );
          })}

          <button
            onClick={handleApproveAIQuiz}
            style={{
              width: '100%', padding: '12px 20px', borderRadius: 10, border: 'none',
              background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', color: 'white',
              fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer', marginTop: 10,
              boxShadow: '0 4px 12px rgba(15, 98, 254, 0.25)',
            }}
          >
            <Check size={16} style={{ marginRight: 6 }} /> Approve and Publish AI Quiz
          </button>
        </div>
      )}
    </div>
  );
};
export default QuizCreator;
