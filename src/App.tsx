import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from '@/store/authStore';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ChatPage } from '@/pages/ChatPage';
import { Spinner } from '@/components/ui/Spinner';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading, hydrateFromSession } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    const restore = async () => {
      const restored = await hydrateFromSession();
      if (!restored) navigate('/login', { replace: true });
    };
    if (!isAuthenticated) {
      void restore();
    }
  }, [isAuthenticated, hydrateFromSession, navigate]);

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-surface">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="lg" />
          <p className="text-text-muted text-xs font-mono">Restoring session…</p>
        </div>
      </div>
    );
  }

  return isAuthenticated ? <>{children}</> : null;
}

function GuestRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <Navigate to="/chat" replace /> : <>{children}</>;
}

export function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#1a1e2a',
            color: '#e8eaf0',
            border: '1px solid #1f2433',
            fontFamily: '"IBM Plex Mono", monospace',
            fontSize: '12px',
          },
          success: {
            iconTheme: { primary: '#00e5a0', secondary: '#0d0f14' },
          },
          error: {
            iconTheme: { primary: '#ff4d6d', secondary: '#0d0f14' },
          },
        }}
      />
      <Routes>
        <Route
          path="/login"
          element={
            <GuestRoute>
              <LoginPage />
            </GuestRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestRoute>
              <RegisterPage />
            </GuestRoute>
          }
        />
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <ChatPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
