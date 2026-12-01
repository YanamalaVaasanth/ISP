import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { HelpCircle } from 'lucide-react-native';

interface MicroQuizProps {
  quiz: any;
  mode?: 'student' | 'teacher';
  onComplete?: (answers: any[]) => void;
}

export default function MicroQuizComponent({ quiz, mode = 'student', onComplete }: MicroQuizProps) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<number | null>(null);

  const question = quiz.questions?.[0] || quiz;
  const options = question.options || [];

  const handleSelect = (idx: number) => {
    if (mode === 'teacher') return;
    setSelected(idx);
    if (onComplete) {
      onComplete([{ questionId: question.id, selectedAnswer: idx }]);
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.header}>
        <HelpCircle size={22} color={colors.primary} />
        <Text style={[styles.headerText, { color: colors.textPrimary }]}>Quick Micro-Quiz</Text>
      </View>

      <Text style={[styles.questionText, { color: colors.textPrimary }]}>
        {question.question}
      </Text>

      <View style={styles.optionsContainer}>
        {options.map((option: string, idx: number) => {
          const isSelected = selected === idx;
          return (
            <TouchableOpacity
              key={idx}
              disabled={mode === 'teacher'}
              style={[
                styles.optionBtn,
                { borderColor: colors.border, backgroundColor: 'rgba(255,255,255,0.02)' },
                isSelected && { backgroundColor: colors.primary, borderColor: colors.primary }
              ]}
              onPress={() => handleSelect(idx)}
            >
              <Text
                style={[
                  styles.optionText,
                  { color: colors.textPrimary },
                  isSelected && { color: 'white', fontWeight: '700' }
                ]}
              >
                {option}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 20,
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  headerText: {
    fontSize: 16,
    fontWeight: '700',
  },
  questionText: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    marginBottom: 20,
  },
  optionsContainer: {
    gap: 12,
  },
  optionBtn: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  optionText: {
    fontSize: 15,
  },
});
