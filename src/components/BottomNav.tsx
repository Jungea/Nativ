import { useLocation, useNavigate } from 'react-router-dom';

const tabs = [
  { path: '/', icon: '🏠', label: '오늘' },
  { path: '/review', icon: '📝', label: '복습' },
  { path: '/progress', icon: '📈', label: '성장' },
];

export function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-white border-t border-gray-100 flex z-50">
      {tabs.map(tab => {
        const isActive = location.pathname === tab.path;
        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            className={`flex-1 flex flex-col items-center py-2.5 gap-0.5 transition-colors ${
              isActive ? 'text-blue-600' : 'text-gray-400'
            }`}
          >
            <span className="text-xl">{tab.icon}</span>
            <span className="text-xs font-medium">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
