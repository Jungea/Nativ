import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Message, Situation } from '../types';
import { chatWithFriend, getFeedback } from '../lib/ai';
import { supabase } from '../lib/supabase';
import { useUser } from '../hooks/useUser';
import { ChatBubble } from '../components/ChatBubble';
import { ChatInput } from '../components/ChatInput';
import { LevelBadge } from '../components/LevelBadge';
import { useSpeech } from '../hooks/useSpeech';

export function Chat() {
  const { situationId } = useParams<{ situationId: string }>();
  const navigate = useNavigate();
  const { user } = useUser();
  const { speak } = useSpeech();
  const [situation, setSituation] = useState<Situation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [feedbacks, setFeedbacks] = useState<Array<{ original: string; better: string; explanation: string }>>([]);
  const [overallFeedback, setOverallFeedback] = useState('');
  const [showFeedback, setShowFeedback] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (situationId) fetchSituation();
  }, [situationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function fetchSituation() {
    const { data } = await supabase.from('situations').select('*').eq('id', situationId).single();
    if (data) {
      setSituation(data);
      startChat(data);
    }
  }

  async function startChat(sit: Situation) {
    if (!user) return;
    setLoading(true);
    try {
      const systemSetup: Message = {
        role: 'user',
        content: `[Start the conversation for this situation: "${sit.title}". Context: ${sit.context}. Start naturally!]`,
        timestamp: new Date().toISOString(),
      };
      const response = await chatWithFriend([systemSetup], user.current_level);
      const aiMessage: Message = {
        role: 'assistant',
        content: response,
        timestamp: new Date().toISOString(),
      };
      setMessages([aiMessage]);
    } finally {
      setLoading(false);
    }
  }

  async function handleSend(text: string) {
    if (!user || !situation) return;

    const userMessage: Message = {
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setLoading(true);

    try {
      const response = await chatWithFriend(newMessages, user.current_level);
      const aiMessage: Message = {
        role: 'assistant',
        content: response,
        timestamp: new Date().toISOString(),
      };
      setMessages([...newMessages, aiMessage]);
    } finally {
      setLoading(false);
    }
  }

  async function handleEndChat() {
    if (!user || !situation || messages.length < 2) return;
    setLoading(true);

    const userMessages = messages.filter(m => m.role === 'user').map(m => m.content);

    try {
      const { feedbacks: fb, overall } = await getFeedback(userMessages, user.current_level);
      setFeedbacks(fb);
      setOverallFeedback(overall);

      // Save session
      const { data: session } = await supabase.from('chat_sessions').insert({
        user_id: user.id,
        situation_id: situation.id,
        messages,
        completed: true,
        session_type: 'situation',
      }).select().single();

      // Save feedback items
      if (session && fb.length > 0) {
        await supabase.from('feedback').insert(
          fb.map(f => ({
            user_id: user.id,
            session_id: session.id,
            original_text: f.original,
            better_text: f.better,
            explanation: f.explanation,
          }))
        );
      }

      // Update progress
      const score = Math.min(1, (messages.filter(m => m.role === 'user').length * 0.2));
      await supabase.from('progress').upsert({
        user_id: user.id,
        level: user.current_level,
        situation_id: situation.id,
        passed: score >= 0.8,
        score,
      }, { onConflict: 'user_id,situation_id' });

      setSessionDone(true);
      setShowFeedback(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white px-4 py-3 border-b border-gray-100 flex items-center gap-3">
        <button onClick={() => navigate('/')} className="text-gray-400 text-lg">←</button>
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-sm">
          😊
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-gray-800 text-sm">Alex</h2>
            {user && <LevelBadge level={user.current_level} size="sm" />}
          </div>
          <p className="text-xs text-gray-500 truncate">{situation?.description}</p>
        </div>
        {!sessionDone && messages.length >= 4 && (
          <button
            onClick={handleEndChat}
            disabled={loading}
            className="text-xs bg-green-500 text-white px-3 py-1.5 rounded-full active:scale-95"
          >
            완료
          </button>
        )}
      </div>

      {/* Key expressions */}
      {situation && (
        <div className="px-4 py-2 bg-blue-50 border-b border-blue-100">
          <p className="text-xs text-blue-500 mb-1.5 font-medium">핵심 표현 🔑</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {situation.key_expressions.map((expr, i) => (
              <button
                key={i}
                onClick={() => speak(expr)}
                className="text-xs bg-white text-blue-600 px-3 py-1 rounded-full border border-blue-200 whitespace-nowrap active:bg-blue-50 flex-shrink-0"
              >
                🔊 {expr}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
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
        <div ref={bottomRef} />
      </div>

      {/* Feedback overlay */}
      {showFeedback && (
        <div className="absolute inset-0 bg-black/50 flex items-end z-10">
          <div className="bg-white rounded-t-2xl w-full max-h-[70vh] overflow-y-auto p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-gray-800">세션 피드백 💬</h3>
              <button onClick={() => { setShowFeedback(false); navigate('/'); }} className="text-gray-400">✕</button>
            </div>
            {overallFeedback && (
              <div className="bg-blue-50 rounded-xl p-3 mb-4">
                <p className="text-blue-700 text-sm">{overallFeedback}</p>
              </div>
            )}
            {feedbacks.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-4">잘 하셨어요! 큰 문제 없어요. 🎉</p>
            ) : (
              <div className="space-y-3">
                {feedbacks.map((fb, i) => (
                  <div key={i} className="border border-gray-100 rounded-xl p-3">
                    <div className="flex gap-2 text-sm mb-1">
                      <span className="text-red-400 line-through">{fb.original}</span>
                    </div>
                    <div className="flex gap-2 text-sm mb-2">
                      <span className="text-green-600 font-medium">→ {fb.better}</span>
                    </div>
                    <p className="text-xs text-gray-500">{fb.explanation}</p>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => { setShowFeedback(false); navigate('/'); }}
              className="w-full mt-4 py-3 bg-[#FEE500] rounded-xl font-semibold text-gray-800"
            >
              홈으로
            </button>
          </div>
        </div>
      )}

      {!sessionDone && !showFeedback && (
        <ChatInput
          onSend={handleSend}
          disabled={loading}
          placeholder="영어로 답장하세요..."
        />
      )}
    </div>
  );
}
