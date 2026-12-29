import type { LanguageMode } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function supportsSpeechRecognition(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export function createSpeechRecognizer(
  language: LanguageMode,
  onTranscript: (text: string) => void,
  onError: (msg: string) => void,
  onEnd: () => void
): SpeechRecognitionInstanceLike | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return null;

  const rec = new Ctor();
  rec.lang = language === 'te' ? 'te-IN' : 'en-IN';
  rec.interimResults = false;
  rec.maxAlternatives = 1;

  rec.onresult = (event) => {
    const first = event.results?.[0]?.[0]?.transcript;
    if (first && first.trim()) {
      onTranscript(first.trim());
    }
  };
  rec.onerror = (event) => {
    if (event.error === 'not-allowed') {
      onError('Microphone access was denied. Please allow mic permissions or type below.');
    } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
      onError('Could not capture voice. Please try speaking again or type below.');
    }
  };
  rec.onend = onEnd;
  return rec;
}

export function speakText(
  text: string,
  language: LanguageMode,
  onEnd: () => void
): { stop: () => void } {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    const timer = globalThis.setTimeout(onEnd, Math.min(4500, Math.max(2200, text.length * 45)));
    return {
      stop: () => globalThis.clearTimeout(timer),
    };
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language === 'te' ? 'te-IN' : 'en-IN';
  utterance.rate = 0.96;

  let finished = false;
  const finish = () => {
    if (!finished) {
      finished = true;
      onEnd();
    }
  };

  utterance.onend = finish;
  utterance.onerror = finish;

  try {
    window.speechSynthesis.speak(utterance);
    // Fallback timer in case browser speech engine does not fire onend in headless/sandbox environments
    const safetyTimer = window.setTimeout(finish, Math.max(3800, Math.min(12000, text.length * 80)));
    return {
      stop: () => {
        window.clearTimeout(safetyTimer);
        window.speechSynthesis.cancel();
        finish();
      },
    };
  } catch {
    const timer = window.setTimeout(finish, 3000);
    return {
      stop: () => {
        window.clearTimeout(timer);
        finish();
      },
    };
  }
}

export function cancelSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
