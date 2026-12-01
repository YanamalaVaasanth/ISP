import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { SocketProvider } from './contexts/SocketContext';
import Sidebar from './components/layout/Sidebar';

// Existing pages
const Login = lazy(() => import('./pages/auth/Login'));
const Dashboard = lazy(() => import('./pages/teacher/Dashboard'));
const CreateLecture = lazy(() => import('./pages/teacher/CreateLecture'));
const ClassDetail = lazy(() => import('./pages/teacher/ClassDetail'));
const MyClasses = lazy(() => import('./pages/teacher/MyClasses'));
const LiveDashboard = lazy(() => import('./pages/teacher/LiveDashboard'));
const Analytics = lazy(() => import('./pages/teacher/Analytics'));
const LectureReport = lazy(() => import('./pages/teacher/LectureReport'));
const Profile = lazy(() => import('./pages/teacher/Profile'));
const JoinClass = lazy(() => import('./pages/student/JoinClass'));
const LiveFeedback = lazy(() => import('./pages/student/LiveFeedback'));
const StudentReport = lazy(() => import('./pages/student/StudentReport'));

// New pages
const DocumentUpload = lazy(() => import('./pages/teacher/DocumentUpload'));
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const QuizManager = lazy(() => import('./pages/teacher/QuizManager'));
const QuizCreator = lazy(() => import('./pages/teacher/QuizCreator'));
const QuizAnalytics = lazy(() => import('./components/ai/QuizAnalytics'));
const StudentLayout = lazy(() => import('./components/layout/StudentLayout'));
const StudentMaterials = lazy(() => import('./pages/student/StudentMaterials'));
const StudentQuizzes = lazy(() => import('./pages/student/StudentQuizzes'));

function Loading() {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      minHeight: '100vh', background: 'var(--bg-primary)',
    }}>
      <div style={{
        width: 40, height: 40,
        border: '3px solid var(--border-color)',
        borderTopColor: 'var(--blue-60)',
        borderRadius: '50%',
      }} className="animate-spin" />
    </div>
  );
}

function ProtectedRoute() {
  const { teacher, loading } = useAuth();
  if (loading) return <Loading />;
  if (!teacher) return <Navigate to="/login" replace />;
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ flex: 1, padding: '32px 40px', background: 'var(--bg-primary)', minWidth: 0 }}>
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

function PublicRoute() {
  const { teacher, loading } = useAuth();
  if (loading) return <Loading />;
  if (teacher) return <Navigate to="/teacher/dashboard" replace />;
  return (
    <Suspense fallback={<Loading />}>
      <Outlet />
    </Suspense>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <SocketProvider>
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 3000,
                style: {
                  background: 'var(--bg-card)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  fontSize: '0.875rem',
                  fontFamily: "'IBM Plex Sans', sans-serif",
                },
              }}
            />
            <Suspense fallback={<Loading />}>
              <Routes>
                {/* Public routes */}
                <Route element={<PublicRoute />}>
                  <Route path="/login" element={<Login />} />
                </Route>

                {/* Student routes (no auth required) */}
                <Route path="/join" element={<JoinClass />} />
                <Route path="/student/dashboard" element={<StudentDashboard />} />

                <Route element={<StudentLayout />}>
                  <Route path="/student/live/:sessionId" element={<LiveFeedback />} />
                  <Route path="/student/report/:sessionId" element={<StudentReport />} />
                  <Route path="/student/materials/:sessionId" element={<StudentMaterials />} />
                  <Route path="/student/quizzes/:sessionId" element={<StudentQuizzes />} />
                </Route>

                {/* Protected teacher routes */}
                <Route element={<ProtectedRoute />}>
                  <Route path="/teacher/dashboard" element={<Dashboard />} />
                  <Route path="/teacher/create" element={<CreateLecture />} />
                  <Route path="/teacher/classes" element={<MyClasses />} />
                  <Route path="/teacher/class/:id" element={<ClassDetail />} />
                  <Route path="/teacher/live/:sessionId" element={<LiveDashboard />} />
                  <Route path="/teacher/analytics" element={<Analytics />} />
                  <Route path="/teacher/report/:sessionId" element={<LectureReport />} />
                  <Route path="/teacher/profile" element={<Profile />} />
                  <Route path="/teacher/documents/:sessionId" element={<DocumentUpload />} />
                  <Route path="/teacher/quizzes" element={<QuizManager />} />
                  <Route path="/teacher/quiz/create" element={<QuizCreator />} />
                  <Route path="/teacher/quiz/:id/edit" element={<QuizCreator />} />
                  <Route path="/teacher/quiz/:id/analytics" element={<QuizAnalytics />} />
                </Route>

                {/* Default redirect */}
                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </Suspense>
          </SocketProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
