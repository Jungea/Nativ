export type Level = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface LevelInfo {
  level: Level;
  name: string;
  age: string;
  color: string;
  bgColor: string;
  emoji: string;
}

export const LEVEL_INFO: Record<Level, LevelInfo> = {
  1: { level: 1, name: 'Toddler', age: '2~3', color: 'text-pink-600', bgColor: 'bg-pink-100', emoji: '👶' },
  2: { level: 2, name: 'Kid', age: '5~6', color: 'text-orange-600', bgColor: 'bg-orange-100', emoji: '🧒' },
  3: { level: 3, name: 'Elementary', age: '8~10', color: 'text-yellow-600', bgColor: 'bg-yellow-100', emoji: '📚' },
  4: { level: 4, name: 'Preteen', age: '11~12', color: 'text-green-600', bgColor: 'bg-green-100', emoji: '🎮' },
  5: { level: 5, name: 'Teenager', age: '13~16', color: 'text-teal-600', bgColor: 'bg-teal-100', emoji: '🎵' },
  6: { level: 6, name: 'Young Adult', age: '17~20', color: 'text-blue-600', bgColor: 'bg-blue-100', emoji: '🎉' },
  7: { level: 7, name: 'Adult', age: '20s', color: 'text-indigo-600', bgColor: 'bg-indigo-100', emoji: '💼' },
  8: { level: 8, name: 'Fluent Adult', age: '30s+', color: 'text-purple-600', bgColor: 'bg-purple-100', emoji: '🧠' },
  9: { level: 9, name: 'Native', age: 'Native', color: 'text-red-600', bgColor: 'bg-red-100', emoji: '🌟' },
};

export interface User {
  id: string;
  email: string;
  username: string;
  current_level: Level;
  created_at: string;
}

export interface Situation {
  id: string;
  level: Level;
  title: string;
  description: string;
  context: string;
  key_expressions: string[];
  created_at: string;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  situation_id: string | null;
  messages: Message[];
  completed: boolean;
  session_type: 'diagnosis' | 'situation';
  created_at: string;
}

export interface Feedback {
  id: string;
  user_id: string;
  session_id: string;
  original_text: string;
  better_text: string;
  explanation: string;
  created_at: string;
}

export interface Progress {
  id: string;
  user_id: string;
  level: Level;
  situation_id: string;
  passed: boolean;
  score: number;
  created_at: string;
}
