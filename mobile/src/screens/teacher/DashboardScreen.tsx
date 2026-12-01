import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert, SafeAreaView } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { classApi } from '../../services/api';
import { Plus, Radio, Play, ChevronRight, BookOpen, Clock, Calendar } from 'lucide-react-native';
import { useIsFocused } from '@react-navigation/native';

export default function DashboardScreen({ navigation }: any) {
  const { colors } = useTheme();
  const { teacher } = useAuth();
  const isFocused = useIsFocused();

  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchClasses = async () => {
    try {
      const list = await classApi.list();
      setClasses(list);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isFocused) {
      fetchClasses();
    }
  }, [isFocused]);

  const handleStartSession = async (cls: any) => {
    try {
      setLoading(true);
      const result = await classApi.start(cls.id);
      Alert.alert('Session Started', `Class code is ${result.code}. Click proceed to enter the control room.`, [
        {
          text: 'Proceed',
          onPress: () => navigation.navigate('LiveDashboard', {
            sessionId: result.activeSessionId,
            className: cls.name
          })
        }
      ]);
      fetchClasses();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to start session.');
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }: { item: any }) => {
    const isLive = item.activeSessionId !== null && item.activeSessionId !== undefined;

    return (
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: isLive ? colors.success : colors.border }]}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <View style={[styles.subjectIcon, { backgroundColor: 'rgba(15, 98, 254, 0.05)' }]}>
              <BookOpen size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.classTitle, { color: colors.textPrimary }]}>{item.name}</Text>
              <Text style={[styles.classCode, { color: colors.textSecondary }]}>Code: {item.code}</Text>
            </View>
          </View>
          {isLive && (
            <View style={[styles.liveBadge, { backgroundColor: 'rgba(36, 161, 72, 0.1)' }]}>
              <Radio size={12} color={colors.success} />
              <Text style={[styles.liveText, { color: colors.success }]}>Live</Text>
            </View>
          )}
        </View>

        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Clock size={14} color={colors.textSecondary} />
            <Text style={[styles.metaText, { color: colors.textSecondary }]}>Sem {item.semester} • Sec {item.section}</Text>
          </View>
        </View>

        <View style={styles.cardActions}>
          {isLive ? (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.success }]}
              onPress={() => navigation.navigate('LiveDashboard', {
                sessionId: item.activeSessionId,
                className: item.name
              })}
            >
              <Text style={styles.actionBtnText}>Enter Live room</Text>
              <ChevronRight size={16} color="white" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.primary }]}
              onPress={() => handleStartSession(item)}
            >
              <Text style={styles.actionBtnText}>Start Live Lecture</Text>
              <Play size={14} color="white" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  if (loading && classes.length === 0) {
    return (
      <SafeAreaView style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header Info */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.welcome, { color: colors.textSecondary }]}>Welcome back,</Text>
          <Text style={[styles.teacherName, { color: colors.textPrimary }]}>{teacher?.name || 'Instructor'}</Text>
        </View>
        <TouchableOpacity
          style={[styles.createBtn, { backgroundColor: colors.primary }]}
          onPress={() => navigation.navigate('CreateClass')}
        >
          <Plus size={20} color="white" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={classes}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <BookOpen size={48} color={colors.textSecondary} style={{ marginBottom: 16 }} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Classes Added Yet</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Create your first class to start tracking attendance and classroom analytics in real-time.
            </Text>
          </View>
        }
      />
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
  welcome: {
    fontSize: 14,
  },
  teacherName: {
    fontSize: 22,
    fontWeight: '800',
  },
  createBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 20,
    flexGrow: 1,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  subjectIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  classTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  classCode: {
    fontSize: 12,
    marginTop: 2,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  liveText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metaRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 13,
  },
  cardActions: {
    width: '100%',
  },
  actionBtn: {
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  actionBtnText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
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
    paddingHorizontal: 20,
  },
});
