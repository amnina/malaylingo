// Speaking and listening, kept behind one small interface so we can swap the
// recogniser later (children's Malay is the hardest part to get right).
//
// - Kancil's voice uses expo-speech (text-to-speech), which works everywhere,
//   including Expo Go.
// - The child's voice uses expo-speech-recognition. It needs a development
//   build on phones (it is not in Expo Go); on web it uses the browser's
//   Web Speech API. When it isn't available the app falls back to typing.

import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';

type SR = typeof import('expo-speech-recognition');

let recognition: SR | null = null;
try {
  // Throws in Expo Go, where the native module isn't bundled.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  recognition = require('expo-speech-recognition') as SR;
} catch {
  recognition = null;
}

const MALAY = 'ms-MY';

export function speakMalay(text: string, onDone?: () => void) {
  Speech.stop();
  Speech.speak(text, {
    language: MALAY,
    // A touch slower than normal so young learners can follow.
    rate: 0.9,
    onDone,
    onStopped: onDone,
    onError: onDone,
  });
}

export function stopSpeaking() {
  Speech.stop();
}

export function speechInputAvailable(): boolean {
  try {
    return recognition?.ExpoSpeechRecognitionModule.isRecognitionAvailable() ?? false;
  } catch {
    return false;
  }
}

/**
 * Push-to-talk listening in Malay. Calls `onFinal` with what the child said.
 * English words mixed in still come through (the recogniser is lenient), which
 * is what we want: Kancil handles code-switching.
 */
export function useSpeechInput(onFinal: (text: string) => void) {
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState('');
  const [error, setError] = useState<string | null>(null);
  const latest = useRef('');
  const onFinalRef = useRef(onFinal);
  useEffect(() => {
    onFinalRef.current = onFinal;
  });

  useEffect(() => {
    const mod = recognition?.ExpoSpeechRecognitionModule;
    if (!mod) return;
    const subs = [
      mod.addListener('start', () => {
        latest.current = '';
        setPartial('');
        setError(null);
        setListening(true);
      }),
      mod.addListener('result', (event) => {
        const text = event.results[0]?.transcript ?? '';
        latest.current = text;
        setPartial(text);
        if (event.isFinal && text.trim()) {
          onFinalRef.current(text.trim());
          latest.current = '';
          setPartial('');
        }
      }),
      mod.addListener('error', (event) => {
        // "no-speech" just means the child didn't say anything yet.
        if (event.error !== 'no-speech' && event.error !== 'aborted') {
          setError(event.message || event.error);
        }
      }),
      mod.addListener('end', () => setListening(false)),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);

  const start = useCallback(async () => {
    const mod = recognition?.ExpoSpeechRecognitionModule;
    if (!mod) return;
    stopSpeaking();
    const perm = await mod.requestPermissionsAsync();
    if (!perm.granted) {
      setError('Microphone permission is needed to talk to Kancil.');
      return;
    }
    mod.start({
      lang: MALAY,
      interimResults: true,
      continuous: false,
      // Children pause a lot while thinking of a word.
      iosTaskHint: 'dictation',
    });
  }, []);

  const stop = useCallback(() => {
    recognition?.ExpoSpeechRecognitionModule.stop();
  }, []);

  return { available: speechInputAvailable(), listening, partial, error, start, stop };
}
