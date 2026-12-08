import { useEffect, useRef, useState } from 'react';

const Recognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

/** Voice typing with the browser's speech recognition (Chrome and Edge). */
export function useSpeech(onText) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const ref = useRef(null);

  const stop = () => {
    ref.current?.abort();
    ref.current = null;
    setListening(false);
  };

  const start = () => {
    setError('');
    const rec = new Recognition();
    rec.continuous = true;
    rec.lang = 'en-IN';
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim());
      }
    };
    rec.onerror = (e) => {
      if (e.error !== 'aborted') setError('Voice input stopped. Check microphone permission, or type instead.');
    };
    rec.onend = () => setListening(false);
    rec.start();
    ref.current = rec;
    setListening(true);
  };

  useEffect(() => () => ref.current?.abort(), []);
  return { supported: Boolean(Recognition), listening, error, start, stop };
}
