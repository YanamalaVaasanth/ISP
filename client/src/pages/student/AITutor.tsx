import React, { useState, useRef, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Send, User, Brain, Lightbulb, BookOpen, RefreshCw, FileText } from 'lucide-react';
import { tutorApi } from '../../services/api';
import toast from 'react-hot-toast';

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  sources?: string[];
  suggestions?: string[];
}

const AITutor: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [searchParams] = useSearchParams();
  const studentId = searchParams.get('studentId') || '';

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'ai',
      content: 'Hello! I am your AI Study Assistant. How can I help you today?',
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (text: string) => {
    if (!text.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await tutorApi.query({
        question: text,
        studentId,
        sessionId: sessionId || ''
      });

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        content: response.answer,
        sources: response.sources?.map((s: any) => `${s.documentName} (Page ${s.pageNumber || 1})`),
        suggestions: response.suggestions
      };
      
      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      toast.error('Failed to get a response from the AI tutor.');
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    { label: 'Explain simply', icon: <Lightbulb size={14} /> },
    { label: 'Give example', icon: <FileText size={14} /> },
    { label: 'Practice question', icon: <BookOpen size={14} /> },
    { label: 'Summarize lecture', icon: <RefreshCw size={14} /> }
  ];

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: 'calc(100vh - 64px)',
      maxWidth: 900, margin: '0 auto', width: '100%', color: 'var(--text-primary)',
    }}>
      {/* Header Info */}
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <Brain size={24} color="#78a9ff" /> AI Study Assistant
        </h1>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: 0 }}>
          Ask questions, get simplified concepts, or request revision tasks.
        </p>
      </div>

      {/* Chat Messages Frame */}
      <div className="card" style={{
        flex: 1, overflowY: 'auto', padding: 20, marginBottom: 20,
        background: 'var(--bg-card)', border: '1px solid var(--border-color)',
        borderRadius: 16, display: 'flex', flexDirection: 'column', gap: 16,
      }}>
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} style={{
              display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start', width: '100%',
            }}>
              <div style={{
                display: 'flex', gap: 12, maxWidth: '80%',
                flexDirection: isUser ? 'row-reverse' : 'row',
              }}>
                {/* Avatar */}
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                  background: isUser ? 'rgba(255,255,255,0.06)' : 'rgba(120, 169, 255, 0.12)',
                  border: `1px solid ${isUser ? 'var(--border-color)' : 'rgba(120, 169, 255, 0.2)'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: isUser ? 'var(--text-secondary)' : '#78a9ff',
                }}>
                  {isUser ? <User size={16} /> : <Brain size={16} />}
                </div>

                {/* Text Bubble */}
                <div style={{
                  padding: '12px 16px', borderRadius: 12,
                  background: isUser ? 'rgba(255,255,255,0.02)' : 'rgba(120, 169, 255, 0.05)',
                  border: `1px solid ${isUser ? 'var(--border-color)' : 'rgba(120, 169, 255, 0.15)'}`,
                  color: 'var(--text-primary)', fontSize: '0.9375rem', lineHeight: 1.5,
                  wordBreak: 'break-word',
                }}>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>

                  {msg.sources && msg.sources.length > 0 && (
                    <div style={{
                      marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--border-color)',
                      fontSize: '0.75rem', color: 'var(--text-secondary)',
                    }}>
                      <strong>Sources:</strong> {msg.sources.join(', ')}
                    </div>
                  )}

                  {msg.suggestions && msg.suggestions.length > 0 && (
                    <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {msg.suggestions.map((sug, i) => (
                        <button
                          key={i}
                          onClick={() => handleSend(sug)}
                          style={{
                            fontSize: '0.75rem', padding: '6px 12px', borderRadius: 20,
                            border: '1px solid rgba(120, 169, 255, 0.3)', background: 'rgba(120, 169, 255, 0.05)',
                            color: '#78a9ff', cursor: 'pointer', transition: 'all 150ms ease',
                          }}
                          onMouseOver={(e) => e.currentTarget.style.background = 'rgba(120, 169, 255, 0.1)'}
                          onMouseOut={(e) => e.currentTarget.style.background = 'rgba(120, 169, 255, 0.05)'}
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {loading && (
          <div style={{ display: 'flex', justifyContent: 'flex-start', width: '100%' }}>
            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%',
                background: 'rgba(120, 169, 255, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#78a9ff',
              }}>
                <Brain size={16} className="animate-pulse" />
              </div>
              <div style={{
                padding: '12px 16px', borderRadius: 12,
                background: 'rgba(120, 169, 255, 0.05)', border: '1px solid rgba(120, 169, 255, 0.15)',
                display: 'flex', gap: 4, alignItems: 'center',
              }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#78a9ff', display: 'inline-block' }} className="animate-bounce" />
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#78a9ff', display: 'inline-block', animationDelay: '150ms' }} className="animate-bounce" />
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#78a9ff', display: 'inline-block', animationDelay: '300ms' }} className="animate-bounce" />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Quick Suggestion buttons */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {quickActions.map((action, i) => (
            <button
              key={i}
              onClick={() => handleSend(`${action.label}: `)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 14px', borderRadius: 20, border: '1px solid var(--border-color)',
                background: 'var(--bg-card)', color: 'var(--text-secondary)',
                fontSize: '0.8125rem', fontWeight: 500, cursor: 'pointer',
                transition: 'all 150ms ease',
              }}
              onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--blue-60)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
              onMouseOut={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
            >
              {action.icon}
              {action.label}
            </button>
          ))}
        </div>

        {/* Input box */}
        <form
          onSubmit={(e) => { e.preventDefault(); handleSend(input); }}
          style={{ display: 'flex', gap: 10, width: '100%', marginBottom: 10 }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message here..."
            style={{
              flex: 1, padding: '14px 18px', borderRadius: 12, background: 'var(--bg-card)',
              border: '1px solid var(--border-color)', color: 'var(--text-primary)',
              outline: 'none', fontSize: '0.9375rem', transition: 'border-color 150ms ease',
            }}
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            style={{
              padding: '0 20px', borderRadius: 12, border: 'none',
              background: 'linear-gradient(135deg, #0f62fe, #8a3ffc)', color: 'white',
              cursor: (loading || !input.trim()) ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              opacity: (loading || !input.trim()) ? 0.6 : 1, transition: 'opacity 150ms',
              boxShadow: '0 4px 12px rgba(15, 98, 254, 0.25)',
            }}
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default AITutor;
