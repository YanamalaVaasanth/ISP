import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { quizApi, documentApi } from '../../services/api';
import { Sparkles, Save, Plus, Trash2, BookOpen } from 'lucide-react-native';

export default function QuizCreatorScreen({ route, navigation }: any) {
  const { quizId, sessionId } = route.params || {};
  const { colors } = useTheme();

  // Mode configuration
  const [activeTab, setActiveTab] = useState<'manual' | 'ai' | 'material'>('manual');
  const [loading, setLoading] = useState(false);

  // Form Fields
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [duration, setDuration] = useState('10');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [questions, setQuestions] = useState<any[]>([]);

  // AI Form Fields
  const [aiTopic, setAiTopic] = useState('');
  const [aiCount, setAiCount] = useState('5');
  const [aiType, setAiType] = useState<'mcq' | 'true-false' | 'short-answer'>('mcq');

  // Materials fields
  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>('');

  useEffect(() => {
    if (quizId) {
      // Load existing quiz details for editing
      setLoading(true);
      quizApi.getQuestions(quizId)
        .then((data: any) => {
          setTitle(data.title || '');
          setTopic(data.topic || '');
          setDuration(String(data.duration || 10));
          setDifficulty(data.difficulty || 'medium');
          setQuestions(data.questions || []);
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
    
    // Load documents for RAG generator option
    if (sessionId) {
      documentApi.list(sessionId)
        .then(setDocuments)
        .catch(console.error);
    }
  }, [quizId, sessionId]);

  const handleAddQuestion = () => {
    const newQ = {
      id: Date.now().toString(),
      type: 'mcq',
      question: '',
      options: ['', '', '', ''],
      correctAnswer: 0,
      expectedAnswer: '',
      keyConcepts: [],
      explanation: '',
      difficulty,
      maxScore: 1,
      order: questions.length + 1
    };
    setQuestions([...questions, newQ]);
  };

  const handleUpdateQuestionField = (qIdx: number, field: string, val: any) => {
    const updated = [...questions];
    updated[qIdx] = { ...updated[qIdx], [field]: val };
    setQuestions(updated);
  };

  const handleUpdateOption = (qIdx: number, optIdx: number, val: string) => {
    const updated = [...questions];
    const opts = [...updated[qIdx].options];
    opts[optIdx] = val;
    updated[qIdx].options = opts;
    setQuestions(updated);
  };

  const handleRemoveQuestion = (qIdx: number) => {
    setQuestions(questions.filter((_, idx) => idx !== qIdx));
  };

  const handleSaveDraft = async () => {
    if (!title.trim() || !topic.trim()) {
      Alert.alert('Fields Required', 'Please fill in Title and Topic');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        title: title.trim(),
        topic: topic.trim(),
        duration: parseInt(duration, 10) || 10,
        difficulty,
        questions,
        sessionId: sessionId || '',
      };

      if (quizId) {
        await quizApi.updateQuestions(quizId, questions);
      } else {
        await quizApi.create(payload);
      }

      Alert.alert('Success', 'Quiz draft saved successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save quiz.');
    } finally {
      setLoading(false);
    }
  };

  const handleAIGenerate = async () => {
    if (!aiTopic.trim()) {
      Alert.alert('Fields Required', 'Please enter a topic for AI Generation');
      return;
    }

    setLoading(true);
    try {
      let data;
      if (activeTab === 'material') {
        if (!selectedDocId) {
          Alert.alert('Selection Required', 'Please select a course document first.');
          setLoading(false);
          return;
        }
        data = await quizApi.generateFromMaterial({
          sessionId,
          documentId: selectedDocId,
          count: parseInt(aiCount, 10),
          difficulty,
          questionType: aiType
        });
      } else {
        data = await quizApi.generateAI({
          sessionId: sessionId || '',
          topic: aiTopic.trim(),
          count: parseInt(aiCount, 10),
          difficulty,
          type: aiType
        });
      }

      setQuestions(data.questions || []);
      setTitle(data.title || `AI Quiz - ${aiTopic}`);
      setTopic(data.topic || aiTopic);
      setActiveTab('manual'); // Shift back to manual/review list
      Alert.alert('AI Success', 'AI generated questions. Review and save below.');
    } catch (e: any) {
      Alert.alert('Error', e.message || 'AI generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Mode selectors */}
      <View style={[styles.tabsRow, { borderBottomColor: colors.border }]}>
        <TouchableOpacity style={[styles.tab, activeTab === 'manual' && { borderBottomColor: colors.primary }]} onPress={() => setActiveTab('manual')}>
          <Text style={[styles.tabText, { color: activeTab === 'manual' ? colors.primary : colors.textSecondary }]}>MANUAL</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'ai' && { borderBottomColor: colors.primary }]} onPress={() => setActiveTab('ai')}>
          <Text style={[styles.tabText, { color: activeTab === 'ai' ? colors.primary : colors.textSecondary }]}>AI GENERATE</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'material' && { borderBottomColor: colors.primary }]} onPress={() => setActiveTab('material')}>
          <Text style={[styles.tabText, { color: activeTab === 'material' ? colors.primary : colors.textSecondary }]}>FROM RAG</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {activeTab === 'manual' ? (
          <View style={styles.form}>
            {/* Meta */}
            <Text style={[styles.label, { color: colors.textPrimary }]}>Quiz Title</Text>
            <TextInput
              placeholder="e.g. Midterm AI Rubric Quiz"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.card }]}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={[styles.label, { color: colors.textPrimary }]}>Topic Area</Text>
            <TextInput
              placeholder="e.g. Logistic Regression"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.card }]}
              value={topic}
              onChangeText={setTopic}
            />

            {/* Questions list */}
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Questions ({questions.length})</Text>
            {questions.map((q, qIdx) => (
              <View key={q.id} style={[styles.qBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.qBoxHeader}>
                  <Text style={[styles.qIdxLabel, { color: colors.textSecondary }]}>QUESTION {qIdx + 1}</Text>
                  <TouchableOpacity onPress={() => handleRemoveQuestion(qIdx)}>
                    <Trash2 size={18} color={colors.error} />
                  </TouchableOpacity>
                </View>

                {/* Type Selection */}
                <View style={styles.rowButtons}>
                  {(['mcq', 'true-false', 'short-answer'] as const).map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[styles.typeBtn, q.type === type && { backgroundColor: colors.primary }]}
                      onPress={() => handleUpdateQuestionField(qIdx, 'type', type)}
                    >
                      <Text style={[styles.typeText, { color: q.type === type ? 'white' : colors.textSecondary }]}>
                        {type.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TextInput
                  placeholder="Enter the question text"
                  placeholderTextColor={colors.textSecondary}
                  style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
                  value={q.question}
                  onChangeText={(val) => handleUpdateQuestionField(qIdx, 'question', val)}
                />

                {/* Specific option fields */}
                {q.type === 'mcq' && (
                  <View style={{ gap: 8 }}>
                    {q.options.map((opt: string, optIdx: number) => (
                      <TextInput
                        key={optIdx}
                        placeholder={`Option ${optIdx + 1}`}
                        placeholderTextColor={colors.textSecondary}
                        style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
                        value={opt}
                        onChangeText={(val) => handleUpdateOption(qIdx, optIdx, val)}
                      />
                    ))}
                  </View>
                )}

                {q.type === 'short-answer' && (
                  <TextInput
                    placeholder="Rubric expected key phrase / response"
                    placeholderTextColor={colors.textSecondary}
                    style={[styles.textArea, { color: colors.textPrimary, borderColor: colors.border }]}
                    value={q.expectedAnswer}
                    onChangeText={(val) => handleUpdateQuestionField(qIdx, 'expectedAnswer', val)}
                  />
                )}
              </View>
            ))}

            <TouchableOpacity style={[styles.addQBtn, { borderColor: colors.primary }]} onPress={handleAddQuestion}>
              <Plus size={16} color={colors.primary} />
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Add Question</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleSaveDraft}>
              <Save size={18} color="white" />
              <Text style={styles.saveBtnText}>Save Quiz Draft</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.form}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>AI Generator Topic</Text>
            <TextInput
              placeholder="e.g. Backpropagation neural networks"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.card }]}
              value={aiTopic}
              onChangeText={setAiTopic}
            />

            {/* Document RAG selection */}
            {activeTab === 'material' && (
              <View style={{ marginBottom: 16 }}>
                <Text style={[styles.label, { color: colors.textPrimary }]}>Context Document (RAG)</Text>
                {documents.length > 0 ? (
                  <View style={{ gap: 8 }}>
                    {documents.map((doc) => (
                      <TouchableOpacity
                        key={doc.id}
                        style={[
                          styles.docSelectRow,
                          { borderColor: colors.border, backgroundColor: colors.card },
                          selectedDocId === doc.id && { borderColor: colors.primary, backgroundColor: 'rgba(15, 98, 254, 0.05)' }
                        ]}
                        onPress={() => setSelectedDocId(doc.id)}
                      >
                        <BookOpen size={16} color={selectedDocId === doc.id ? colors.primary : colors.textSecondary} />
                        <Text style={[styles.docSelectName, { color: colors.textPrimary }]} numberOfLines={1}>
                          {doc.originalName}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : (
                  <Text style={{ color: colors.textSecondary, fontSize: 13 }}>No files uploaded for this session yet.</Text>
                )}
              </View>
            )}

            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.primary }]} onPress={handleAIGenerate} disabled={loading}>
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Sparkles size={18} color="white" />
                  <Text style={styles.saveBtnText}>Generate with IBM watsonx</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  form: {
    width: '100%',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
    marginBottom: 16,
  },
  textArea: {
    height: 80,
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
    fontSize: 15,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 14,
  },
  qBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  qBoxHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  qIdxLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  rowButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  typeBtn: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    backgroundColor: 'rgba(255,255,255,0.02)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  addQBtn: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 10,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  saveBtn: {
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  saveBtnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  docSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  docSelectName: {
    fontSize: 13,
    flex: 1,
  },
});
