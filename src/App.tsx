import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useUser } from './hooks/useUser';
import { supabase } from './lib/supabase';
import { Auth } from './pages/Auth';
import { Diagnosis } from './pages/Diagnosis';
import { Home } from './pages/Home';
import { Chat } from './pages/Chat';
import { Review } from './pages/Review';
import { Progress } from './pages/Progress';

function AppRoutes() {
  const { user, loading } = useUser();
  const [diagnosed, setDiagnosed] = useState<boolean | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('chat_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('session_type', 'diagnosis')
      .then(({ count }) => setDiagnosed((count ?? 0) > 0));
  }, [user]);

  if (loading || (user && diagnosed === null)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-4xl mb-2">🌍</div>
          <p className="text-gray-400 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Auth />;

  return (
    <Routes>
      <Route path="/" element={diagnosed ? <Home /> : <Navigate to="/diagnosis" replace />} />
      <Route path="/diagnosis" element={<Diagnosis />} />
      <Route path="/chat/:situationId" element={<Chat />} />
      <Route path="/review" element={<Review />} />
      <Route path="/progress" element={<Progress />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
