import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Message, Level } from '../types';
import { diagnosisChat } from '../lib/ai';
import { supabase } from '../lib/supabase';
import { useUser } from '../hooks/useUser';
import { ChatBubble } from '../components/ChatBubble';
import { ChatInput } from '../components/ChatInput';

export function Diagnosis() {
  const navigate = useNavigate();
  const { user, updateLevel } = useUser();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [diagnosing, setDiagnosing] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    startDiagnosis();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function startDiagnosis() {
    setLoading(true);
    try {
      const greeting = await diagnosisChat([]);
      const aiMessage: Message = {
        role: 'assistant',
        content: greeting,
        timestamp: new Date().toISOString(),
      };
      setMessages([aiMessage]);
    } finally {
      setLoading(false);
    }
  }

  async function handleSend(text: string) {
    const userMessage: Message = {
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setLoading(true);

    try {
      const response = await diagnosisChat(newMessages);

      // Check if diagnosis is complete
      const levelMatch = response.match(/LEVEL_ASSESSMENT:\s*(\d)/);
      if (levelMatch) {
        const detectedLevel = parseInt(levelMatch[1]) as Level;
        const cleanResponse = response.replace(/LEVEL_ASSESSMENT:\s*\d/, '').trim();

        const aiMessage: Message = {
          role: 'assistant',
          content: cleanResponse || `Based on our chat, I think you're at Level ${detectedLevel}! Let's start from there! 🎉`,
          timestamp: new Date().toISOString(),
        };

        setMessages([...newMessages, aiMessage]);
        setDiagnosing(true);

        // Save level and redirect
        await updateLevel(detectedLevel);

        if (user) {
          await supabase.from('chat_sessions').insert({
            user_id: user.id,
            situation_id: null,
            messages: [...newMessages, aiMessage],
            completed: true,
            session_type: 'diagnosis',
          });
        }

        setTimeout(() => navigate('/'), 2000);
      } else {
        const aiMessage: Message = {
          role: 'assistant',
          content: response,
          timestamp: new Date().toISOString(),
        };
        setMessages([...newMessages, aiMessage]);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white px-4 py-3 border-b border-gray-100 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white">
          😊
        </div>
        <div>
          <h2 className="font-semibold text-gray-800 text-sm">Alex</h2>
          <p className="text-xs text-green-500">원어민 친구 • 레벨 측정 중</p>
        </div>
      </div>

      {/* Intro banner */}
      <div className="mx-4 mt-4 mb-2 bg-blue-50 rounded-xl p-3 text-center">
        <p className="text-blue-600 text-xs">
          편하게 대화하세요! Alex가 자연스럽게 영어 레벨을 파악할 거예요. 🌟
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-2">
        {messages.map((msg, i) => (
          <ChatBubble key={i} message={msg} isAI={msg.role === 'assistant'} />
        ))}
        {loading && (
          <div className="flex items-center gap-2 mb-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-sm">😊</div>
            <div className="bg-white px-4 py-2.5 rounded-2xl rounded-tl-sm shadow-sm">
              <span className="flex gap-1">
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </span>
            </div>
          </div>
        )}
        {diagnosing && (
          <div className="text-center py-4 text-blue-500 text-sm animate-pulse">
            프로필 설정 중...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {!diagnosing && (
        <ChatInput
          onSend={handleSend}
          disabled={loading}
          placeholder="영어로 말해보세요! 잘 못해도 괜찮아요 😊"
        />
      )}
    </div>
  );
}
