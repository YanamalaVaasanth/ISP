import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { tutorApi } from '../../services/api';
import { Send, User, Brain, Lightbulb, FileText, BookOpen, RefreshCw } from 'lucide-react-native';

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  sources?: string[];
  suggestions?: string[];
}

export default function AITutorScreen({ route }: any) {
  const { sessionId } = route.params || {};
  const { colors } = useTheme();
  const { studentInfo } = useAuth();
  const studentId = studentInfo?.id || 'anonymous-student';

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'ai',
      content: 'Hello! I am your AI Study Assistant. How can I help you today?',
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* Messages list */}
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        <Text style={[styles.welcomeText, { color: colors.textSecondary }]}>
          Ask any question related to the class materials or topic discussed.
        </Text>

        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <View key={msg.id} style={[styles.bubbleWrapper, { justifyContent: isUser ? 'flex-end' : 'flex-start' }]}>
              <View style={[styles.bubbleContainer, { flexDirection: isUser ? 'row-reverse' : 'row' }]}>
                {/* Avatar */}
                <View style={[styles.avatar, {
                  backgroundColor: isUser ? 'rgba(255,255,255,0.06)' : 'rgba(120, 169, 255, 0.12)',
                  borderColor: isUser ? colors.border : 'rgba(120, 169, 255, 0.2)'
                }]}>
                  {isUser ? <User size={16} color={colors.textSecondary} /> : <Brain size={16} color="#78a9ff" />}
                </View>

                {/* Text Bubble */}
                <View style={[styles.bubble, {
                  backgroundColor: isUser ? 'rgba(255,255,255,0.02)' : 'rgba(120, 169, 255, 0.05)',
                  borderColor: isUser ? colors.border : 'rgba(120, 169, 255, 0.15)'
                }]}>
                  <Text style={[styles.msgText, { color: colors.textPrimary }]}>{msg.content}</Text>

                  {msg.sources && msg.sources.length > 0 && (
                    <View style={[styles.sourcesContainer, { borderTopColor: colors.border }]}>
                      <Text style={[styles.sourcesTitle, { color: colors.textSecondary }]}>Sources:</Text>
                      <Text style={[styles.sourcesText, { color: colors.textSecondary }]}>{msg.sources.join(', ')}</Text>
                    </View>
                  )}

                  {msg.suggestions && msg.suggestions.length > 0 && (
                    <View style={styles.suggestionsWrapper}>
                      {msg.suggestions.map((sug, i) => (
                        <TouchableOpacity
                          key={i}
                          style={[styles.sugBadge, { borderColor: 'rgba(120, 169, 255, 0.3)', backgroundColor: 'rgba(120, 169, 255, 0.05)' }]}
                          onPress={() => handleSend(sug)}
                        >
                          <Text style={{ color: '#78a9ff', fontSize: 12 }}>{sug}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              </View>
            </View>
          );
        })}

        {loading && (
          <View style={[styles.bubbleWrapper, { justifyContent: 'flex-start' }]}>
            <View style={styles.bubbleContainer}>
              <View style={[styles.avatar, { backgroundColor: 'rgba(120, 169, 255, 0.12)' }]}>
                <Brain size={16} color="#78a9ff" />
              </View>
              <View style={[styles.bubble, { backgroundColor: 'rgba(120, 169, 255, 0.05)', borderColor: 'rgba(120, 169, 255, 0.15)' }]}>
                <ActivityIndicator size="small" color="#78a9ff" />
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Input controls */}
      <View style={[styles.inputFrame, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
        {/* Suggestion action tags */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickActionScroll}>
          <View style={styles.quickActionsList}>
            {quickActions.map((action, i) => (
              <TouchableOpacity
                key={i}
                style={[styles.quickActionBtn, { borderColor: colors.border, backgroundColor: colors.card }]}
                onPress={() => handleSend(`${action.label}: `)}
              >
                {action.icon}
                <Text style={{ color: colors.textSecondary, fontSize: 13, marginLeft: 6 }}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Text Input Row */}
        <View style={styles.inputRow}>
          <TextInput
            placeholder="Type your message here..."
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.card }]}
            value={input}
            onChangeText={setInput}
            editable={!loading}
          />
          <TouchableOpacity
            style={[styles.sendBtn, { backgroundColor: colors.primary }]}
            onPress={() => handleSend(input)}
            disabled={loading || !input.trim()}
          >
            <Send size={18} color="white" />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  welcomeText: {
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 20,
  },
  bubbleWrapper: {
    flexDirection: 'row',
    marginBottom: 16,
    width: '100%',
  },
  bubbleContainer: {
    display: 'flex',
    alignItems: 'flex-start',
    maxWidth: '85%',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  bubble: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    flexShrink: 1,
  },
  msgText: {
    fontSize: 15,
    lineHeight: 22,
  },
  sourcesContainer: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  sourcesTitle: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  sourcesText: {
    fontSize: 11,
  },
  suggestionsWrapper: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  sugBadge: {
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  inputFrame: {
    borderTopWidth: 1,
    padding: 12,
  },
  quickActionScroll: {
    marginBottom: 10,
  },
  quickActionsList: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 16,
  },
  quickActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 15,
  },
  sendBtn: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
