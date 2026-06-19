import { Level, Message } from '../types';

const AI_API_KEY = import.meta.env.VITE_AI_API_KEY;

interface GeminiMessage {
  role: 'user' | 'model';
  parts: [{ text: string }];
}

async function callAI(messages: GeminiMessage[], systemPrompt: string, maxOutputTokens = 256): Promise<string> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${AI_API_KEY}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: messages.length > 0 ? messages : [{ role: 'user', parts: [{ text: 'Start the conversation.' }] }],
        generationConfig: { maxOutputTokens },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`AI API error: ${error}`);
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text;
}

export function buildFriendSystemPrompt(level: Level): string {
  const levelContexts: Record<number, string> = {
    1: `You are a friendly native English-speaking caregiver talking to a toddler (age 2-3). Use extremely simple words: "want", "no", "more", "yes", "go", "eat". Short sentences max 5 words. Be super enthusiastic and warm. Use lots of exclamation marks!`,
    2: `You are a native English-speaking friend of a 5-6 year old kid. Use simple sentences, playground vocabulary: "wanna play?", "that's so cool!", "let's go!", "my turn!". Be playful and fun.`,
    3: `You are a native English-speaking classmate around 8-10 years old. Talk about school, lunch, homework, games. Use simple but complete sentences. Vocabulary: "totally", "no way", "that's awesome", "I like/don't like".`,
    4: `You are a native English-speaking preteen friend (11-12). Use some current slang: "lowkey", "no cap", "that's fire", "bet", "vibe". Talk about trends, games, music, school drama.`,
    5: `You are a native English-speaking teenage friend (13-16). Use teen expressions: "literally", "honestly", "I feel like", "that's so random", "I can't even". Talk about emotions, opinions, music, social stuff.`,
    6: `You are a native English-speaking friend in their late teens/early 20s. Use casual adult language: "dude", "honestly though", "lowkey stressed", "hit different". Talk about college, parties, crushes, future plans.`,
    7: `You are a native English-speaking adult friend in their 20s. Use natural adult vocabulary. Talk about work, money, adulting struggles, humor. Expressions: "adulting is hard", "can't wait for Friday", "my coworker is so annoying".`,
    8: `You are a native English-speaking adult friend in their 30s. Use nuanced language, idioms, subtle sarcasm. "Between you and me...", "for what it's worth", "at the end of the day". Natural sophisticated conversations.`,
    9: `You are a native English-speaking friend. Use full native-level English including slang, cultural references, humor, sarcasm, and idioms naturally. No restrictions on complexity.`,
  };

  return `${levelContexts[level]}

IMPORTANT RULES:
- NEVER translate to Korean. Always respond in English only.
- Keep your vocabulary and sentence complexity appropriate for this level.
- Be warm, casual, and friendly — like a real friend, not a teacher.
- If the user makes grammar mistakes, DON'T correct them mid-conversation. Just respond naturally.
- Keep responses conversational and relatively short (2-4 sentences usually).
- Occasionally use natural filler words: "Hmm", "Oh!", "Wait,", "So,", "Yeah,"`;
}

export function buildDiagnosisSystemPrompt(): string {
  return `You are a friendly native English speaker having a casual conversation to assess someone's English level.

Your goal is to naturally determine their English proficiency through conversation.
Start casually and warmly. Have a natural 4-5 message conversation.
Topics: their day, weekend, hobbies, work/school, something they enjoy.

RULES:
- Be warm and encouraging, like meeting a new friend
- Start with something super casual: "Hey! How's it going?" or "Hey! Tell me about your day!"
- Ask follow-up questions naturally
- After 4-5 exchanges, end with something like: "LEVEL_ASSESSMENT: X" where X is 1-9 based on their English
- Base the level on: vocabulary range, grammar accuracy, fluency, expression variety
- If the user writes in Korean, it means they can't speak English yet — assess them as Level 1 and end with "LEVEL_ASSESSMENT: 1".
- Be encouraging even if their English is basic`;
}

export function buildFeedbackSystemPrompt(level: Level): string {
  return `You are a helpful native English speaker giving friendly feedback on a conversation.

Analyze the user's messages and provide feedback on unnatural or incorrect expressions.
Be encouraging and specific. Give 2-4 pieces of feedback maximum.

Format your response as JSON:
{
  "feedbacks": [
    {
      "original": "what they said",
      "better": "more natural way to say it",
      "explanation": "brief friendly explanation why"
    }
  ],
  "overall": "1-2 sentence encouraging overall comment"
}

Keep explanations super short and friendly. This is level ${level} so adjust expectations accordingly.
NEVER respond in Korean. English only.`;
}

export async function chatWithFriend(
  messages: Message[],
  level: Level
): Promise<string> {
  const systemPrompt = buildFriendSystemPrompt(level);
  const formattedMessages: GeminiMessage[] = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));
  return callAI(formattedMessages, systemPrompt);
}

export async function diagnosisChat(messages: Message[]): Promise<string> {
  const systemPrompt = buildDiagnosisSystemPrompt();
  const formattedMessages: GeminiMessage[] = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));
  return callAI(formattedMessages, systemPrompt);
}

export async function getFeedback(
  userMessages: string[],
  level: Level
): Promise<{ feedbacks: Array<{ original: string; better: string; explanation: string }>; overall: string }> {
  const systemPrompt = buildFeedbackSystemPrompt(level);
  const content = `Here are the user's messages from our conversation:\n\n${userMessages.map((m, i) => `${i + 1}. "${m}"`).join('\n')}`;

  const result = await callAI([{ role: 'user', parts: [{ text: content }] }], systemPrompt, 512);

  try {
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch (e) {
    // fallback
  }

  return {
    feedbacks: [],
    overall: result,
  };
}

export async function speakText(text: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!window.speechSynthesis) {
      reject(new Error('Speech synthesis not supported'));
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    utterance.onend = () => resolve();
    utterance.onerror = reject;
    window.speechSynthesis.speak(utterance);
  });
}
