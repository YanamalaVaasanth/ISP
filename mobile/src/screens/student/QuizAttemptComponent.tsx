import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { quizApi } from '../../services/api';
import { ArrowLeft, ArrowRight, Clock, CheckCircle2 } from 'lucide-react-native';

interface QuizAttemptProps {
  quiz: any;
  studentId: string;
  studentName: string;
  onComplete: (result: any) => void;
  onClose: () => void;
}

export default function QuizAttemptComponent({ quiz, studentId, studentName, onComplete, onClose }: QuizAttemptProps) {
  const { colors } = useTheme();
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(quiz.duration * 60); // in seconds
  const [submitting, setSubmitting] = useState(false);

  const questions = quiz.questions || [];
  const currentQuestion = questions[currentIndex];

  // Countdown timer
  useEffect(() => {
    if (timeLeft <= 0) {
      handleSubmit(true);
      return;
    }
    const interval = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft]);

  const handleSelectAnswer = (ansVal: string) => {
    setAnswers(prev => ({ ...prev, [currentQuestion.id]: ansVal }));
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleSubmit = async (autoSubmit = false) => {
    if (!autoSubmit) {
      // Validate all answered
      const unansweredCount = questions.length - Object.keys(answers).length;
      if (unansweredCount > 0) {
        Alert.alert(
          'Unanswered Questions',
          `You have ${unansweredCount} unanswered questions. Are you sure you want to submit?`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Submit Anyway', onPress: () => performSubmit() }
          ]
        );
        return;
      }
      
      Alert.alert(
        'Submit Quiz',
        'Are you sure you want to finish and submit your quiz answers?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Submit', onPress: () => performSubmit() }
        ]
      );
    } else {
      performSubmit();
    }
  };

  const performSubmit = async () => {
    setSubmitting(true);
    try {
      // Format answers to match backend expectations
      const formattedAnswers = Object.entries(answers).map(([qId, ansVal]) => {
        const questionObj = questions.find((q: any) => q.id === qId);
        return {
          questionId: qId,
          questionType: questionObj?.type || 'mcq',
          answer: ansVal
        };
      });

      const response = await quizApi.submitFull(quiz.id, {
        studentId,
        studentName,
        answers: formattedAnswers
      });
      onComplete(response);
    } catch (e: any) {
      Alert.alert('Submission Error', e.message || 'Failed to submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuit = () => {
    Alert.alert(
      'Abandon Quiz',
      'Are you sure you want to quit? Your current answers will be lost.',
      [
        { text: 'Keep Taking', style: 'default' },
        { text: 'Quit', style: 'destructive', onPress: onClose }
      ]
    );
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  if (submitting) {
    return (
      <View style={[styles.centeredContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textPrimary }]}>Grading and submitting quiz...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header with timer */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity style={styles.quitBtn} onPress={handleQuit}>
          <Text style={{ color: colors.textSecondary }}>Quit</Text>
        </TouchableOpacity>
        <View style={styles.timerWrapper}>
          <Clock size={16} color={timeLeft < 60 ? colors.error : colors.textSecondary} />
          <Text style={[styles.timerText, { color: timeLeft < 60 ? colors.error : colors.textPrimary }]}>
            {formatTime(timeLeft)}
          </Text>
        </View>
        <TouchableOpacity style={[styles.submitBtn, { backgroundColor: colors.primary }]} onPress={() => handleSubmit(false)}>
          <Text style={{ color: 'white', fontWeight: '700' }}>Submit</Text>
        </TouchableOpacity>
      </View>

      {/* Progress Line */}
      <View style={styles.progressBarWrapper}>
        <View style={[styles.progressBar, {
          backgroundColor: colors.primary,
          width: `${((currentIndex + 1) / questions.length) * 100}%`
        }]} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Question Info */}
        <Text style={[styles.qProgress, { color: colors.textSecondary }]}>
          QUESTION {currentIndex + 1} OF {questions.length}
        </Text>

        <Text style={[styles.qText, { color: colors.textPrimary }]}>
          {currentQuestion.question}
        </Text>

        {/* Input Types */}
        {currentQuestion.type === 'mcq' && (
          <View style={styles.optionsWrapper}>
            {currentQuestion.options.map((opt: string, optIdx: number) => {
              const isSelected = answers[currentQuestion.id] === String(optIdx);
              return (
                <TouchableOpacity
                  key={optIdx}
                  style={[
                    styles.optBtn,
                    { borderColor: colors.border, backgroundColor: colors.card },
                    isSelected && { borderColor: colors.primary, backgroundColor: 'rgba(15, 98, 254, 0.05)' }
                  ]}
                  onPress={() => handleSelectAnswer(String(optIdx))}
                >
                  <View style={[styles.radioDot, { borderColor: colors.border }, isSelected && { borderColor: colors.primary, backgroundColor: colors.primary }]} />
                  <Text style={[styles.optText, { color: colors.textPrimary }]}>{opt}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {currentQuestion.type === 'true-false' && (
          <View style={styles.rowButtons}>
            <TouchableOpacity
              style={[
                styles.halfBtn,
                { borderColor: colors.border, backgroundColor: colors.card },
                answers[currentQuestion.id] === 'true' && { borderColor: colors.success, backgroundColor: 'rgba(36, 161, 72, 0.05)' }
              ]}
              onPress={() => handleSelectAnswer('true')}
            >
              <Text style={[styles.optText, { color: colors.textPrimary }]}>True</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.halfBtn,
                { borderColor: colors.border, backgroundColor: colors.card },
                answers[currentQuestion.id] === 'false' && { borderColor: colors.error, backgroundColor: 'rgba(218, 30, 40, 0.05)' }
              ]}
              onPress={() => handleSelectAnswer('false')}
            >
              <Text style={[styles.optText, { color: colors.textPrimary }]}>False</Text>
            </TouchableOpacity>
          </View>
        )}

        {currentQuestion.type === 'short-answer' && (
          <View style={styles.textAreaWrapper}>
            <TextInput
              multiline
              numberOfLines={6}
              placeholder="Type your explanation / answer here..."
              placeholderTextColor={colors.textSecondary}
              style={[styles.textArea, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.card }]}
              value={answers[currentQuestion.id] || ''}
              onChangeText={handleSelectAnswer}
            />
            <Text style={[styles.charLimit, { color: colors.textSecondary }]}>
              {(answers[currentQuestion.id] || '').length} characters entered
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Navigation Footer */}
      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <TouchableOpacity
          disabled={currentIndex === 0}
          style={[styles.navBtn, currentIndex === 0 && { opacity: 0.3 }]}
          onPress={handlePrev}
        >
          <ArrowLeft size={20} color={colors.textPrimary} />
          <Text style={[styles.navBtnText, { color: colors.textPrimary, marginLeft: 6 }]}>Previous</Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={currentIndex === questions.length - 1}
          style={[styles.navBtn, currentIndex === questions.length - 1 && { opacity: 0.3 }]}
          onPress={handleNext}
        >
          <Text style={[styles.navBtnText, { color: colors.textPrimary, marginRight: 6 }]}>Next</Text>
          <ArrowRight size={20} color={colors.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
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
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  quitBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  timerWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timerText: {
    fontSize: 16,
    fontWeight: '700',
  },
  submitBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  progressBarWrapper: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.05)',
    width: '100%',
  },
  progressBar: {
    height: '100%',
  },
  content: {
    padding: 24,
  },
  qProgress: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 8,
  },
  qText: {
    fontSize: 20,
    fontWeight: '700',
    lineHeight: 28,
    marginBottom: 24,
  },
  optionsWrapper: {
    gap: 12,
  },
  optBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  radioDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    marginRight: 16,
  },
  optText: {
    fontSize: 16,
    flex: 1,
  },
  rowButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfBtn: {
    width: '48%',
    height: 80,
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textAreaWrapper: {
    width: '100%',
  },
  textArea: {
    height: 160,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    textAlignVertical: 'top',
    marginBottom: 8,
  },
  charLimit: {
    fontSize: 12,
    textAlign: 'right',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  navBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
