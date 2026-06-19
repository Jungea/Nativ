import { useState, useEffect } from 'react';
import { useUser } from '../hooks/useUser';
import { supabase } from '../lib/supabase';
import { LEVEL_INFO, Level } from '../types';
import { LevelBadge } from '../components/LevelBadge';
import { BottomNav } from '../components/BottomNav';

interface LevelProgress {
  level: Level;
  total: number;
  passed: number;
  avgScore: number;
}

export function Progress() {
  const { user } = useUser();
  const [levelProgress, setLevelProgress] = useState<LevelProgress[]>([]);
  const [totalSessions, setTotalSessions] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchProgress();
  }, [user]);

  async function fetchProgress() {
    const { data: progressData } = await supabase
      .from('progress')
      .select('*')
      .eq('user_id', user?.id);

    const { count } = await supabase
      .from('chat_sessions')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user?.id)
      .eq('completed', true);

    setTotalSessions(count || 0);

    if (progressData) {
      const byLevel: Record<number, { total: number; passed: number; scoreSum: number }> = {};
      progressData.forEach((p: { level: number; passed: boolean; score: number }) => {
        if (!byLevel[p.level]) byLevel[p.level] = { total: 0, passed: 0, scoreSum: 0 };
        byLevel[p.level].total++;
        if (p.passed) byLevel[p.level].passed++;
        byLevel[p.level].scoreSum += p.score;
      });

      const result: LevelProgress[] = Object.entries(byLevel).map(([level, data]) => ({
        level: parseInt(level) as Level,
        total: data.total,
        passed: data.passed,
        avgScore: data.total > 0 ? (data.scoreSum / data.total) * 100 : 0,
      }));

      setLevelProgress(result.sort((a, b) => a.level - b.level));
    }
    setLoading(false);
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="bg-white px-4 pt-8 pb-4 shadow-sm">
        <h1 className="text-lg font-bold text-gray-800">성장 📈</h1>
        <p className="text-gray-500 text-sm">나의 영어 여정</p>
      </div>

      <div className="px-4 mt-4">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-white rounded-2xl p-4 shadow-sm text-center">
            <p className="text-3xl font-bold text-blue-500">{totalSessions}</p>
            <p className="text-xs text-gray-400 mt-1">대화 횟수</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm text-center">
            <p className="text-3xl font-bold text-purple-500">Lv{user.current_level}</p>
            <p className="text-xs text-gray-400 mt-1">현재 레벨</p>
          </div>
        </div>

        {/* Current level card */}
        <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-4 mb-4 text-white">
          <p className="text-sm opacity-80 mb-1">현재 나의 레벨은...</p>
          <div className="flex items-center gap-3">
            <span className="text-4xl">{LEVEL_INFO[user.current_level].emoji}</span>
            <div>
              <p className="text-xl font-bold">{LEVEL_INFO[user.current_level].name}</p>
              <p className="text-sm opacity-80">{LEVEL_INFO[user.current_level].age}살 수준</p>
            </div>
          </div>
        </div>

        {/* Level progress */}
        <h2 className="font-semibold text-gray-700 mb-3">레벨 히스토리</h2>
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map(i => <div key={i} className="h-16 bg-white rounded-xl animate-pulse" />)}
          </div>
        ) : levelProgress.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <p>아직 기록이 없어요. 대화를 시작해보세요! 💬</p>
          </div>
        ) : (
          <div className="space-y-2">
            {levelProgress.map(lp => (
              <div key={lp.level} className="bg-white rounded-xl p-3 shadow-sm flex items-center gap-3">
                <LevelBadge level={lp.level} size="sm" />
                <div className="flex-1">
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-400 rounded-full"
                      style={{ width: `${lp.avgScore}%` }}
                    />
                  </div>
                </div>
                <span className="text-sm font-medium text-gray-600">{Math.round(lp.avgScore)}%</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
