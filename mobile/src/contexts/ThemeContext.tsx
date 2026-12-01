import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ThemeColors {
  background: string;
  card: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  primary: string;
  primaryGradient: string[];
  accent: string;
  success: string;
  warning: string;
  error: string;
}

const darkColors: ThemeColors = {
  background: '#0d1117',
  card: '#161b22',
  border: 'rgba(255,255,255,0.08)',
  textPrimary: '#e6edf3',
  textSecondary: '#8b949e',
  primary: '#0f62fe',
  primaryGradient: ['#0f62fe', '#8a3ffc'],
  accent: '#8a3ffc',
  success: '#24a148',
  warning: '#f1c21b',
  error: '#da1e28',
};

const lightColors: ThemeColors = {
  background: '#f4f4f4',
  card: '#ffffff',
  border: 'rgba(0,0,0,0.08)',
  textPrimary: '#161616',
  textSecondary: '#525252',
  primary: '#0f62fe',
  primaryGradient: ['#0f62fe', '#8a3ffc'],
  accent: '#8a3ffc',
  success: '#24a148',
  warning: '#f1c21b',
  error: '#da1e28',
};

interface ThemeContextType {
  theme: 'dark' | 'light';
  colors: ThemeColors;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const systemScheme = useColorScheme();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    AsyncStorage.getItem('theme').then((savedTheme) => {
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setTheme(savedTheme);
      } else if (systemScheme) {
        setTheme(systemScheme);
      }
    });
  }, [systemScheme]);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    AsyncStorage.setItem('theme', nextTheme);
  };

  const colors = theme === 'dark' ? darkColors : lightColors;

  return (
    <ThemeContext.Provider value={{ theme, colors, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};
