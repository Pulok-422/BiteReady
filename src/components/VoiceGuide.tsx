/**
 * VoiceGuide — speaks key instructions aloud using Web Speech API (SpeechSynthesis).
 * Falls back gracefully if no Bengali or English voice is available.
 *
 * Usage: drop <VoiceGuide language={language} screen={screen} timerActive={timerActive} />
 * anywhere; it renders a floating speaker button.
 *
 * The component exposes an imperative `speak(text)` path so the WashTimer can
 * trigger milestone announcements (10 min, 5 min, done).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../i18n/translations';

type Screen = 'action' | 'care' | 'followup' | 'insights' | 'admin';

interface Props {
  language: Language;
  screen: Screen;
  timerSecondsLeft?: number; // passed from WashTimer
}

// ─────────────────────────────────────────────────────────────
// SCRIPT content for each screen + language
// ─────────────────────────────────────────────────────────────
const SCRIPTS: Record<Screen, Record<Language, string[]>> = {
  action: {
    bn: [
      'কুকুর কামড় দিলে বা আঁচড় দিলে সঙ্গে সঙ্গে সাবান ও প্রবহমান পানি দিয়ে ক্ষতটি অন্তত পনেরো মিনিট ধুয়ে ফেলুন।',
      'রক্ত না বের হলেও বা শুধু আঁচড় লাগলেও ধোয়া বাধ্যতামূলক।',
      'ধোয়ার পরপরই যত দ্রুত সম্ভব চিকিৎসকের কাছে যান।',
      'ক্ষতে মরিচ, হলুদ, তেল বা কেরোসিন দেবেন না।',
      'জলাতঙ্ক টিকা বা ইমিউনোগ্লোবুলিন লাগবে কিনা তা চিকিৎসকই ঠিক করবেন।',
    ],
    en: [
      'If you have been bitten or scratched by a dog or animal, wash the wound immediately with soap and running water for at least 15 minutes.',
      'Wash thoroughly even if there is no bleeding or only a scratch.',
      'After washing, seek medical assessment as soon as possible.',
      'Do not apply chilli, turmeric, oil, or kerosene to the wound.',
      'A clinician will decide whether rabies vaccine or immunoglobulin is needed.',
    ],
  },
  care: {
    bn: [
      'আপনার কাছের জলাতঙ্ক চিকিৎসাকেন্দ্র খুঁজতে জিপিএস বা এলাকা বেছে নিন।',
      'যেকোনো কেন্দ্রে যাওয়ার আগে ফোন করে টিকার স্টক নিশ্চিত করুন।',
      'বর্তমানে জাতীয় টিকা সংকট চলছে। সরাসরি যাওয়ার আগে ফোন করুন।',
      'কাছের কেন্দ্র না পেলে স্বাস্থ্য বাতায়ন ষোল দুই ছয় তিন নম্বরে কল করুন।',
    ],
    en: [
      'Use GPS or choose an area to find your nearest rabies treatment centre.',
      'Call ahead to confirm vaccine stock before travelling to any facility.',
      'There is currently a nationwide vaccine shortage. Always call before travelling.',
      'If no nearby centre is found, call Health Batayan on 16263.',
    ],
  },
  followup: {
    bn: [
      'জলাতঙ্ক টিকার কোর্স সম্পন্ন করা অত্যন্ত জরুরি।',
      'মাত্র সতেরো ভাগ রোগী পুরো কোর্স শেষ করেন। বাকিরা ঝুঁকিতে থাকেন।',
      'প্রথম টিকার তারিখ দিলে পরবর্তী ডোজের তারিখ স্বয়ংক্রিয়ভাবে দেখা যাবে।',
      'চিকিৎসকের দেওয়া প্রতিটি অ্যাপয়েন্টমেন্ট মিস করবেন না।',
    ],
    en: [
      'Completing the full rabies vaccine course is critical.',
      'Only 17 percent of patients complete the full course. The rest remain at risk.',
      'Enter your Day Zero date to see all upcoming dose dates automatically.',
      'Do not miss any clinician-scheduled appointment.',
    ],
  },
  insights: {
    bn: [
      'এই ট্যাবে বাংলাদেশে জলাতঙ্কের সর্বশেষ তথ্য ও সংকটের চিত্র রয়েছে।',
      'প্রতি বছর বাংলাদেশে চার লাখের বেশি মানুষ জলাতঙ্ক টিকা নিতে হাসপাতালে যান।',
      'আঠারোটিরও বেশি জেলায় টিকা সংকট নিশ্চিত হয়েছে।',
    ],
    en: [
      'This tab shows the latest Bangladesh rabies data and crisis information.',
      'Over 400,000 people seek rabies vaccine at public hospitals every year in Bangladesh.',
      'More than 18 districts have confirmed vaccine shortages.',
    ],
  },
  admin: {
    bn: ['এটি অ্যাডমিন প্যানেল।'],
    en: ['This is the admin dashboard.'],
  },
};

// Timer milestone announcements
const TIMER_MILESTONES: Record<number, Record<Language, string>> = {
  600: { // 10 min remaining
    bn: 'দশ মিনিট বাকি। ধোয়া চালিয়ে যান।',
    en: '10 minutes remaining. Keep washing.',
  },
  300: { // 5 min remaining
    bn: 'পাঁচ মিনিট বাকি।',
    en: '5 minutes remaining.',
  },
  60: { // 1 min remaining
    bn: 'এক মিনিট বাকি।',
    en: '1 minute remaining.',
  },
  0: { // done
    bn: 'পনেরো মিনিট পূর্ণ হয়েছে। এখনই চিকিৎসকের কাছে যান।',
    en: '15 minutes complete. Now go to a doctor immediately.',
  },
};

export function VoiceGuide({ language, screen, timerSecondsLeft }: Props) {
  const [muted, setMuted] = useState<boolean>(() => {
    try { return localStorage.getItem('biteready-voice-muted') === 'true'; }
    catch { return false; }
  });
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showHint, setShowHint] = useState<boolean>(() => {
    try { return !localStorage.getItem('biteready-voice-hint-shown'); }
    catch { return true; }
  });
  const spokenMilestones = useRef<Set<number>>(new Set());
  const synthRef = useRef<SpeechSynthesis | null>(null);

  useEffect(() => {
    if ('speechSynthesis' in window) {
      setSupported(true);
      synthRef.current = window.speechSynthesis;
    }
  }, []);

  const speak = useCallback((text: string) => {
    if (!supported || muted || !synthRef.current) return;
    // Cancel any ongoing speech
    synthRef.current.cancel();

    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = language === 'bn' ? 'bn-BD' : 'en-US';
    utter.rate = 0.9;
    utter.pitch = 1;

    // Prefer a Bangla voice if available
    const voices = synthRef.current.getVoices();
    const targetLang = language === 'bn' ? 'bn' : 'en';
    const match = voices.find(v => v.lang.startsWith(targetLang));
    if (match) utter.voice = match;

    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);

    synthRef.current.speak(utter);
  }, [supported, muted, language]);

  // Track screen changes — but do NOT auto-speak. User must tap the button.
  // Exception: when WashTimer fires, it calls speakText directly (milestone announcements).
  const prevScreen = useRef<Screen | null>(null);
  useEffect(() => {
    // Reset spoken milestones on screen change
    if (prevScreen.current !== screen) {
      prevScreen.current = screen;
      spokenMilestones.current.clear();
      // Cancel any ongoing speech when screen changes
      if (synthRef.current) synthRef.current.cancel();
      setSpeaking(false);
    }
  }, [screen]);

  // Timer milestone announcements
  const prevTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (timerSecondsLeft === undefined || muted || !supported) return;
    if (prevTimer.current === timerSecondsLeft) return;
    prevTimer.current = timerSecondsLeft;

    for (const [secStr, texts] of Object.entries(TIMER_MILESTONES)) {
      const sec = Number(secStr);
      if (timerSecondsLeft === sec && !spokenMilestones.current.has(sec)) {
        spokenMilestones.current.add(sec);
        speak(texts[language]);
        break;
      }
    }
  }, [timerSecondsLeft, language, speak, muted, supported]);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    try { localStorage.setItem('biteready-voice-muted', String(next)); } catch { /* ok */ }
    if (next && synthRef.current) synthRef.current.cancel();
  }

  function readAll() {
    const lines = SCRIPTS[screen]?.[language] ?? [];
    if (lines.length === 0 || !synthRef.current) return;
    synthRef.current.cancel();
    // Chain utterances
    lines.forEach((line, i) => {
      const utter = new SpeechSynthesisUtterance(line);
      utter.lang = language === 'bn' ? 'bn-BD' : 'en-US';
      utter.rate = 0.9;
      const voices = synthRef.current!.getVoices();
      const match = voices.find(v => v.lang.startsWith(language === 'bn' ? 'bn' : 'en'));
      if (match) utter.voice = match;
      if (i === 0) utter.onstart = () => setSpeaking(true);
      if (i === lines.length - 1) utter.onend = () => setSpeaking(false);
      synthRef.current!.speak(utter);
    });
  }

  function handleReadAll() {
    // Dismiss the first-use hint
    if (showHint) {
      setShowHint(false);
      try { localStorage.setItem('biteready-voice-hint-shown', '1'); } catch { /* ok */ }
    }
    readAll();
  }

  if (!supported) return null;

  return (
    <div className="fixed bottom-5 right-4 z-40 flex flex-col items-end gap-2 no-print">
      {/* One-time hint bubble — appears on first visit to action screen */}
      {showHint && screen === 'action' && !muted && (
        <div className="slide-in-right flex items-center gap-2 rounded-xl bg-[#145B52] px-3 py-2 text-xs font-semibold text-white shadow-lg max-w-[200px] text-right">
          <span>{language === 'bn' ? 'নির্দেশনা শুনতে ট্যাপ করুন' : 'Tap to hear instructions'}</span>
          <button
            type="button"
            onClick={() => { setShowHint(false); try { localStorage.setItem('biteready-voice-hint-shown', '1'); } catch { /* ok */ } }}
            className="shrink-0 opacity-70 hover:opacity-100 text-xs leading-none"
            aria-label="Dismiss"
          >✕</button>
        </div>
      )}

      {/* Read aloud button */}
      {!muted && screen !== 'admin' && (
        <button type="button" onClick={handleReadAll}
          aria-label={language === 'bn' ? 'নির্দেশনা পড়ুন' : 'Read instructions aloud'}
          className={`min-h-10 w-10 h-10 rounded-full border border-[#145B52]/30 bg-white shadow-md flex items-center justify-center text-base hover:bg-[#145B52]/5 transition-all ${
            speaking ? 'ring-2 ring-[#145B52] ring-offset-1 animate-pulse' : showHint && screen === 'action' ? 'fab-pulse' : ''
          }`}>
          {speaking ? '🔊' : '🔈'}
        </button>
      )}

      {/* Mute toggle */}
      <button type="button" onClick={toggleMute}
        aria-label={muted ? (language === 'bn' ? 'ভয়েস চালু করুন' : 'Unmute voice') : (language === 'bn' ? 'ভয়েস বন্ধ করুন' : 'Mute voice')}
        className="w-8 h-8 rounded-full border border-[#172724]/15 bg-white/80 shadow-sm flex items-center justify-center text-sm hover:bg-[#F7F5EF] transition-colors">
        {muted ? '🔇' : '🔉'}
      </button>
    </div>
  );
}

/**
 * Standalone speak() helper for use from WashTimer and other components.
 * Calls SpeechSynthesis directly — no component needed.
 */
export function speakText(text: string, lang: Language): void {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
  utter.rate = 0.9;
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find(v => v.lang.startsWith(lang === 'bn' ? 'bn' : 'en'));
  if (match) utter.voice = match;
  window.speechSynthesis.speak(utter);
}
