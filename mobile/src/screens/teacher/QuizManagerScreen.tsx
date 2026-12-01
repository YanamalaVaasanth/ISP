import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, SafeAreaView } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { quizApi } from '../../services/api';
import { FileQuestion, Plus, ChevronRight, Edit2, Play, BarChart3, AlertCircle } from 'lucide-react-native';
import { useIsFocused } from '@react-navigation/native';

export default function QuizManagerScreen({ navigation }: any) {
  const { colors } = useTheme();
  const isFocused = useIsFocused();

  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'draft' | 'published' | 'completed'>('draft');
  const [loading, setLoading] = useState(true);

  const fetchQuizzes = async () => {
    try {
      setLoading(true);
      // Retrieve drafts
      const drafts = await quizApi.getDrafts();
      // For simplicity, we filter list by status
      // In production, we list all teacher quizzes
      setQuizzes(drafts);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isFocused) {
      fetchQuizzes();
    }
  }, [isFocused]);

  const handlePublish = async (quizId: string) => {
    Alert.alert('Publish Quiz', 'Publish this quiz to make it active for student attempts?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Publish',
        onPress: async () => {
          try {
            setLoading(true);
            await quizApi.publish(quizId);
            Alert.alert('Success', 'Quiz published successfully!');
            fetchQuizzes();
          } catch (e: any) {
            Alert.alert('Error', e.message || 'Failed to publish.');
          } finally {
            setLoading(false);
          }
        }
      }
    ]);
  };

  const filteredQuizzes = quizzes.filter(q => {
    if (activeTab === 'draft') return q.status === 'draft';
    if (activeTab === 'published') return q.status === 'published' || q.status === 'active';
    return q.status === 'completed';
  });

  const renderItem = ({ item }: { item: any }) => (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.cardHeader}>
        <View style={[styles.iconBox, { backgroundColor: 'rgba(15, 98, 254, 0.05)' }]}>
          <FileQuestion size={20} color={colors.primary} />
        </View>
        <View style={styles.textWrapper}>
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>{item.title}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Topic: {item.topic}</Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{item.questionCount} Questions</Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>•</Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13, textTransform: 'capitalize' }}>{item.difficulty}</Text>
      </View>

      <View style={styles.actions}>
        {item.status === 'draft' && (
          <>
            <TouchableOpacity
              style={[styles.actionBtn, { borderColor: colors.border }]}
              onPress={() => navigation.navigate('QuizCreator', { quizId: item.id })}
            >
              <Edit2 size={16} color={colors.textPrimary} />
              <Text style={[styles.btnText, { color: colors.textPrimary }]}>Edit Draft</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.primary }]}
              onPress={() => handlePublish(item.id)}
            >
              <Play size={14} color="white" />
              <Text style={[styles.btnText, { color: 'white' }]}>Publish</Text>
            </TouchableOpacity>
          </>
        )}

        {(item.status === 'published' || item.status === 'active') && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.primary, width: '100%' }]}
            onPress={() => navigation.navigate('QuizAnalytics', { quizId: item.id })}
          >
            <BarChart3 size={16} color="white" />
            <Text style={[styles.btnText, { color: 'white' }]}>View Analytics & Review Queue</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>Quiz Manager</Text>
        <TouchableOpacity
          style={[styles.createBtn, { backgroundColor: colors.primary }]}
          onPress={() => navigation.navigate('QuizCreator')}
        >
          <Plus size={20} color="white" />
          <Text style={styles.createBtnText}>Create</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={[styles.tabsRow, { borderBottomColor: colors.border }]}>
        {(['draft', 'published', 'completed'] as const).map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && { borderBottomColor: colors.primary }]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[
              styles.tabText,
              { color: activeTab === tab ? colors.primary : colors.textSecondary },
              activeTab === tab && { fontWeight: '700' }
            ]}>
              {tab.toUpperCase()}S
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* List content */}
      {loading && filteredQuizzes.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredQuizzes}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <AlertCircle size={48} color={colors.textSecondary} style={{ marginBottom: 16 }} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Quizzes Found</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Quizzes in the "{activeTab}" status will display here.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 6,
  },
  createBtnText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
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
    fontWeight: '600',
  },
  listContent: {
    padding: 20,
    flexGrow: 1,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textWrapper: {
    marginLeft: 12,
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  btnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 100,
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
