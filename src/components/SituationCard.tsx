import { Situation } from '../types';
import { useNavigate } from 'react-router-dom';

interface Props {
  situation: Situation;
  progress?: number; // 0-100
}

export function SituationCard({ situation, progress = 0 }: Props) {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate(`/chat/${situation.id}`)}
      className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 active:scale-[0.98] transition-transform cursor-pointer"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <h3 className="font-semibold text-gray-800 text-base mb-1">{situation.title}</h3>
          <p className="text-gray-500 text-sm leading-relaxed">{situation.description}</p>
        </div>
        <span className="text-2xl flex-shrink-0">{progress >= 80 ? '✅' : '💬'}</span>
      </div>
      {situation.key_expressions.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {situation.key_expressions.slice(0, 3).map((expr, i) => (
            <span key={i} className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">
              {expr}
            </span>
          ))}
        </div>
      )}
      {progress > 0 && (
        <div className="mt-3">
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-400 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
