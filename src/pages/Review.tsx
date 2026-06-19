import { useState, useEffect } from 'react';
import { useUser } from '../hooks/useUser';
import { supabase } from '../lib/supabase';
import { Feedback } from '../types';
import { BottomNav } from '../components/BottomNav';
import { useSpeech } from '../hooks/useSpeech';

export function Review() {
  const { user } = useUser();
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const { speak } = useSpeech();

  useEffect(() => {
    if (user) fetchFeedbacks();
  }, [user]);

  async function fetchFeedbacks() {
    const { data } = await supabase
      .from('feedback')
      .select('*')
      .eq('user_id', user?.id)
      .order('created_at', { ascending: false })
      .limit(50);
    setFeedbacks(data || []);
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="bg-white px-4 pt-8 pb-4 shadow-sm">
        <h1 className="text-lg font-bold text-gray-800">복습 📝</h1>
        <p className="text-gray-500 text-sm">개선할 표현들</p>
      </div>

      <div className="px-4 mt-4">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-20 bg-white rounded-2xl animate-pulse" />)}
          </div>
        ) : feedbacks.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-2">✨</p>
            <p className="font-medium">아직 피드백이 없어요!</p>
            <p className="text-sm mt-1">대화를 시작하면 피드백을 받을 수 있어요</p>
          </div>
        ) : (
          <div className="space-y-3">
            {feedbacks.map(fb => (
              <div key={fb.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="mb-2">
                  <span className="text-xs text-red-400 font-medium">내가 말한 것</span>
                  <p className="text-sm text-gray-600 mt-0.5">{fb.original_text}</p>
                </div>
                <div className="mb-2">
                  <span className="text-xs text-green-500 font-medium">더 자연스러운 표현</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-sm text-gray-800 font-medium">{fb.better_text}</p>
                    <button
                      onClick={() => speak(fb.better_text)}
                      className="text-blue-400 text-base"
                    >
                      🔊
                    </button>
                  </div>
                </div>
                {fb.explanation && (
                  <p className="text-xs text-gray-400 border-t border-gray-50 pt-2 mt-2">{fb.explanation}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
