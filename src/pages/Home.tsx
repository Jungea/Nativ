import { useState, useEffect } from 'react';
import { useUser } from '../hooks/useUser';
import { supabase } from '../lib/supabase';
import { Situation, LEVEL_INFO } from '../types';
import { SituationCard } from '../components/SituationCard';
import { LevelBadge } from '../components/LevelBadge';
import { BottomNav } from '../components/BottomNav';

export function Home() {
  const { user, signOut } = useUser();
  const [situations, setSituations] = useState<Situation[]>([]);
  const [loading, setLoading] = useState(true);
  const [progressMap, setProgressMap] = useState<Record<string, number>>({});

  useEffect(() => {
    if (user) {
      fetchSituations();
      fetchProgress();
    }
  }, [user]);

  async function fetchSituations() {
    const { data } = await supabase
      .from('situations')
      .select('*')
      .eq('level', user?.current_level)
      .order('created_at');
    setSituations(data || []);
    setLoading(false);
  }

  async function fetchProgress() {
    const { data } = await supabase
      .from('progress')
      .select('*')
      .eq('user_id', user?.id)
      .eq('level', user?.current_level);

    if (data) {
      const map: Record<string, number> = {};
      data.forEach((p: { situation_id: string; score: number }) => {
        map[p.situation_id] = p.score * 100;
      });
      setProgressMap(map);
    }
  }

  if (!user) return null;
  const levelInfo = LEVEL_INFO[user.current_level];

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <div className="bg-white px-4 pt-8 pb-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-lg font-bold text-gray-800">Nativ 🌍</h1>
          <button onClick={signOut} className="text-xs text-gray-400">로그아웃</button>
        </div>
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <div className={`w-14 h-14 rounded-2xl ${levelInfo.bgColor} flex items-center justify-center text-3xl`}>
              {levelInfo.emoji}
            </div>
            <div>
              <p className="text-gray-500 text-xs mb-1">안녕, {user.username}! 👋</p>
              <LevelBadge level={user.current_level} size="md" />
              <p className="text-gray-500 text-xs mt-1">{levelInfo.age}살 수준</p>
            </div>
          </div>
        </div>
      </div>

      {/* Today's situations */}
      <div className="px-4 mt-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-700">오늘의 상황</h2>
          <span className="text-xs text-gray-400">{situations.filter(s => (progressMap[s.id] || 0) >= 80).length}/{situations.length} 완료</span>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-white rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : situations.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-4xl mb-2">🎉</p>
            <p className="font-medium">모든 상황 완료!</p>
            <p className="text-sm mt-1">곧 더 추가될 예정이에요</p>
          </div>
        ) : (
          <div className="space-y-3">
            {situations.map(situation => (
              <SituationCard
                key={situation.id}
                situation={situation}
                progress={progressMap[situation.id] || 0}
              />
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
