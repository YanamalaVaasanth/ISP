import React from 'react';
import { Navigate, useParams, Outlet, useLocation } from 'react-router-dom';
import StudentSidebar from './StudentSidebar';
import { useSocket } from '../../contexts/SocketContext';

export default function StudentLayout() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { lectureEnded } = useSocket();
  const location = useLocation();

  // If no sessionId is in the URL, student has not joined a class yet, redirect to /join
  if (!sessionId) {
    return <Navigate to="/join" replace />;
  }

  // When lecture ends, redirect to the LiveFeedback page which shows the ended screen
  const isOnLiveFeedback = location.pathname.startsWith(`/student/live/`);
  if (lectureEnded && !isOnLiveFeedback) {
    return <Navigate to={`/student/live/${sessionId}`} replace />;
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <StudentSidebar />
      <main style={{ flex: 1, padding: '32px 40px', background: 'var(--bg-primary)', minWidth: 0 }}>
        <Outlet />
      </main>
    </div>
  );
}
