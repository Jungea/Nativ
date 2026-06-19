import { Level, LEVEL_INFO } from '../types';

interface Props {
  level: Level;
  size?: 'sm' | 'md' | 'lg';
}

export function LevelBadge({ level, size = 'md' }: Props) {
  const info = LEVEL_INFO[level];
  const sizes = {
    sm: 'text-xs px-2 py-0.5',
    md: 'text-sm px-3 py-1',
    lg: 'text-base px-4 py-1.5',
  };

  return (
    <span className={`inline-flex items-center gap-1 rounded-full font-medium ${info.bgColor} ${info.color} ${sizes[size]}`}>
      <span>{info.emoji}</span>
      <span>Lv{level} {info.name}</span>
    </span>
  );
}
