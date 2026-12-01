import { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { authApi } from '../services/api';
import { Teacher } from '../types';

interface AuthContextType {
  teacher: Teacher | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { name: string; email: string; password: string; department: string; subjects: string[] }) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<Teacher>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);
  const skipProfileFetch = useRef(false);

  useEffect(() => {
    if (token) {
      if (skipProfileFetch.current) {
        skipProfileFetch.current = false;
        setLoading(false);
        return;
      }
      authApi.getProfile()
        .then(data => setTeacher(data))
        .catch(() => { localStorage.removeItem('token'); setToken(null); })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = useCallback(async (email: string, password: string) => {
    const { token: newToken, teacher: teacherData } = await authApi.login({ email, password });
    localStorage.setItem('token', newToken);
    skipProfileFetch.current = true;
    setToken(newToken);
    setTeacher(teacherData);
  }, []);

  const register = useCallback(async (data: { name: string; email: string; password: string; department: string; subjects: string[] }) => {
    const { token: newToken, teacher: teacherData } = await authApi.register(data);
    localStorage.setItem('token', newToken);
    skipProfileFetch.current = true;
    setToken(newToken);
    setTeacher(teacherData);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setTeacher(null);
  }, []);

  const updateProfile = useCallback(async (data: Partial<Teacher>) => {
    const updated = await authApi.updateProfile(data);
    setTeacher(updated);
  }, []);

  return (
    <AuthContext.Provider value={{ teacher, token, loading, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
