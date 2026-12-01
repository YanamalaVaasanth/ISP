import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, ActivityIndicator, Alert, SafeAreaView, ScrollView } from 'react-native';
import { useSocket } from '../../contexts/SocketContext';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { quizApi } from '../../services/api';
import { CheckCircle2, AlertTriangle, XCircle, HelpCircle, MessageSquare, BookOpen, LogOut, Radio, Brain, FileText, FileQuestion } from 'lucide-react-native';
import MicroQuizComponent from './MicroQuizComponent';
import QuizAttemptComponent from './QuizAttemptComponent';
import QuizResultComponent from './QuizResultComponent';

export default function LiveFeedbackScreen({ navigation, route }: any) {
  const { sessionId } = route.params || {};
  const { colors } = useTheme();
  const { clearStudentSession } = useAuth();
  const {
    joinAsStudent, sendFeedback, sendQuestion, currentFeedback, lectureEnded,
    activeQuiz, screenShareActive, connected
  } = useSocket();

  const [questionModal, setQuestionModal] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [submittingQuestion, setSubmittingQuestion] = useState(false);

  // Quiz Attempt states
  const [quizDetails, setQuizDetails] = useState<any>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [quizResultData, setQuizResultData] = useState<any>(null);
  const [attemptingQuiz, setAttemptingQuiz] = useState(false);
  const [viewingResult, setViewingResult] = useState(false);

  useEffect(() => {
    if (sessionId) {
      joinAsStudent(sessionId);
    }
  }, [sessionId]);

  // Sync active quiz broadcasted by teacher
  useEffect(() => {
    if (activeQuiz?.quizId) {
      const fetchQuiz = async () => {
        try {
          setLoadingQuiz(true);
          const data = await quizApi.getQuestions(activeQuiz.quizId);
          setQuizDetails(data);
          setQuizSubmitted(false);
          setQuizResultData(null);
          setAttemptingQuiz(true);
        } catch (error) {
          console.error('Failed to load quiz details', error);
        } finally {
          setLoadingQuiz(false);
        }
      };
      fetchQuiz();
    } else {
      setQuizDetails(null);
      setAttemptingQuiz(false);
    }
  }, [activeQuiz]);

  const handleFeedback = (response: 'understand' | 'need-example' | 'dont-understand') => {
    if (!sessionId) return;
    sendFeedback(sessionId, response);
  };

  const handleSendQuestion = async () => {
    if (!questionText.trim()) return;
    setSubmittingQuestion(true);
    try {
      sendQuestion(sessionId, questionText.trim());
      setQuestionText('');
      setQuestionModal(false);
      Alert.alert('Success', 'Question submitted anonymously!');
    } catch (e) {
      Alert.alert('Error', 'Failed to submit question.');
    } finally {
      setSubmittingQuestion(false);
    }
  };

  const handleExit = () => {
    Alert.alert('Exit Class', 'Are you sure you want to exit the current session?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Exit',
        style: 'destructive',
        onPress: async () => {
          await clearStudentSession();
        },
      },
    ]);
  };

  const handleQuizComplete = (result: any) => {
    setQuizResultData(result);
    setQuizSubmitted(true);
    setViewingResult(true);
  };

  if (lectureEnded) {
    return (
      <SafeAreaView style={[styles.centeredContainer, { backgroundColor: colors.background }]}>
        <View style={styles.cardWrapper}>
          <Text style={styles.largeEmoji}>📚</Text>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Lecture Ended</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Thank you for participating! The instructor has closed this session.
          </Text>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.primary, width: '100%', marginTop: 20 }]}
            onPress={() => navigation.navigate('StudentReport', { sessionId })}
          >
            <Text style={styles.buttonText}>View Your Study Report</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (attemptingQuiz && quizDetails) {
    const isFullQuiz = quizDetails.duration !== undefined;
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        {viewingResult && quizResultData ? (
          <QuizResultComponent
            result={quizResultData}
            quiz={quizDetails}
            onClose={() => {
              setViewingResult(false);
              setAttemptingQuiz(false);
            }}
          />
        ) : quizSubmitted ? (
          <View style={styles.centeredContainer}>
            <Text style={styles.largeEmoji}>⏱️</Text>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Quiz Submitted!</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary, marginBottom: 16 }]}>
              Waiting for the teacher to complete the quiz session...
            </Text>
            {quizResultData && (
              <TouchableOpacity
                style={[styles.button, { backgroundColor: colors.primary }]}
                onPress={() => setViewingResult(true)}
              >
                <Text style={styles.buttonText}>View Results</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : isFullQuiz ? (
          <QuizAttemptComponent
            quiz={quizDetails}
            studentId={localStorage.getItem('studentId') || 'anonymous-student'}
            studentName={localStorage.getItem('studentName') || 'Student'}
            onComplete={handleQuizComplete}
            onClose={() => setAttemptingQuiz(false)}
          />
        ) : (
          <MicroQuizComponent
            quiz={quizDetails}
            mode="student"
            onComplete={(answers) => {
              // Direct micro-quiz submit
              setQuizSubmitted(true);
            }}
          />
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header bar */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <Radio size={20} color={connected ? colors.success : colors.textSecondary} />
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Live Session</Text>
        </View>
        <TouchableOpacity style={styles.exitButton} onPress={handleExit}>
          <LogOut size={20} color={colors.error} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Screen sharing stream notice */}
        {screenShareActive ? (
          <View style={[styles.alertCard, { backgroundColor: 'rgba(15, 98, 254, 0.1)', borderColor: colors.primary }]}>
            <Text style={[styles.alertTitle, { color: '#78a9ff' }]}>● Screen Stream Active</Text>
            <Text style={[styles.alertText, { color: colors.textPrimary }]}>
              The instructor is currently sharing their screen. You can view the live feed on your portal page.
            </Text>
          </View>
        ) : null}

        {/* Live Feedback Prompts */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>How is your understanding?</Text>
          <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
            Your response is completely anonymous. Click a button to update your instructor.
          </Text>

          {/* Understand */}
          <TouchableOpacity
            style={[
              styles.feedbackBtn,
              currentFeedback === 'understand'
                ? { backgroundColor: colors.success }
                : { backgroundColor: colors.card, borderColor: colors.border }
            ]}
            onPress={() => handleFeedback('understand')}
          >
            <CheckCircle2 size={24} color={currentFeedback === 'understand' ? 'white' : colors.success} />
            <Text style={[styles.feedbackLabel, { color: currentFeedback === 'understand' ? 'white' : colors.textPrimary }]}>
              I Understand
            </Text>
          </TouchableOpacity>

          {/* Need Example */}
          <TouchableOpacity
            style={[
              styles.feedbackBtn,
              currentFeedback === 'need-example'
                ? { backgroundColor: colors.warning }
                : { backgroundColor: colors.card, borderColor: colors.border }
            ]}
            onPress={() => handleFeedback('need-example')}
          >
            <HelpCircle size={24} color={currentFeedback === 'need-example' ? 'black' : colors.warning} />
            <Text style={[styles.feedbackLabel, { color: currentFeedback === 'need-example' ? 'black' : colors.textPrimary }]}>
              Need Example
            </Text>
          </TouchableOpacity>

          {/* Don't Understand */}
          <TouchableOpacity
            style={[
              styles.feedbackBtn,
              currentFeedback === 'dont-understand'
                ? { backgroundColor: colors.error }
                : { backgroundColor: colors.card, borderColor: colors.border }
            ]}
            onPress={() => handleFeedback('dont-understand')}
          >
            <XCircle size={24} color={currentFeedback === 'dont-understand' ? 'white' : colors.error} />
            <Text style={[styles.feedbackLabel, { color: currentFeedback === 'dont-understand' ? 'white' : colors.textPrimary }]}>
              Don't Understand
            </Text>
          </TouchableOpacity>
        </View>

        {/* Ask Question Card */}
        <TouchableOpacity
          style={[styles.questionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => setQuestionModal(true)}
        >
          <MessageSquare size={24} color={colors.primary} />
          <View style={styles.questionTextWrapper}>
            <Text style={[styles.questionTitle, { color: colors.textPrimary }]}>Ask an Anonymous Question</Text>
            <Text style={[styles.questionDesc, { color: colors.textSecondary }]}>
              Ask questions without sharing your identity.
            </Text>
          </View>
        </TouchableOpacity>
      </ScrollView>

      {/* Anonymous Question Modal */}
      <Modal visible={questionModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Ask Question</Text>
            <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
              Your question is completely anonymous. The instructor will see it on their dashboard.
            </Text>

            <TextInput
              multiline
              numberOfLines={4}
              placeholder="Type your question here..."
              placeholderTextColor={colors.textSecondary}
              style={[styles.textArea, { color: colors.textPrimary, borderColor: colors.border }]}
              value={questionText}
              onChangeText={setQuestionText}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, { borderColor: colors.border }]}
                onPress={() => setQuestionModal(false)}
              >
                <Text style={{ color: colors.textPrimary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                onPress={handleSendQuestion}
                disabled={submittingQuestion || !questionText.trim()}
              >
                {submittingQuestion ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={{ color: 'white', fontWeight: '700' }}>Submit</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centeredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  cardWrapper: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: '#161b22',
  },
  largeEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  exitButton: {
    padding: 6,
  },
  content: {
    padding: 20,
  },
  alertCard: {
    borderWidth: 1,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  alertTitle: {
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 6,
  },
  alertText: {
    fontSize: 13,
    lineHeight: 18,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    marginBottom: 20,
    lineHeight: 18,
  },
  feedbackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 60,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  feedbackLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 16,
  },
  questionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    padding: 18,
  },
  questionTextWrapper: {
    marginLeft: 16,
    flex: 1,
  },
  questionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  questionDesc: {
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    borderRadius: 20,
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 13,
    marginBottom: 16,
    lineHeight: 18,
  },
  textArea: {
    height: 120,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 15,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalBtn: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
  },
  button: {
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
  },
});
