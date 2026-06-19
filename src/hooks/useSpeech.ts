import { useState } from 'react';
import { speakText } from '../lib/ai';

export function useSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false);

  async function speak(text: string) {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    try {
      setIsSpeaking(true);
      await speakText(text);
    } finally {
      setIsSpeaking(false);
    }
  }

  return { speak, isSpeaking };
}
