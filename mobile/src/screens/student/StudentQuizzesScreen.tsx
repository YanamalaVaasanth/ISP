import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { quizApi } from '../../services/api';
import { FileQuestion, CheckCircle2, ChevronRight, Play } from 'lucide-react-native';
import QuizAttemptComponent from './QuizAttemptComponent';
import QuizResultComponent from './QuizResultComponent';

export default function StudentQuizzesScreen({ route }: any) {
  const { sessionId } = route.params || {};
  const { colors } = useTheme();
  const { studentInfo } = useAuth();
  const studentId = studentInfo?.id || 'anonymous-student';
  const studentName = studentInfo?.name || 'Student';

  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [attempts, setAttempts] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  // Modal quiz views
  const [activeQuiz, setActiveQuiz] = useState<any | null>(null);
  const [activeResult, setActiveResult] = useState<any | null>(null);

  const loadData = async () => {
    try {
      const available = await quizApi.getAvailable(sessionId);
      setQuizzes(available);

      const attemptStatus: Record<string, any> = {};
      await Promise.all(available.map(async (q: any) => {
        try {
          const res = await quizApi.getStudentResults(q.id, studentId);
          if (res) attemptStatus[q.id] = res;
        } catch (e) {
          // No attempt
        }
      }));
      setAttempts(attemptStatus);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sessionId) {
      loadData();
    }
  }, [sessionId]);

  const handleQuizComplete = (result: any) => {
    setAttempts(prev => ({ ...prev, [result.quizId]: result }));
    setActiveResult(result);
    setActiveQuiz(null);
  };

  const renderItem = ({ item }: { item: any }) => {
    const attempt = attempts[item.id];
    const isCompleted = attempt !== undefined;

    return (
      <View style={[
        styles.card,
        { backgroundColor: colors.card },
        isCompleted ? { borderColor: 'rgba(36, 161, 72, 0.2)' } : { borderColor: colors.border }
      ]}>
        <View style={styles.cardLeft}>
          <View style={[
            styles.iconWrapper,
            { backgroundColor: isCompleted ? 'rgba(36, 161, 72, 0.05)' : 'rgba(15, 98, 254, 0.05)' }
          ]}>
            {isCompleted ? (
              <CheckCircle2 size={20} color={colors.success} />
            ) : (
              <FileQuestion size={20} color={colors.primary} />
            )}
          </View>
          <View style={styles.textWrapper}>
            <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={styles.metaRow}>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                {item.questionCount} Questions
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>•</Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12, textTransform: 'capitalize' }}>
                {item.difficulty}
              </Text>
              {isCompleted && (
                <>
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>•</Text>
                  <Text style={{ color: colors.success, fontSize: 12, fontWeight: '700' }}>
                    Score: {attempt.totalScore} / {attempt.maxPossibleScore}
                  </Text>
                </>
              )}
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[
            styles.actionBtn,
            isCompleted ? { backgroundColor: 'rgba(255,255,255,0.04)' } : { backgroundColor: colors.primary }
          ]}
          onPress={() => {
            if (isCompleted) {
              setActiveResult(attempt);
            } else {
              // Load full quiz details
              quizApi.getAvailable(sessionId).then((available) => {
                const matched = available.find((q: any) => q.id === item.id);
                if (matched) setActiveQuiz(matched);
              });
            }
          }}
        >
          {isCompleted ? (
            <ChevronRight size={18} color={colors.textPrimary} />
          ) : (
            <Play size={14} color="white" />
          )}
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (activeQuiz) {
    return (
      <QuizAttemptComponent
        quiz={activeQuiz}
        studentId={studentId}
        studentName={studentName}
        onComplete={handleQuizComplete}
        onClose={() => setActiveQuiz(null)}
      />
    );
  }

  if (activeResult) {
    const quiz = quizzes.find(q => q.id === activeResult.quizId);
    return (
      <QuizResultComponent
        result={activeResult}
        quiz={quiz}
        onClose={() => setActiveResult(null)}
      />
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={quizzes}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <FileQuestion size={48} color={colors.textSecondary} style={{ marginBottom: 16 }} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Quizzes Published</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Session quizzes published by your instructor will display here.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 20,
    flexGrow: 1,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textWrapper: {
    marginLeft: 12,
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
});
