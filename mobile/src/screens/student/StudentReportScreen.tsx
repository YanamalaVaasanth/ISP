import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { aiApi } from '../../services/api';
import { FileText, BookOpen, AlertCircle, CheckCircle, ArrowRight, Brain } from 'lucide-react-native';

export default function StudentReportScreen({ route, navigation }: any) {
  const { sessionId } = route.params || {};
  const { colors } = useTheme();
  const { clearStudentSession } = useAuth();
  
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    aiApi.getStudentReport(sessionId)
      .then(setReport)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [sessionId]);

  const handleFinish = async () => {
    await clearStudentSession();
    navigation.replace('Login');
  };

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!report) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textPrimary }}>Report not available yet.</Text>
        <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary, marginTop: 16 }]} onPress={handleFinish}>
          <Text style={{ color: 'white', fontWeight: '700' }}>Back to Start</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Intro */}
        <View style={styles.introCard}>
          <View style={[styles.iconBox, { backgroundColor: 'rgba(15, 98, 254, 0.1)' }]}>
            <FileText size={32} color={colors.primary} />
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Class Summary Report</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Your personalized performance metrics and revision plan
          </Text>
        </View>

        {/* Stats Summary */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Class Participation</Text>
          <View style={styles.statsRow}>
            <View style={styles.statCol}>
              <Text style={[styles.statNum, { color: colors.primary }]}>{report.attendanceDuration || 0}m</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Attendance</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statCol}>
              <Text style={[styles.statNum, { color: colors.accent }]}>{report.feedbackGivenCount || 0}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Live Feedback</Text>
            </View>
          </View>
        </View>

        {/* Strong Concepts */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.titleRow}>
            <CheckCircle size={18} color={colors.success} />
            <Text style={[styles.cardTitle, { color: colors.textPrimary, marginLeft: 8 }]}>Concepts You Mastered</Text>
          </View>
          {report.strongConcepts?.length > 0 ? (
            <View style={styles.badgeRow}>
              {report.strongConcepts.map((c: string, idx: number) => (
                <View key={idx} style={[styles.badge, { backgroundColor: 'rgba(36, 161, 72, 0.08)' }]}>
                  <Text style={[styles.badgeText, { color: colors.success }]}>{c}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>No concept analysis available.</Text>
          )}
        </View>

        {/* Weak Concepts */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.titleRow}>
            <AlertCircle size={18} color={colors.warning} />
            <Text style={[styles.cardTitle, { color: colors.textPrimary, marginLeft: 8 }]}>Concepts Needing Revision</Text>
          </View>
          {report.weakConcepts?.length > 0 ? (
            <View style={styles.badgeRow}>
              {report.weakConcepts.map((c: string, idx: number) => (
                <View key={idx} style={[styles.badge, { backgroundColor: 'rgba(241, 194, 27, 0.08)' }]}>
                  <Text style={[styles.badgeText, { color: colors.warning }]}>{c}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>Great job! No revision alerts detected.</Text>
          )}
        </View>

        {/* Recommended Resources */}
        {report.recommendedResources?.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.titleRow}>
              <BookOpen size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary, marginLeft: 8 }]}>Study Materials & Links</Text>
            </View>
            <View style={{ gap: 10 }}>
              {report.recommendedResources.map((res: string, idx: number) => (
                <View key={idx} style={styles.resourceRow}>
                  <ArrowRight size={14} color={colors.textSecondary} />
                  <Text style={[styles.resourceText, { color: colors.textPrimary }]}>{res}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* AI Revision notes */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.titleRow}>
            <Brain size={18} color={colors.accent} />
            <Text style={[styles.cardTitle, { color: colors.textPrimary, marginLeft: 8 }]}>AI Study & Revision Notes</Text>
          </View>
          <Text style={[styles.notesText, { color: colors.textPrimary }]}>
            {report.revisionNotes || 'No notes generated.'}
          </Text>
        </View>

        {/* Finish Button */}
        <TouchableOpacity style={[styles.btn, { backgroundColor: colors.primary }]} onPress={handleFinish}>
          <Text style={styles.btnText}>Finish Session</Text>
        </TouchableOpacity>
      </ScrollView>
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
    padding: 24,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  introCard: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconBox: {
    width: 64,
    height: 64,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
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
    fontSize: 12,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  resourceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  resourceText: {
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  notesText: {
    fontSize: 14,
    lineHeight: 22,
  },
  btn: {
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  btnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
});
