import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '../services/api';
import { Teacher } from '../types';

interface AuthContextType {
  teacher: Teacher | null;
  token: string | null;
  loading: boolean;
  role: 'teacher' | 'student' | null;
  studentInfo: { id: string; name: string; rollNumber: string } | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { name: string; email: string; password: string; department: string; subjects: string[] }) => Promise<void>;
  logout: () => void;
  setStudentSession: (id: string, name: string, rollNumber: string) => Promise<void>;
  clearStudentSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<'teacher' | 'student' | null>(null);
  const [studentInfo, setStudentInfo] = useState<{ id: string; name: string; rollNumber: string } | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore teacher or student session on startup
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const savedToken = await SecureStore.getItemAsync('token');
        const savedRole = await AsyncStorage.getItem('role');
        
        if (savedToken && savedRole === 'teacher') {
          setToken(savedToken);
          setRole('teacher');
          const profile = await authApi.getProfile();
          setTeacher(profile);
        } else if (savedRole === 'student') {
          const sId = await AsyncStorage.getItem('studentId');
          const sName = await AsyncStorage.getItem('studentName');
          const sRoll = await AsyncStorage.getItem('studentRoll');
          if (sId && sName && sRoll) {
            setStudentInfo({ id: sId, name: sName, rollNumber: sRoll });
            setRole('student');
          }
        }
      } catch (error) {
        console.error('Failed to restore session:', error);
        // Clear broken token if necessary
        await SecureStore.deleteItemAsync('token');
        await AsyncStorage.removeItem('role');
      } finally {
        setLoading(false);
      }
    };
    restoreSession();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await authApi.login({ email, password });
    await SecureStore.setItemAsync('token', data.token);
    await AsyncStorage.setItem('role', 'teacher');
    setToken(data.token);
    setRole('teacher');
    setTeacher(data.teacher);
  }, []);

  const register = useCallback(async (fields: { name: string; email: string; password: string; department: string; subjects: string[] }) => {
    const data = await authApi.register(fields);
    await SecureStore.setItemAsync('token', data.token);
    await AsyncStorage.setItem('role', 'teacher');
    setToken(data.token);
    setRole('teacher');
    setTeacher(data.teacher);
  }, []);

  const logout = useCallback(async () => {
    await SecureStore.deleteItemAsync('token');
    await AsyncStorage.removeItem('role');
    setToken(null);
    setRole(null);
    setTeacher(null);
  }, []);

  const setStudentSession = async (id: string, name: string, rollNumber: string) => {
    await AsyncStorage.setItem('role', 'student');
    await AsyncStorage.setItem('studentId', id);
    await AsyncStorage.setItem('studentName', name);
    await AsyncStorage.setItem('studentRoll', rollNumber);
    setStudentInfo({ id, name, rollNumber });
    setRole('student');
  };

  const clearStudentSession = async () => {
    await AsyncStorage.removeItem('role');
    await AsyncStorage.removeItem('studentId');
    await AsyncStorage.removeItem('studentName');
    await AsyncStorage.removeItem('studentRoll');
    setStudentInfo(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{
      teacher, token, loading, role, studentInfo,
      login, register, logout, setStudentSession, clearStudentSession
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
