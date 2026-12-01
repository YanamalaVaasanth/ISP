import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, TextInput } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { quizApi } from '../../services/api';
import { BarChart3, AlertCircle, RefreshCw, CheckCircle2, ChevronRight, User } from 'lucide-react-native';

export default function QuizAnalyticsScreen({ route }: any) {
  const { quizId } = route.params || {};
  const { colors } = useTheme();

  const [analytics, setAnalytics] = useState<any>(null);
  const [reviewQueue, setReviewQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Override Form states
  const [selectedEval, setSelectedEval] = useState<any | null>(null);
  const [overrideScoreVal, setOverrideScoreVal] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [submittingOverride, setSubmittingOverride] = useState(false);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const [stats, queue] = await Promise.all([
        quizApi.getAnalytics(quizId),
        quizApi.getReviewQueue()
      ]);
      setAnalytics(stats);
      
      // Filter review queue by current quiz questions
      const filteredQueue = queue.filter((item: any) => item.quizId === quizId);
      setReviewQueue(filteredQueue);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (quizId) {
      fetchAnalyticsData();
    }
  }, [quizId]);

  const handleOverrideSubmit = async () => {
    const score = parseFloat(overrideScoreVal);
    if (isNaN(score) || score < 0 || score > selectedEval.maxScore) {
      Alert.alert('Invalid Score', `Please enter a score between 0 and ${selectedEval.maxScore}`);
      return;
    }

    setSubmittingOverride(true);
    try {
      await quizApi.overrideScore(selectedEval.id, score, overrideReason.trim());
      Alert.alert('Success', 'Evaluation score overridden successfully!');
      setSelectedEval(null);
      setOverrideScoreVal('');
      setOverrideReason('');
      fetchAnalyticsData();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to submit override.');
    } finally {
      setSubmittingOverride(false);
    }
  };

  if (loading && !analytics) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const averagePercentage = Math.round(analytics?.averagePercentage || 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Overview Stats */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Performance Overview</Text>
          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <Text style={[styles.statNum, { color: colors.primary }]}>{averagePercentage}%</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Average Score</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={[styles.statNum, { color: colors.success }]}>{analytics?.highestScore || 0}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Highest Score</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={[styles.statNum, { color: colors.error }]}>{analytics?.lowestScore || 0}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Lowest Score</Text>
            </View>
          </View>
          <Text style={[styles.totalAttemptsText, { color: colors.textSecondary }]}>
            Total Attempts: {analytics?.totalAttempts || 0}
          </Text>
        </View>

        {/* Question accuracy bars */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Question Accuracy Breakdown</Text>
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {analytics?.questionStats?.map((qStat: any, idx: number) => {
            const correctness = Math.round(qStat.correctPercentage || 0);
            return (
              <View key={idx} style={styles.qStatRow}>
                <View style={styles.qStatHeader}>
                  <Text style={[styles.qStatName, { color: colors.textPrimary }]} numberOfLines={1}>
                    Q{idx + 1}: {qStat.questionText}
                  </Text>
                  <Text style={[styles.qStatPercent, { color: colors.textSecondary }]}>{correctness}%</Text>
                </View>
                <View style={[styles.barBg, { backgroundColor: 'rgba(255,255,255,0.04)' }]}>
                  <View style={[styles.barFill, {
                    backgroundColor: correctness >= 70 ? colors.success : correctness >= 40 ? colors.warning : colors.error,
                    width: `${correctness}%`
                  }]} />
                </View>
              </View>
            );
          })}
        </View>

        {/* Teacher override/review queue section */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          AI Grading Review Queue ({reviewQueue.length})
        </Text>
        {reviewQueue.length === 0 ? (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, alignItems: 'center', padding: 24 }]}>
            <CheckCircle2 size={32} color={colors.success} style={{ marginBottom: 8 }} />
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>Review queue is empty. Good job!</Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {reviewQueue.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.reviewCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => setSelectedEval(item)}
              >
                <View style={styles.reviewHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <User size={14} color={colors.textSecondary} />
                    <Text style={[styles.reviewStudentName, { color: colors.textPrimary }]}>
                      {item.studentName || 'Student'}
                    </Text>
                  </View>
                  <Text style={{ color: colors.warning, fontSize: 11, fontWeight: '700' }}>
                    Confidence: {Math.round(item.confidence * 100)}%
                  </Text>
                </View>
                <Text style={[styles.reviewQuestionText, { color: colors.textPrimary }]} numberOfLines={2}>
                  Q: {item.questionText}
                </Text>
                <View style={styles.reviewScoreRow}>
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                    AI Score: {item.score} / {item.maxScore}
                  </Text>
                  <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>Tap to Override</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Override score Modal */}
      {selectedEval && (
        <View style={styles.overlayFrame}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Override AI Grading</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12, marginBottom: 12 }} numberOfLines={1}>
              Student: {selectedEval.studentName}
            </Text>
            
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              New Score (Max: {selectedEval.maxScore})
            </Text>
            <TextInput
              keyboardType="numeric"
              placeholder="e.g. 1.5"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
              value={overrideScoreVal}
              onChangeText={setOverrideScoreVal}
            />

            <Text style={[styles.label, { color: colors.textPrimary }]}>Reason for Override</Text>
            <TextInput
              placeholder="e.g. Explained key concept sufficiently"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
              value={overrideReason}
              onChangeText={setOverrideReason}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, { borderColor: colors.border }]}
                onPress={() => setSelectedEval(null)}
              >
                <Text style={{ color: colors.textPrimary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                onPress={handleOverrideSubmit}
                disabled={submittingOverride}
              >
                {submittingOverride ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={{ color: 'white', fontWeight: '700' }}>Save Override</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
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
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 8,
  },
  statCol: {
    alignItems: 'center',
  },
  statNum: {
    fontSize: 24,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  totalAttemptsText: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  qStatRow: {
    marginBottom: 16,
  },
  qStatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  qStatName: {
    fontSize: 13,
    flex: 1,
    marginRight: 10,
  },
  qStatPercent: {
    fontSize: 13,
    fontWeight: '700',
  },
  barBg: {
    height: 8,
    borderRadius: 4,
    width: '100%',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  reviewCard: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reviewStudentName: {
    fontSize: 13,
    fontWeight: '700',
  },
  reviewQuestionText: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },
  reviewScoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  overlayFrame: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 24,
    zIndex: 10,
  },
  modalCard: {
    borderRadius: 20,
    padding: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 15,
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
});
