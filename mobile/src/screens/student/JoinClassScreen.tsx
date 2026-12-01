import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, ScrollView, Platform, ActivityIndicator } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { attendanceApi } from '../../services/api';
import { GraduationCap, ArrowLeft, Hash, User, BookOpen } from 'lucide-react-native';

export default function JoinClassScreen({ navigation }: any) {
  const { setStudentSession } = useAuth();
  const { colors } = useTheme();

  const [classCode, setClassCode] = useState('');
  const [name, setName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [semester, setSemester] = useState('1');
  const [section, setSection] = useState('A');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleJoin = async () => {
    if (!classCode.trim() || !name.trim() || !rollNumber.trim() || !department.trim() || !semester.trim() || !section.trim()) {
      setError('Please fill in all fields');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await attendanceApi.join({
        classCode: classCode.trim().toUpperCase(),
        name: name.trim(),
        rollNumber: rollNumber.trim(),
        department: department.trim(),
        semester: parseInt(semester, 10),
        section: section.trim(),
      });
      // Store session locally and navigate to the LiveFeedback page
      await setStudentSession(result.studentId, result.name, result.rollNumber);
      navigation.replace('StudentLive', { sessionId: result.sessionId });
    } catch (e: any) {
      setError(e.response?.data?.error || e.message || 'Failed to join lecture session. Check class code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        {/* Back Button */}
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.replace('Login')}>
          <ArrowLeft size={24} color={colors.textPrimary} />
        </TouchableOpacity>

        {/* Brand */}
        <View style={styles.brandContainer}>
          <GraduationCap size={44} color={colors.primary} />
          <Text style={[styles.title, { color: colors.textPrimary }]}>Join Class Session</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Enter class code to mark attendance and join activities
          </Text>
        </View>

        {error ? <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text> : null}

        {/* Class Code */}
        <View style={[styles.inputWrapper, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Hash size={20} color={colors.textSecondary} style={styles.inputIcon} />
          <TextInput
            placeholder="Class Code (e.g. 8PGATT)"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.textPrimary }]}
            value={classCode}
            onChangeText={setClassCode}
            autoCapitalize="characters"
            autoCorrect={false}
          />
        </View>

        {/* Student Name */}
        <View style={[styles.inputWrapper, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <User size={20} color={colors.textSecondary} style={styles.inputIcon} />
          <TextInput
            placeholder="Your Full Name"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.textPrimary }]}
            value={name}
            onChangeText={setName}
            autoCorrect={false}
          />
        </View>

        {/* Roll Number */}
        <View style={[styles.inputWrapper, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Hash size={20} color={colors.textSecondary} style={styles.inputIcon} />
          <TextInput
            placeholder="Roll Number (e.g. CS2101)"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.textPrimary }]}
            value={rollNumber}
            onChangeText={setRollNumber}
            autoCapitalize="characters"
            autoCorrect={false}
          />
        </View>

        {/* Department */}
        <View style={[styles.inputWrapper, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <BookOpen size={20} color={colors.textSecondary} style={styles.inputIcon} />
          <TextInput
            placeholder="Department (e.g. CSE)"
            placeholderTextColor={colors.textSecondary}
            style={[styles.input, { color: colors.textPrimary }]}
            value={department}
            onChangeText={setDepartment}
            autoCorrect={false}
          />
        </View>

        {/* Semester & Section Row */}
        <View style={styles.row}>
          <View style={[styles.inputWrapperHalf, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TextInput
              placeholder="Semester (1-8)"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.textPrimary }]}
              value={semester}
              onChangeText={setSemester}
              keyboardType="number-pad"
            />
          </View>
          <View style={[styles.inputWrapperHalf, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TextInput
              placeholder="Section (e.g. A)"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, { color: colors.textPrimary }]}
              value={section}
              onChangeText={setSection}
              autoCapitalize="characters"
            />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: colors.primary }]}
          onPress={handleJoin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Join Class & Mark Attendance</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    padding: 24,
    justifyContent: 'center',
    flexGrow: 1,
  },
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 20,
    zIndex: 10,
    padding: 8,
  },
  brandContainer: {
    alignItems: 'center',
    marginTop: 60,
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    marginTop: 12,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    height: '100%',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  inputWrapperHalf: {
    width: '48%',
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  button: {
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
});
