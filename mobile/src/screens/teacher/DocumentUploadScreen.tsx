import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { documentApi } from '../../services/api';
import { Upload, FileText, Trash2, BookOpen } from 'lucide-react-native';
import * as DocumentPicker from 'expo-document-picker';

export default function DocumentUploadScreen({ route }: any) {
  const { sessionId } = route.params || {};
  const { colors } = useTheme();

  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const list = await documentApi.list(sessionId);
      setDocuments(list);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sessionId) {
      fetchDocuments();
    }
  }, [sessionId]);

  const handlePickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'text/plain'],
        copyToCacheDirectory: true,
      });

      if (result.canceled) return;

      const fileAsset = result.assets[0];
      
      // Perform Multipart Upload
      setUploading(true);
      const formData = new FormData();
      formData.append('file', {
        uri: fileAsset.uri,
        name: fileAsset.name,
        type: fileAsset.mimeType || 'application/octet-stream',
      } as any);

      await documentApi.upload(sessionId, formData);
      Alert.alert('Success', 'Document uploaded and indexed successfully into RAG database!');
      fetchDocuments();
    } catch (e: any) {
      Alert.alert('Upload Failed', e.message || 'Could not upload selected file.');
    } finally {
      setUploading(false);
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.cardLeft}>
        <FileText size={20} color={colors.primary} />
        <View style={styles.textWrapper}>
          <Text style={[styles.fileName, { color: colors.textPrimary }]} numberOfLines={1}>
            {item.originalName}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
            {(item.size / 1024 / 1024).toFixed(2)} MB • Chunks: {item.chunkCount || 0}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Upload button header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.uploadBtn, { backgroundColor: colors.primary }]}
          onPress={handlePickDocument}
          disabled={uploading}
        >
          {uploading ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Upload size={18} color="white" />
              <Text style={styles.uploadBtnText}>Upload PDF / Text Document</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {loading && documents.length === 0 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={documents}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <BookOpen size={48} color={colors.textSecondary} style={{ marginBottom: 16 }} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>No Session Files</Text>
              <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
                Materials uploaded here are parsed and vectorized automatically to ground the student AI Tutor queries.
              </Text>
            </View>
          }
        />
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
  header: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  uploadBtn: {
    height: 50,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  uploadBtnText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '700',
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
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  textWrapper: {
    marginLeft: 12,
    flex: 1,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '600',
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
    paddingHorizontal: 20,
  },
});
