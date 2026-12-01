import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { CheckCircle2, XCircle, ArrowLeft, RefreshCw, Sparkles, BookOpen } from 'lucide-react-native';

interface QuizResultProps {
  result: any;
  quiz: any;
  onClose: () => void;
}

export default function QuizResultComponent({ result, quiz, onClose }: QuizResultProps) {
  const { colors } = useTheme();

  const answers = result.answers || [];
  const questions = quiz.questions || [];
  const percentage = Math.round(result.percentage || 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header bar */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity style={styles.backBtn} onPress={onClose}>
          <ArrowLeft size={20} color={colors.textPrimary} />
          <Text style={[styles.backBtnText, { color: colors.textPrimary }]}>Exit Results</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Results</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Score Card */}
        <View style={[styles.scoreCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.scoreCircle, { borderColor: percentage >= 70 ? colors.success : percentage >= 40 ? colors.warning : colors.error }]}>
            <Text style={[styles.scorePercent, { color: colors.textPrimary }]}>{percentage}%</Text>
            <Text style={[styles.scoreLabel, { color: colors.textSecondary }]}>Final Score</Text>
          </View>
          <View style={styles.scoreStats}>
            <Text style={[styles.scoreStatText, { color: colors.textPrimary }]}>
              Points: <Text style={{ fontWeight: '700' }}>{result.totalScore} / {result.maxPossibleScore}</Text>
            </Text>
            <Text style={[styles.scoreStatText, { color: colors.textSecondary }]}>
              Time Taken: {Math.round(result.timeTaken / 60)} mins
            </Text>
          </View>
        </View>

        {/* Questions review */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Question Review</Text>

        {questions.map((q: any, idx: number) => {
          const ansResult = answers.find((ans: any) => ans.questionId === q.id);
          const isCorrect = ansResult?.isCorrect;
          const isPending = ansResult?.gradingMethod === 'pending';

          return (
            <View key={q.id} style={[styles.qCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.qHeader}>
                <Text style={[styles.qIndex, { color: colors.textSecondary }]}>QUESTION {idx + 1}</Text>
                {isPending ? (
                  <View style={[styles.badge, { backgroundColor: 'rgba(241, 194, 27, 0.1)' }]}>
                    <RefreshCw size={14} color={colors.warning} />
                    <Text style={[styles.badgeText, { color: colors.warning }]}>AI Grading Pending</Text>
                  </View>
                ) : isCorrect ? (
                  <View style={[styles.badge, { backgroundColor: 'rgba(36, 161, 72, 0.1)' }]}>
                    <CheckCircle2 size={14} color={colors.success} />
                    <Text style={[styles.badgeText, { color: colors.success }]}>Correct</Text>
                  </View>
                ) : (
                  <View style={[styles.badge, { backgroundColor: 'rgba(218, 30, 40, 0.1)' }]}>
                    <XCircle size={14} color={colors.error} />
                    <Text style={[styles.badgeText, { color: colors.error }]}>Incorrect</Text>
                  </View>
                )}
              </View>

              <Text style={[styles.questionText, { color: colors.textPrimary }]}>{q.question}</Text>

              {/* Your answer details */}
              <View style={[styles.ansWrapper, { borderLeftColor: isPending ? colors.warning : isCorrect ? colors.success : colors.error }]}>
                <Text style={[styles.ansLabel, { color: colors.textSecondary }]}>Your Answer:</Text>
                {q.type === 'mcq' ? (
                  <Text style={[styles.ansText, { color: colors.textPrimary }]}>
                    {q.options[parseInt(ansResult?.answer, 10)] || ansResult?.answer || 'No answer submitted'}
                  </Text>
                ) : (
                  <Text style={[styles.ansText, { color: colors.textPrimary }]}>
                    {ansResult?.answer || 'No answer submitted'}
                  </Text>
                )}
              </View>

              {/* Expected answer details */}
              {!isCorrect && !isPending && (
                <View style={[styles.ansWrapper, { borderLeftColor: colors.border, marginTop: 8 }]}>
                  <Text style={[styles.ansLabel, { color: colors.textSecondary }]}>Expected Answer:</Text>
                  <Text style={[styles.ansText, { color: colors.textPrimary }]}>
                    {q.type === 'mcq' ? q.options[q.correctAnswer] : q.expectedAnswer || 'True'}
                  </Text>
                </View>
              )}

              {/* Explanation */}
              {q.explanation && (
                <View style={styles.expWrapper}>
                  <Text style={[styles.expLabel, { color: colors.textSecondary }]}>Explanation:</Text>
                  <Text style={[styles.expText, { color: colors.textPrimary }]}>{q.explanation}</Text>
                </View>
              )}

              {/* AI evaluation summary details for short answers */}
              {ansResult?.aiEvaluation && (
                <View style={[styles.aiCard, { borderColor: 'rgba(138, 63, 252, 0.2)' }]}>
                  <View style={styles.aiHeader}>
                    <Sparkles size={16} color={colors.accent} />
                    <Text style={[styles.aiTitle, { color: colors.textPrimary }]}>AI Evaluation Feedback</Text>
                  </View>
                  
                  <Text style={[styles.aiFeedback, { color: colors.textPrimary }]}>
                    {ansResult.aiEvaluation.feedback}
                  </Text>

                  {ansResult.aiEvaluation.conceptsCovered?.length > 0 && (
                    <View style={styles.badgeList}>
                      <Text style={[styles.badgeListLabel, { color: colors.textSecondary }]}>Concepts Covered:</Text>
                      <View style={styles.rowBadges}>
                        {ansResult.aiEvaluation.conceptsCovered.map((c: string, idx: number) => (
                          <View key={idx} style={[styles.conceptBadge, { backgroundColor: 'rgba(36, 161, 72, 0.1)' }]}>
                            <Text style={[styles.conceptBadgeText, { color: colors.success }]}>✓ {c}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}

                  {ansResult.aiEvaluation.conceptsMissing?.length > 0 && (
                    <View style={styles.badgeList}>
                      <Text style={[styles.badgeListLabel, { color: colors.textSecondary }]}>Missing Rubric Targets:</Text>
                      <View style={styles.rowBadges}>
                        {ansResult.aiEvaluation.conceptsMissing.map((c: string, idx: number) => (
                          <View key={idx} style={[styles.conceptBadge, { backgroundColor: 'rgba(241, 194, 27, 0.1)' }]}>
                            <Text style={[styles.conceptBadgeText, { color: colors.warning }]}>• {c}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtnText: {
    marginLeft: 8,
    fontSize: 15,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  content: {
    padding: 20,
  },
  scoreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  scoreCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scorePercent: {
    fontSize: 20,
    fontWeight: '800',
  },
  scoreLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginTop: 2,
  },
  scoreStats: {
    marginLeft: 24,
    flex: 1,
  },
  scoreStatText: {
    fontSize: 16,
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  qCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  qHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  qIndex: {
    fontSize: 12,
    fontWeight: '700',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  questionText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    marginBottom: 16,
  },
  ansWrapper: {
    borderLeftWidth: 3,
    paddingLeft: 12,
    marginBottom: 12,
  },
  ansLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  ansText: {
    fontSize: 15,
  },
  expWrapper: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  expLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 2,
  },
  expText: {
    fontSize: 14,
    lineHeight: 20,
  },
  aiCard: {
    marginTop: 16,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    backgroundColor: 'rgba(138, 63, 252, 0.03)',
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  aiTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  aiFeedback: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  badgeList: {
    marginBottom: 10,
  },
  badgeListLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  rowBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  conceptBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  conceptBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
