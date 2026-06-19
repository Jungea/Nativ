import { Message } from '../types';
import { useSpeech } from '../hooks/useSpeech';

interface Props {
  message: Message;
  isAI: boolean;
}

export function ChatBubble({ message, isAI }: Props) {
  const { speak, isSpeaking } = useSpeech();
  const time = new Date(message.timestamp).toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className={`flex items-end gap-2 mb-3 ${isAI ? 'flex-row' : 'flex-row-reverse'}`}>
      {isAI && (
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-sm flex-shrink-0 shadow-sm">
          😊
        </div>
      )}
      <div className={`flex flex-col gap-1 max-w-[75%] ${isAI ? 'items-start' : 'items-end'}`}>
        <div
          className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
            isAI
              ? 'bg-white text-gray-800 rounded-tl-sm'
              : 'bg-[#FEE500] text-gray-900 rounded-tr-sm'
          }`}
        >
          {message.content}
          {isAI && (
            <button
              onClick={() => speak(message.content)}
              className="ml-2 text-gray-400 hover:text-blue-500 transition-colors"
              title="Listen"
            >
              {isSpeaking ? '⏸' : '🔊'}
            </button>
          )}
        </div>
        <span className="text-xs text-gray-400">{time}</span>
      </div>
    </div>
  );
}
