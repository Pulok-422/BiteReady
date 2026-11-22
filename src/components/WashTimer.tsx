import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../i18n/translations';
import { speakText } from './VoiceGuide';

interface Props {
  language: Language;
}

const TOTAL_SECONDS = 15 * 60; // 15 minutes

export function WashTimer({ language }: Props) {
  const [state, setState] = useState<'idle' | 'running' | 'done'>('idle');
  const [remaining, setRemaining] = useState(TOTAL_SECONDS);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const pct = Math.round(((TOTAL_SECONDS - remaining) / TOTAL_SECONDS) * 100);
  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const display = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const start = useCallback(() => {
    setState('running');
    // Announce start
    speakText(
      language === 'bn'
        ? 'ধোয়া শুরু হয়েছে। পনেরো মিনিট ধরে সাবান ও প্রবহমান পানি দিয়ে ক্ষত ধুয়ে যান।'
        : 'Washing started. Keep washing with soap and running water for 15 minutes.',
      language,
    );
    intervalRef.current = setInterval(() => {
      setRemaining((r) => {
        const next = r <= 1 ? 0 : r - 1;
        // Voice milestones
        if (next === 600)
          speakText(language === 'bn' ? 'দশ মিনিট বাকি।' : '10 minutes remaining.', language);
        if (next === 300)
          speakText(language === 'bn' ? 'পাঁচ মিনিট বাকি।' : '5 minutes remaining.', language);
        if (next === 60)
          speakText(language === 'bn' ? 'এক মিনিট বাকি।' : '1 minute remaining.', language);
        if (next === 0) {
          clearInterval(intervalRef.current!);
          setState('done');
          speakText(
            language === 'bn'
              ? 'পনেরো মিনিট পূর্ণ হয়েছে। এখনই চিকিৎসকের কাছে যান।'
              : '15 minutes complete. Now seek medical care immediately.',
            language,
          );
        }
        return next;
      });
    }, 1000);
  }, [language]);

  const reset = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setState('idle');
    setRemaining(TOTAL_SECONDS);
  }, []);

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);

  const circumference = 2 * Math.PI * 52;
  const dashOffset = circumference * (1 - pct / 100);

  if (state === 'done') {
    return (
      <div className="rounded-xl border-2 border-[#145B52] bg-[#F0FAF8] p-4 text-center space-y-2">
        <div className="text-3xl">✓</div>
        <p className="font-bold text-[#145B52] text-base">
          {language === 'bn' ? '১৫ মিনিট পূর্ণ হয়েছে! এখনই চিকিৎসকের কাছে যান।' : '15 minutes complete! Now seek medical care.'}
        </p>
        <button
          type="button"
          onClick={reset}
          className="min-h-10 rounded-lg border border-[#145B52]/40 px-4 py-2 text-sm font-semibold text-[#145B52]"
        >
          {language === 'bn' ? 'আবার শুরু করুন' : 'Reset timer'}
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#145B52]/25 bg-white p-4 space-y-3">
      <p className="text-xs font-semibold text-[#172724]/70 uppercase tracking-wide">
        {language === 'bn' ? '১৫ মিনিটের ওয়াশ টাইমার' : '15-Minute Wash Timer'}
      </p>

      <div className="flex items-center gap-5">
        {/* SVG ring timer */}
        <div className="relative shrink-0 w-28 h-28">
          <svg viewBox="0 0 120 120" className="w-28 h-28 -rotate-90">
            <circle cx="60" cy="60" r="52" fill="none" stroke="#E5E7EB" strokeWidth="8" />
            <circle
              cx="60" cy="60" r="52"
              fill="none"
              stroke={state === 'running' ? '#145B52' : '#D1D5DB'}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={state === 'idle' ? circumference : dashOffset}
              className="transition-all duration-1000"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-2xl font-bold tabular-nums text-[#172724]">{display}</span>
          </div>
        </div>

        <div className="flex-1 space-y-3">
          {state === 'idle' && (
            <button
              type="button"
              onClick={start}
              className="min-h-12 w-full rounded-xl bg-[#145B52] px-5 py-3 text-base font-bold text-white hover:bg-[#0F463F] active:scale-95 transition-all"
            >
              {language === 'bn' ? '▶ ধোয়া শুরু করুন' : '▶ Start washing now'}
            </button>
          )}
          {state === 'running' && (
            <>
              <p className="text-sm font-semibold text-[#145B52]">
                {language === 'bn' ? 'ধুচ্ছেন — সাবান ও প্রবহমান পানি চালু রাখুন' : 'Washing — keep soap and running water going'}
              </p>
              <button
                type="button"
                onClick={reset}
                className="min-h-9 rounded-lg border border-[#172724]/20 px-3 py-1.5 text-xs font-semibold text-[#172724]/70"
              >
                {language === 'bn' ? 'বাতিল করুন' : 'Cancel'}
              </button>
            </>
          )}
          <p className="text-xs text-[#172724]/60">
            {language === 'bn'
              ? 'রক্ত না বের হলেও পুরো ১৫ মিনিট ধোয়া জরুরি।'
              : 'Full 15 min required even without visible bleeding.'}
          </p>
        </div>
      </div>
    </div>
  );
}
