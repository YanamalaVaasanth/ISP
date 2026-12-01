import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { documentApi, API_URL } from '../../services/api';
import { BookOpen, FileText, Download, Clock } from 'lucide-react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export default function StudentMaterialsScreen({ route }: any) {
  const { sessionId } = route.params || {};
  const { colors } = useTheme();

  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    documentApi.list(sessionId)
      .then(setDocuments)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [sessionId]);

  const handleDownload = async (doc: any) => {
    setDownloadingId(doc.id);
    try {
      const fileUri = `${FileSystem.documentDirectory}${doc.originalName}`;
      const downloadUrl = `${API_URL.replace('/api', '')}/api/documents/download/${doc.id}`;
      
      const downloadResult = await FileSystem.downloadAsync(downloadUrl, fileUri);
      
      if (downloadResult.status === 200) {
        Alert.alert(
          'Download Complete',
          `Downloaded: ${doc.originalName}`,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open / Share', onPress: () => Sharing.shareAsync(downloadResult.uri) }
          ]
        );
      } else {
        throw new Error(`Server returned HTTP ${downloadResult.status}`);
      }
    } catch (e: any) {
      Alert.alert('Download Error', e.message || 'Failed to download file.');
    } finally {
      setDownloadingId(null);
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.cardLeft}>
        <View style={[styles.iconWrapper, { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: colors.border }]}>
          <FileText size={20} color="#78a9ff" />
        </View>
        <View style={styles.textWrapper}>
          <Text style={[styles.fileName, { color: colors.textPrimary }]} numberOfLines={1}>
            {item.originalName}
          </Text>
          <View style={styles.metaRow}>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
              {(item.size / 1024 / 1024).toFixed(2)} MB
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>•</Text>
            <View style={styles.timeRow}>
              <Clock size={12} color={colors.textSecondary} />
              <Text style={{ color: colors.textSecondary, fontSize: 12, marginLeft: 4 }}>
                {new Date(item.uploadedAt).toLocaleDateString()}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.downloadBtn, { borderColor: colors.border }]}
        onPress={() => handleDownload(item)}
        disabled={downloadingId !== null}
      >
        {downloadingId === item.id ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <Download size={18} color={colors.textPrimary} />
        )}
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={documents}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <BookOpen size={48} color={colors.textSecondary} style={{ marginBottom: 16 }} />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Materials Shared Yet</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Documents uploaded during this session will appear here.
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
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textWrapper: {
    marginLeft: 12,
    flex: 1,
  },
  fileName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  downloadBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.02)',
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
