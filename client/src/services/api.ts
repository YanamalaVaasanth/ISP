const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (networkError) {
    throw new Error('Network error. Please check your connection and try again.');
  }

  if (!response.ok) {
    if (response.status === 401) {
      localStorage.removeItem('token');
      // Redirect to login if token is invalid/expired (avoid infinite loop on login page)
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || error.message || `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}

export const authApi = {
  register: (data: { name: string; email: string; password: string; department: string; subjects: string[] }) =>
    request<{ token: string; teacher: any }>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    request<{ token: string; teacher: any }>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  getProfile: () => request<any>('/auth/profile'),
  updateProfile: (data: any) => request<any>('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
};

export const classApi = {
  create: (data: any) => request<any>('/classes', { method: 'POST', body: JSON.stringify(data) }),
  list: () => request<any[]>('/classes'),
  get: (id: string) => request<any>(`/classes/${id}`),
  start: (id: string) => request<any>(`/classes/${id}/start`, { method: 'PUT' }),
  end: (id: string) => request<any>(`/classes/${id}/end`, { method: 'PUT' }),
  findByCode: (code: string) => request<any>(`/classes/join/${code}`),
};

export const attendanceApi = {
  join: (data: { classCode: string; name: string; rollNumber: string; department: string; semester: number; section: string }) =>
    request<any>('/attendance/join', { method: 'POST', body: JSON.stringify(data) }),
  get: (sessionId: string) => request<any>(`/attendance/${sessionId}`),
  export: async (sessionId: string, format: string) => {
    const response = await fetch(`${API_URL}/attendance/${sessionId}/export?format=${format}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return response;
  },
};

export const analyticsApi = {
  overview: () => request<any>('/analytics/overview'),
  attendance: () => request<any[]>('/analytics/attendance'),
  understanding: () => request<any[]>('/analytics/understanding'),
  topics: () => request<any[]>('/analytics/topics'),
};

export const aiApi = {
  generateReport: (sessionId: string) =>
    request<any>('/ai/report', { method: 'POST', body: JSON.stringify({ sessionId }) }),
  getReport: (sessionId: string) => request<any>(`/ai/report/${sessionId}`),
  getStudentReport: (sessionId: string) => request<any>(`/ai/student-report/${sessionId}`),
  getRecommendations: (sessionId: string) =>
    request<any>('/ai/recommendations', { method: 'POST', body: JSON.stringify({ sessionId }) }),
  analyzeQuestions: (sessionId: string) =>
    request<any>('/ai/analyze-questions', { method: 'POST', body: JSON.stringify({ sessionId }) }),
};

export const interventionApi = {
  start: (data: { sessionId: string; type: string; topic: string; concept?: string; preScore: number }) =>
    request<any>('/interventions', { method: 'POST', body: JSON.stringify(data) }),
  complete: (id: string, postScore: number) =>
    request<any>(`/interventions/${id}/complete`, { method: 'POST', body: JSON.stringify({ postScore }) }),
  getBySession: (sessionId: string) => request<any[]>(`/interventions/${sessionId}`),
  getResults: (sessionId: string) => request<any[]>(`/interventions/${sessionId}/results`),
};

export const quizApi = {
  generate: (data: { sessionId: string; topic: string; concept?: string; difficulty?: string; count?: number }) =>
    request<any>('/quiz/generate', { method: 'POST', body: JSON.stringify(data) }),
  submit: (id: string, data: { quizId: string; sessionId: string; studentId: string; answers: { questionId: string; selectedAnswer: number }[] }) =>
    request<any>(`/quiz/${id}/submit`, { method: 'POST', body: JSON.stringify(data) }),
  getResults: (sessionId: string) => request<any>(`/quiz/${sessionId}`),
  getQuestions: (quizId: string) => request<any>(`/quiz/questions/${quizId}`),

  // New Enhanced Quiz System API Functions
  create: (data: any) => request<any>('/quiz/create', { method: 'POST', body: JSON.stringify(data) }),
  generateAI: (data: any) => request<any>('/quiz/generate-ai', { method: 'POST', body: JSON.stringify(data) }),
  generateFromMaterial: (data: any) => request<any>('/quiz/generate-from-material', { method: 'POST', body: JSON.stringify(data) }),
  getDrafts: () => request<any[]>('/quiz/drafts'),
  listBySession: (sessionId: string) => request<any[]>(`/quiz/list/${sessionId}`),
  getAvailable: (sessionId: string) => request<any[]>(`/quiz/available/${sessionId}`),
  updateQuestions: (id: string, questions: any[]) => request<any>(`/quiz/${id}/questions`, { method: 'PUT', body: JSON.stringify({ questions }) }),
  publish: (id: string) => request<any>(`/quiz/${id}/publish`, { method: 'POST' }),
  submitFull: (id: string, data: any) => request<any>(`/quiz/${id}/submit-full`, { method: 'POST', body: JSON.stringify(data) }),
  getStudentResults: (id: string, studentId: string) => request<any>(`/quiz/${id}/results/${studentId}`),
  getAnalytics: (id: string) => request<any>(`/quiz/${id}/analytics`),
  getReviewQueue: () => request<any[]>('/quiz/review/queue'),
  overrideScore: (evalId: string, score: number, reason: string) => request<any>(`/quiz/evaluation/${evalId}/override`, { method: 'PUT', body: JSON.stringify({ score, reason }) }),
};

export const mlApi = {
  predictIntervention: (sessionId: string) =>
    request<any>('/ml/predict-intervention', { method: 'POST', body: JSON.stringify({ sessionId }) }),
  predictTopicDifficulty: (topic: string, subject: string) =>
    request<any>('/ml/predict-topic-difficulty', { method: 'POST', body: JSON.stringify({ topic, subject }) }),
  getModelPerformance: () => request<any>('/ml/model-performance'),
  train: () => request<any>('/ml/train', { method: 'POST' }),
};

export const studentApi = {
  getMastery: (studentId: string) => request<any[]>(`/student/mastery/${studentId}`),
  getRecommendations: (studentId: string, sessionId: string) =>
    request<any>(`/student/recommendations/${studentId}/${sessionId}`),
  getWeakTopics: (studentId: string) => request<any[]>(`/student/weak-topics/${studentId}`),
  getKnowledgeGraph: () => request<any[]>('/student/knowledge-graph'),
};

export const documentApi = {
  upload: (sessionId: string, file: File) => {
    const formData = new FormData();
    formData.append('document', file);
    formData.append('sessionId', sessionId);
    const token = localStorage.getItem('token');
    return fetch(`${API_URL}/documents/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData,
    }).then(async r => {
      if (!r.ok) {
        const err = await r.json().catch(() => ({ error: 'Upload failed' }));
        throw new Error(err.error || `HTTP ${r.status}`);
      }
      return r.json();
    });
  },
  list: (sessionId: string) => request<any[]>(`/documents/${sessionId}`),
  delete: (documentId: string) => request<any>(`/documents/${documentId}`, { method: 'DELETE' }),
};

export const copilotApi = {
  getAnalysis: (sessionId: string) =>
    request<any>('/ai/copilot', { method: 'POST', body: JSON.stringify({ sessionId }) }),
};
