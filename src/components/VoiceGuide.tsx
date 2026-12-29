/**
 * VoiceGuide — plays pre-generated ElevenLabs MP3s (Sarah, multilingual v2).
 * Falls back to Web Speech API if audio playback fails.
 * Floating speaker button with mute toggle, or a labelled button when `inline`.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../i18n/translations';

type Screen = 'action' | 'care' | 'followup' | 'insights' | 'admin';

interface Props {
  language: Language;
  screen: Screen;
  timerSecondsLeft?: number;
  inline?: boolean;
}

// ── MP3 file keys per screen ──────────────────────────────────────────────────
const AUDIO_SCRIPTS: Record<Screen, Record<Language, string[]>> = {
  action: {
    en: ['action_en_1', 'action_en_2', 'action_en_3', 'action_en_4', 'action_en_5'],
    bn: ['action_bn_1', 'action_bn_2', 'action_bn_3', 'action_bn_4', 'action_bn_5'],
  },
  care: {
    en: ['care_en_1', 'care_en_2', 'care_en_3', 'care_en_4'],
    bn: ['care_bn_1', 'care_bn_2', 'care_bn_3', 'care_bn_4'],
  },
  followup: {
    en: ['followup_en_1', 'followup_en_2', 'followup_en_3'],
    bn: ['followup_bn_1', 'followup_bn_2', 'followup_bn_3'],
  },
  insights: { en: [], bn: [] },
  admin: { en: [], bn: [] },
};

// Timer milestone keys
const TIMER_AUDIO: Record<number, Record<Language, string>> = {
  600: { en: 'timer_en_600', bn: 'timer_bn_600' },
  300: { en: 'timer_en_300', bn: 'timer_bn_300' },
  0:   { en: 'timer_en_done', bn: 'timer_bn_done' },
};

// Fallback text for Web Speech API
const FALLBACK_SCRIPTS: Record<Screen, Record<Language, string[]>> = {
  action: {
    en: [
      'Stay calm. Wash the wound with soap and running water for at least 15 minutes.',
      'Wash thoroughly even if there is no bleeding.',
      'After washing, go to a doctor as soon as possible. Do not wait.',
      'Do not apply chilli, turmeric, oil or kerosene to the wound.',
      'A doctor will decide whether rabies vaccine is needed.',
    ],
    bn: [
      'ঘাবড়াবেন না। সাবান ও প্রবহমান পানি দিয়ে ক্ষতটি অন্তত পনেরো মিনিট ধুয়ে ফেলুন।',
      'রক্ত না বের হলেও ধোয়া বাধ্যতামূলক।',
      'ধোয়ার পরপরই চিকিৎসকের কাছে যান।',
      'ক্ষতে মরিচ, হলুদ, তেল বা কেরোসিন দেবেন না।',
      'চিকিৎসকই ঠিক করবেন টিকা লাগবে কিনা।',
    ],
  },
  care: {
    en: [
      'Use GPS or choose your area to find the nearest rabies treatment centre.',
      'Call ahead to confirm vaccine stock before travelling.',
      'There is currently a nationwide vaccine shortage. Always call before travelling.',
      'If no centre is nearby, call Health Batayan on 16263.',
    ],
    bn: [
      'কাছের চিকিৎসাকেন্দ্র খুঁজতে জিপিএস বা এলাকা বেছে নিন।',
      'যাওয়ার আগে ফোন করে টিকার স্টক নিশ্চিত করুন।',
      'সারাদেশে টিকার সংকট চলছে। আগে ফোন করুন।',
      'কাছে কেন্দ্র না পেলে স্বাস্থ্য বাতায়ন ষোলো দুই ছয় তিনে ফোন করুন।',
    ],
  },
  followup: {
    en: [
      'Completing the full vaccine course is essential. Do not stop after the first dose.',
      'Only 17 percent of patients complete the full course. The rest remain at risk.',
      'Enter your Day Zero date to see all upcoming dose dates.',
    ],
    bn: [
      'জলাতঙ্ক টিকার পুরো কোর্স শেষ করা জরুরি।',
      'মাত্র সতেরো ভাগ রোগী পুরো কোর্স শেষ করেন।',
      'প্রথম ডোজের তারিখ দিলে পরবর্তী সব ডোজের তারিখ দেখাবে।',
    ],
  },
  insights: { en: [], bn: [] },
  admin: { en: [], bn: [] },
};

/**
 * Saves the current language's guidance for offline use. vite.config.ts serves this cache;
 * change the name in both places if a recording is replaced under the same file name.
 */
async function saveAudioOffline(language: Language): Promise<void> {
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open('voice-audio-v1');
    for (const key of Object.values(AUDIO_SCRIPTS).flatMap((script) => script[language])) {
      const url = `/audio/${key}.mp3`;
      if (!(await cache.match(url))) await cache.add(url);
    }
  } catch { /* offline or storage full: retried on the next visit */ }
}

function playMp3(key: string, audioRef: React.MutableRefObject<HTMLAudioElement | null>): Promise<void> {
  return new Promise((resolve, reject) => {
    const audio = new Audio(`/audio/${key}.mp3`);
    audioRef.current = audio;
    audio.onended = () => { audioRef.current = null; resolve(); };
    audio.onerror = () => { audioRef.current = null; reject(new Error(`Failed: ${key}`)); };
    audio.play().catch(reject);
  });
}

function fallbackSpeak(text: string, lang: Language): void {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang === 'bn' ? 'bn-IN' : 'en-US';
  utter.rate = 0.88;
  utter.pitch = 0.95;
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find(v =>
    v.lang.startsWith(lang === 'bn' ? 'bn' : 'en') && v.name.toLowerCase().includes('female')
  ) ?? voices.find(v => v.lang.startsWith(lang === 'bn' ? 'bn' : 'en'));
  if (match) utter.voice = match;
  window.speechSynthesis.speak(utter);
}

export function VoiceGuide({ language, screen, timerSecondsLeft, inline = false }: Props) {
  const [muted, setMuted] = useState<boolean>(() => {
    try { return !inline && localStorage.getItem('biteready-voice-muted') === 'true'; }
    catch { return false; }
  });
  const [speaking, setSpeaking] = useState(false);
  const cancelRef = useRef(false);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const spokenMilestones = useRef<Set<number>>(new Set());
  const prevScreen = useRef<Screen | null>(null);

  const stopAll = useCallback(() => {
    cancelRef.current = true;
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  useEffect(() => stopAll, [stopAll]);

  useEffect(() => { void saveAudioOffline(language); }, [language]);

  // Reset on screen change
  useEffect(() => {
    if (prevScreen.current !== screen) {
      prevScreen.current = screen;
      stopAll();
      spokenMilestones.current.clear();
    }
  }, [screen, stopAll]);

  const playSequence = useCallback(async (keys: string[], fallbackLines: string[]) => {
    if (muted) return;
    cancelRef.current = false;
    setSpeaking(true);

    for (let i = 0; i < keys.length; i++) {
      if (cancelRef.current) break;
      try {
        await playMp3(keys[i], currentAudioRef);
        if (cancelRef.current) break;
        await new Promise(r => setTimeout(r, 350));
      } catch {
        if (cancelRef.current) break;
        if (fallbackLines[i]) fallbackSpeak(fallbackLines[i], language);
        await new Promise(r => setTimeout(r, 1200));
      }
    }

    if (!cancelRef.current) setSpeaking(false);
  }, [muted, language]);

  const playSingle = useCallback(async (key: string, fallbackText: string) => {
    if (muted) return;
    cancelRef.current = false;
    setSpeaking(true);
    try {
      await playMp3(key, currentAudioRef);
    } catch {
      if (!cancelRef.current) fallbackSpeak(fallbackText, language);
      await new Promise(r => setTimeout(r, 1500));
    }
    if (!cancelRef.current) setSpeaking(false);
  }, [muted, language]);

  // Timer milestone announcements
  const prevTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (timerSecondsLeft === undefined || muted) return;
    if (prevTimer.current === timerSecondsLeft) return;
    prevTimer.current = timerSecondsLeft;

    for (const [secStr, keys] of Object.entries(TIMER_AUDIO)) {
      const sec = Number(secStr);
      if (timerSecondsLeft === sec && !spokenMilestones.current.has(sec)) {
        spokenMilestones.current.add(sec);
        const fallbacks: Record<number, Record<Language, string>> = {
          600: { en: '10 minutes remaining. Keep washing.', bn: 'দশ মিনিট বাকি। ধোয়া চালিয়ে যান।' },
          300: { en: '5 minutes remaining.', bn: 'পাঁচ মিনিট বাকি।' },
          0:   { en: '15 minutes complete. Go to a doctor now.', bn: 'পনেরো মিনিট পূর্ণ হয়েছে। এখনই চিকিৎসকের কাছে যান।' },
        };
        void playSingle(keys[language], fallbacks[sec]?.[language] ?? '');
        break;
      }
    }
  }, [timerSecondsLeft, language, muted, playSingle]);

  function handleRead() {
    if (speaking) {
      stopAll();
      return;
    }
    const keys = AUDIO_SCRIPTS[screen]?.[language] ?? [];
    const fallback = FALLBACK_SCRIPTS[screen]?.[language] ?? [];
    if (keys.length > 0) void playSequence(keys, fallback);
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    try { localStorage.setItem('biteready-voice-muted', String(next)); } catch { /* ok */ }
    if (next) stopAll();
  }

  const hasScript = (AUDIO_SCRIPTS[screen]?.[language]?.length ?? 0) > 0;
  if (!hasScript && screen === 'admin') return null;

  if (inline) {
    return (
      <button
        type="button"
        onClick={handleRead}
        className="no-print min-h-11 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#145B52] bg-white px-4 py-2 text-sm font-semibold text-[#145B52] hover:bg-[#145B52]/5"
      >
        <span aria-hidden="true">{speaking ? '⏹' : '🔊'}</span>
        <span>
          {speaking
            ? (language === 'bn' ? 'থামুন' : 'Stop')
            : (language === 'bn' ? 'নির্দেশনা শুনুন' : 'Listen to instructions')}
        </span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-5 right-4 z-40 flex flex-col items-end gap-2 no-print">
      {/* Play / stop button */}
      {!muted && hasScript && (
        <button
          type="button"
          onClick={handleRead}
          aria-label={speaking
            ? (language === 'bn' ? 'থামুন' : 'Stop')
            : (language === 'bn' ? 'নির্দেশনা শুনুন' : 'Listen to instructions')}
          className={`min-h-11 w-11 h-11 rounded-full border border-[#145B52]/30 bg-white shadow-md flex items-center justify-center text-lg hover:bg-[#145B52]/5 transition-all ${
            speaking ? 'ring-2 ring-[#145B52] ring-offset-1' : ''
          }`}
        >
          {speaking ? '⏹' : '🔊'}
        </button>
      )}

      {/* Mute toggle */}
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted
          ? (language === 'bn' ? 'ভয়েস চালু করুন' : 'Unmute voice')
          : (language === 'bn' ? 'ভয়েস বন্ধ করুন' : 'Mute voice')}
        className="w-8 h-8 rounded-full border border-[#172724]/15 bg-white/80 shadow-sm flex items-center justify-center text-sm hover:bg-[#F7F5EF] transition-colors"
      >
        {muted ? '🔇' : '🔉'}
      </button>
    </div>
  );
}

/**
 * Standalone helper for WashTimer milestone calls.
 */
export function speakText(text: string, lang: Language): void {
  fallbackSpeak(text, lang);
}
