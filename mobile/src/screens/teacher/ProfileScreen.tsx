import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { User, Mail, BookOpen, Sun, Moon, LogOut } from 'lucide-react-native';

export default function ProfileScreen() {
  const { teacher, logout } = useAuth();
  const { theme, colors, toggleTheme } = useTheme();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.scrollContent}>
      {/* User info */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.avatar, { backgroundColor: 'rgba(15, 98, 254, 0.1)' }]}>
          <User size={32} color={colors.primary} />
        </View>
        <Text style={[styles.name, { color: colors.textPrimary }]}>{teacher?.name || 'Instructor'}</Text>
        <Text style={[styles.dept, { color: colors.textSecondary }]}>{teacher?.department || 'Department'}</Text>
      </View>

      {/* Details list */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Teacher Details</Text>
        
        {/* Email */}
        <View style={styles.detailRow}>
          <Mail size={18} color={colors.textSecondary} />
          <View style={styles.detailTextWrapper}>
            <Text style={{ color: colors.textSecondary, fontSize: 11 }}>Email Address</Text>
            <Text style={[styles.detailVal, { color: colors.textPrimary }]}>{teacher?.email || 'N/A'}</Text>
          </View>
        </View>

        {/* Subjects list */}
        <View style={styles.detailRow}>
          <BookOpen size={18} color={colors.textSecondary} />
          <View style={styles.detailTextWrapper}>
            <Text style={{ color: colors.textSecondary, fontSize: 11 }}>Configured Course Subjects</Text>
            <Text style={[styles.detailVal, { color: colors.textPrimary }]}>
              {teacher?.subjects?.join(', ') || 'None configured'}
            </Text>
          </View>
        </View>
      </View>

      {/* Action links */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Application Settings</Text>

        {/* Toggle Theme */}
        <TouchableOpacity style={styles.actionRow} onPress={toggleTheme}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {theme === 'dark' ? <Sun size={18} color={colors.warning} /> : <Moon size={18} color={colors.primary} />}
            <Text style={[styles.actionText, { color: colors.textPrimary }]}>
              {theme === 'dark' ? 'Light Theme Mode' : 'Dark Theme Mode'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Logout */}
        <TouchableOpacity style={styles.actionRow} onPress={logout}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <LogOut size={18} color={colors.error} />
            <Text style={[styles.actionText, { color: colors.error }]}>Teacher Logout</Text>
          </View>
        </TouchableOpacity>
      </View>
    </ScrollView>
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
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  name: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  dept: {
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 16,
    width: '100%',
    textAlign: 'left',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  detailTextWrapper: {
    marginLeft: 14,
    flex: 1,
  },
  detailVal: {
    fontSize: 14,
    marginTop: 2,
    fontWeight: '600',
  },
  actionRow: {
    width: '100%',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
