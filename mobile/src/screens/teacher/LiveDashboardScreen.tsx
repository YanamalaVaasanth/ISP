import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, Alert, Modal, ActivityIndicator } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { useSocket } from '../../contexts/SocketContext';
import { quizApi, classApi, documentApi } from '../../services/api';
import { Radio, Users, CheckCircle2, HelpCircle, XCircle, MessageSquare, Play, Square, FileQuestion, BookOpen, Send } from 'lucide-react-native';

export default function LiveDashboardScreen({ route, navigation }: any) {
  const { sessionId, className } = route.params || {};
  const { colors } = useTheme();
  
  const {
    socket, joinAsTeacher, endLecture, sessionState, startQuiz
  } = useSocket();

  const [questions, setQuestions] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [selectedQuizModal, setSelectedQuizModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // Slide Broadcaster states
  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<any | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [broadcastingDoc, setBroadcastingDoc] = useState<any | null>(null);

  useEffect(() => {
    if (sessionId) {
      joinAsTeacher(sessionId);
      
      // Load available quizzes to broadcast
      quizApi.getAvailable(sessionId)
        .then(setQuizzes)
        .catch(console.error);

      // Load uploaded session documents for slide synchronizer
      documentApi.list(sessionId)
        .then(setDocuments)
        .catch(console.error);
    }
  }, [sessionId]);

  // Sync anonymous questions list from Socket
  useEffect(() => {
    if (!socket) return;
    
    // Initial fetch of questions (from server state or local cache)
    if (sessionState?.questions) {
      setQuestions(sessionState.questions);
    }

    socket.on('question:new', (newQuestion: any) => {
      setQuestions(prev => [newQuestion, ...prev]);
    });

    return () => {
      socket.off('question:new');
    };
  }, [socket, sessionState]);

  const handleEndLecture = () => {
    Alert.alert('End Lecture', 'Are you sure you want to end this lecture session?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'End Session',
        style: 'destructive',
        onPress: () => {
          endLecture(sessionId);
          navigation.goBack();
        }
      }
    ]);
  };

  const handleBroadcastQuiz = (quizId: string) => {
    setSelectedQuizModal(false);
    startQuiz(sessionId, quizId);
    Alert.alert('Success', 'Quiz broadcasted to students successfully!');
  };

  const handleSyncSlide = (pageOffset: number) => {
    if (!broadcastingDoc) return;
    const nextPage = Math.max(1, currentPage + pageOffset);
    setCurrentPage(nextPage);
    
    // Emit page synchronization events to students
    socket?.emit('slide:page-sync', {
      sessionId,
      documentId: broadcastingDoc.id,
      pageNumber: nextPage
    });
  };

  const startBroadcastingDoc = (doc: any) => {
    setBroadcastingDoc(doc);
    setCurrentPage(1);
    socket?.emit('slide:broadcast-start', {
      sessionId,
      documentId: doc.id,
      pageNumber: 1
    });
    Alert.alert('Broadcast Started', `Synchronizing slide pages of "${doc.originalName}" to all student viewports.`);
  };

  const stopBroadcastingDoc = () => {
    setBroadcastingDoc(null);
    socket?.emit('slide:broadcast-stop', { sessionId });
  };

  const understandCount = sessionState?.feedback?.understand || 0;
  const exampleCount = sessionState?.feedback?.['need-example'] || 0;
  const dontUnderstandCount = sessionState?.feedback?.['dont-understand'] || 0;
  const totalFeedback = understandCount + exampleCount + dontUnderstandCount;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Session Stats Header */}
        <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.classHeaderName, { color: colors.textPrimary }]}>{className}</Text>
          <View style={styles.sessionSubRow}>
            <Users size={16} color={colors.textSecondary} />
            <Text style={[styles.sessionSubText, { color: colors.textSecondary }]}>
              {sessionState?.activeStudentsCount || 0} Students Active
            </Text>
          </View>
        </View>

        {/* Live Feedback Indicators */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Live Understanding</Text>
        <View style={styles.feedbackRow}>
          <View style={[styles.feedbackBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <CheckCircle2 size={24} color={colors.success} />
            <Text style={[styles.boxCount, { color: colors.textPrimary }]}>{understandCount}</Text>
            <Text style={[styles.boxLabel, { color: colors.textSecondary }]}>Understand</Text>
          </View>

          <View style={[styles.feedbackBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <HelpCircle size={24} color={colors.warning} />
            <Text style={[styles.boxCount, { color: colors.textPrimary }]}>{exampleCount}</Text>
            <Text style={[styles.boxLabel, { color: colors.textSecondary }]}>Need Ex</Text>
          </View>

          <View style={[styles.feedbackBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <XCircle size={24} color={colors.error} />
            <Text style={[styles.boxCount, { color: colors.textPrimary }]}>{dontUnderstandCount}</Text>
            <Text style={[styles.boxLabel, { color: colors.textSecondary }]}>Confused</Text>
          </View>
        </View>

        {/* Mobile Slide / Presentation Broadcaster */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Document & Slide Synchronizer</Text>
        {broadcastingDoc ? (
          <View style={[styles.broadcastingBox, { backgroundColor: 'rgba(36, 161, 72, 0.05)', borderColor: colors.success }]}>
            <Text style={[styles.broadcastingTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              📡 Broadcasting: {broadcastingDoc.originalName}
            </Text>
            <View style={styles.slideControlRow}>
              <TouchableOpacity style={[styles.pageBtn, { borderColor: colors.border }]} onPress={() => handleSyncSlide(-1)}>
                <Text style={[styles.pageBtnText, { color: colors.textPrimary }]}>Prev Page</Text>
              </TouchableOpacity>
              <Text style={[styles.pageNumText, { color: colors.textPrimary }]}>Page {currentPage}</Text>
              <TouchableOpacity style={[styles.pageBtn, { borderColor: colors.border }]} onPress={() => handleSyncSlide(1)}>
                <Text style={[styles.pageBtnText, { color: colors.textPrimary }]}>Next Page</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={[styles.stopBroadcastBtn, { backgroundColor: colors.error }]} onPress={stopBroadcastingDoc}>
              <Text style={{ color: 'white', fontWeight: '700' }}>Stop Slide Sync</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={{ color: colors.textSecondary, fontSize: 13, marginBottom: 12 }}>
              Synchronize an uploaded presentation/document with all student viewports.
            </Text>
            {documents.length > 0 ? (
              <View style={{ gap: 8 }}>
                {documents.map((doc) => (
                  <TouchableOpacity
                    key={doc.id}
                    style={styles.docItemRow}
                    onPress={() => startBroadcastingDoc(doc)}
                  >
                    <BookOpen size={16} color={colors.primary} />
                    <Text style={[styles.docItemName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {doc.originalName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <TouchableOpacity
                style={styles.uploadNavBtn}
                onPress={() => navigation.navigate('DocumentUpload', { sessionId })}
              >
                <Text style={{ color: colors.primary, fontWeight: '600' }}>+ Upload Course Materials</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Live Anonymous Questions List */}
        <View style={styles.qSectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginVertical: 0 }]}>Student Questions</Text>
          <View style={[styles.badgeCount, { backgroundColor: colors.primary }]}>
            <Text style={{ color: 'white', fontSize: 11, fontWeight: '700' }}>{questions.length}</Text>
          </View>
        </View>

        {questions.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <MessageSquare size={32} color={colors.textSecondary} style={{ marginBottom: 8 }} />
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>No student questions submitted yet.</Text>
          </View>
        ) : (
          <View style={styles.questionsContainer}>
            {questions.map((q, idx) => (
              <View key={idx} style={[styles.qItem, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.qText, { color: colors.textPrimary }]}>{q.question || q}</Text>
                <Text style={[styles.qTime, { color: colors.textSecondary }]}>Anonymous • Just now</Text>
              </View>
            ))}
          </View>
        )}

        {/* Floating Action / Controls Footer */}
        <View style={styles.actionsFrame}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.primary }]}
            onPress={() => setSelectedQuizModal(true)}
          >
            <FileQuestion size={18} color="white" />
            <Text style={styles.actionText}>Broadcast Quiz</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.error }]}
            onPress={handleEndLecture}
          >
            <Square size={16} color="white" />
            <Text style={styles.actionText}>End Session</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Quiz selector Modal */}
      <Modal visible={selectedQuizModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Select Quiz to Broadcast</Text>
            {quizzes.length === 0 ? (
              <Text style={{ color: colors.textSecondary, marginBottom: 20 }}>
                No published quizzes available. Add one in the Quiz tab first.
              </Text>
            ) : (
              <FlatList
                data={quizzes}
                keyExtractor={item => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.quizRow, { borderBottomColor: colors.border }]}
                    onPress={() => handleBroadcastQuiz(item.id)}
                  >
                    <Text style={[styles.quizRowTitle, { color: colors.textPrimary }]}>{item.title}</Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                      {item.questionCount} Qs • {item.difficulty}
                    </Text>
                  </TouchableOpacity>
                )}
                style={{ maxHeight: 200, marginBottom: 20 }}
              />
            )}
            <TouchableOpacity
              style={[styles.closeModalBtn, { borderColor: colors.border }]}
              onPress={() => setSelectedQuizModal(false)}
            >
              <Text style={{ color: colors.textPrimary }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  statsCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  classHeaderName: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  sessionSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sessionSubText: {
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
  },
  feedbackRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 24,
  },
  feedbackBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  boxCount: {
    fontSize: 18,
    fontWeight: '800',
    marginVertical: 4,
  },
  boxLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  broadcastingBox: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  broadcastingTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  slideControlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  pageBtn: {
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.02)',
  },
  pageBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  pageNumText: {
    fontSize: 16,
    fontWeight: '700',
  },
  stopBroadcastBtn: {
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  docItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  docItemName: {
    fontSize: 14,
    flex: 1,
  },
  uploadNavBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  qSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  badgeCount: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  questionsContainer: {
    gap: 10,
    marginBottom: 24,
  },
  qItem: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  qText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 6,
  },
  qTime: {
    fontSize: 11,
  },
  actionsFrame: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 10,
  },
  actionBtn: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  actionText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '700',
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
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
  },
  quizRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  quizRowTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  closeModalBtn: {
    borderWidth: 1,
    borderRadius: 10,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
