import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { classApi } from '../../services/api';
import { BookOpen, HelpCircle } from 'lucide-react-native';

export default function CreateClassScreen({ navigation }: any) {
  const { colors } = useTheme();

  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [semester, setSemester] = useState('1');
  const [section, setSection] = useState('A');
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!name.trim() || !subject.trim() || !semester.trim() || !section.trim()) {
      Alert.alert('Fields Required', 'Please fill in Name, Subject, Semester, and Section');
      return;
    }

    setLoading(true);
    try {
      await classApi.create({
        name: name.trim(),
        subject: subject.trim(),
        description: description.trim(),
        semester: parseInt(semester, 10),
        section: section.trim().toUpperCase(),
      });
      Alert.alert('Success', 'Class created successfully!', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to create class.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.background }]} keyboardShouldPersistTaps="handled">
      <Text style={[styles.title, { color: colors.textPrimary }]}>Class Details</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Add a course segment to initialize lectures</Text>

      {/* Class Name */}
      <Text style={[styles.label, { color: colors.textPrimary }]}>Class Name *</Text>
      <TextInput
        placeholder="e.g. Advanced AI Seminar"
        placeholderTextColor={colors.textSecondary}
        style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.card }]}
        value={name}
        onChangeText={setName}
      />

      {/* Subject */}
      <Text style={[styles.label, { color: colors.textPrimary }]}>Subject Area *</Text>
      <TextInput
        placeholder="e.g. Computer Science"
        placeholderTextColor={colors.textSecondary}
        style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.card }]}
        value={subject}
        onChangeText={setSubject}
      />

      {/* Description */}
      <Text style={[styles.label, { color: colors.textPrimary }]}>Description (Optional)</Text>
      <TextInput
        multiline
        numberOfLines={3}
        placeholder="Brief description of the course goals..."
        placeholderTextColor={colors.textSecondary}
        style={[styles.textArea, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.card }]}
        value={description}
        onChangeText={setDescription}
      />

      {/* Sem & Sec Row */}
      <View style={styles.row}>
        <View style={styles.halfCol}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>Semester *</Text>
          <TextInput
            placeholder="e.g. 5"
            placeholderTextColor={colors.textSecondary}
            keyboardType="number-pad"
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.card }]}
            value={semester}
            onChangeText={setSemester}
          />
        </View>
        <View style={styles.halfCol}>
          <Text style={[styles.label, { color: colors.textPrimary }]}>Section *</Text>
          <TextInput
            placeholder="e.g. A"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.card }]}
            value={section}
            onChangeText={setSection}
            autoCapitalize="characters"
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.submitBtn, { backgroundColor: colors.primary }]}
        onPress={handleCreate}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.submitBtnText}>Create Course</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    flexGrow: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    marginBottom: 28,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 15,
    marginBottom: 20,
  },
  textArea: {
    height: 100,
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    fontSize: 15,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  halfCol: {
    width: '48%',
  },
  submitBtn: {
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  submitBtnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
});
