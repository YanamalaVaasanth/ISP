import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

const getDevApiUrl = () => {
  // Automatically retrieve the local IP of the running Expo Packager server
  const hostUri = Constants.expoConfig?.hostUri;
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    return `http://${ip}:3001/api`;
  }
  // Android Emulator fallback to host loopback
  return 'http://10.0.2.2:3001/api';
};

export const API_URL = __DEV__ 
  ? getDevApiUrl() 
  : 'https://classpulse-ai-production-domain.com/api';

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

apiClient.interceptors.request.use(async (config) => {
  try {
    const token = await SecureStore.getItemAsync('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (error) {
    console.error('Failed to read auth token', error);
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export const authApi = {
  register: (data: any) => apiClient.post('/auth/register', data).then(res => res.data),
  login: (data: any) => apiClient.post('/auth/login', data).then(res => res.data),
  getProfile: () => apiClient.get('/auth/profile').then(res => res.data),
  updateProfile: (data: any) => apiClient.put('/auth/profile', data).then(res => res.data),
};

export const classApi = {
  create: (data: any) => apiClient.post('/classes', data).then(res => res.data),
  list: () => apiClient.get('/classes').then(res => res.data),
  get: (id: string) => apiClient.get(`/classes/${id}`).then(res => res.data),
  start: (id: string) => apiClient.put(`/classes/${id}/start`).then(res => res.data),
  end: (id: string) => apiClient.put(`/classes/${id}/end`).then(res => res.data),
  findByCode: (code: string) => apiClient.get(`/classes/join/${code}`).then(res => res.data),
};

export const attendanceApi = {
  join: (data: any) => apiClient.post('/attendance/join', data).then(res => res.data),
  get: (sessionId: string) => apiClient.get(`/attendance/${sessionId}`).then(res => res.data),
};

export const analyticsApi = {
  overview: () => apiClient.get('/analytics/overview').then(res => res.data),
  attendance: () => apiClient.get('/analytics/attendance').then(res => res.data),
  understanding: () => apiClient.get('/analytics/understanding').then(res => res.data),
  topics: () => apiClient.get('/analytics/topics').then(res => res.data),
};

export const aiApi = {
  generateReport: (sessionId: string) => apiClient.post('/ai/report', { sessionId }).then(res => res.data),
  getReport: (sessionId: string) => apiClient.get(`/ai/report/${sessionId}`).then(res => res.data),
  getStudentReport: (sessionId: string) => apiClient.get(`/ai/student-report/${sessionId}`).then(res => res.data),
  getRecommendations: (sessionId: string) => apiClient.post('/ai/recommendations', { sessionId }).then(res => res.data),
  analyzeQuestions: (sessionId: string) => apiClient.post('/ai/analyze-questions', { sessionId }).then(res => res.data),
};

export const interventionApi = {
  start: (data: any) => apiClient.post('/interventions', data).then(res => res.data),
  complete: (id: string, postScore: number) => apiClient.post(`/interventions/${id}/complete`, { postScore }).then(res => res.data),
  getBySession: (sessionId: string) => apiClient.get(`/interventions/${sessionId}`).then(res => res.data),
  getResults: (sessionId: string) => apiClient.get(`/interventions/${sessionId}/results`).then(res => res.data),
};

export const quizApi = {
  generate: (data: any) => apiClient.post('/quiz/generate', data).then(res => res.data),
  submit: (id: string, data: any) => apiClient.post(`/quiz/${id}/submit`, data).then(res => res.data),
  getResults: (sessionId: string) => apiClient.get(`/quiz/${sessionId}`).then(res => res.data),
  getQuestions: (quizId: string) => apiClient.get(`/quiz/questions/${quizId}`).then(res => res.data),

  // Enhanced Quiz system APIs
  create: (data: any) => apiClient.post('/quiz/create', data).then(res => res.data),
  generateAI: (data: any) => apiClient.post('/quiz/generate-ai', data).then(res => res.data),
  generateFromMaterial: (data: any) => apiClient.post('/quiz/generate-from-material', data).then(res => res.data),
  getDrafts: () => apiClient.get('/quiz/drafts').then(res => res.data),
  listBySession: (sessionId: string) => apiClient.get(`/quiz/list/${sessionId}`).then(res => res.data),
  getAvailable: (sessionId: string) => apiClient.get(`/quiz/available/${sessionId}`).then(res => res.data),
  updateQuestions: (id: string, questions: any[]) => apiClient.put(`/quiz/${id}/questions`, { questions }).then(res => res.data),
  publish: (id: string) => apiClient.post(`/quiz/${id}/publish`).then(res => res.data),
  submitFull: (id: string, data: any) => apiClient.post(`/quiz/${id}/submit-full`, data).then(res => res.data),
  getStudentResults: (id: string, studentId: string) => apiClient.get(`/quiz/${id}/results/${studentId}`).then(res => res.data),
  getAnalytics: (id: string) => apiClient.get(`/quiz/${id}/analytics`).then(res => res.data),
  getReviewQueue: () => apiClient.get('/quiz/review/queue').then(res => res.data),
  overrideScore: (evalId: string, score: number, reason: string) => apiClient.put(`/quiz/evaluation/${evalId}/override`, { score, reason }).then(res => res.data),
};

export const documentApi = {
  list: (sessionId: string) => apiClient.get(`/documents/session/${sessionId}`).then(res => res.data),
  upload: (sessionId: string, formData: any) => apiClient.post(`/documents/upload/${sessionId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then(res => res.data),
};

export const tutorApi = {
  query: (data: any) => apiClient.post('/tutor/query', data).then(res => res.data),
};

export const mlApi = {
  predictIntervention: (sessionId: string) => apiClient.post('/ml/predict-intervention', { sessionId }).then(res => res.data),
  predictTopicDifficulty: (topic: string, subject: string) => apiClient.post('/ml/predict-topic-difficulty', { topic, subject }).then(res => res.data),
  getModelPerformance: () => apiClient.get('/ml/model-performance').then(res => res.data),
};

export default apiClient;
