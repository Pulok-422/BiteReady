import { useEffect, useRef, useState } from 'react';
import type { Language, Screen } from './i18n/translations';

const labels = {
  en: {
    title: 'Speak to navigate (optional)',
    notice:
      'A short audio clip is sent to Google Gemini only to suggest a screen. Do not speak names or personal details.',
    record: 'Record voice command',
    stop: 'Stop recording',
    busy: 'Checking your command…',
    error: 'Voice navigation could not understand the command. Use the tabs above.',
    confirm: 'Open suggested screen',
    names: {
      action: 'What to do',
      care: 'Find care',
      followup: 'Next visit',
      insights: 'Insights',
      staff: 'Staff portal',
    },
  },
  bn: {
    title: 'কথা বলে স্ক্রিন খুলুন (ঐচ্ছিক)',
    notice:
      'সঠিক স্ক্রিন প্রস্তাব করার জন্য ছোট অডিওটি Google Gemini-তে পাঠানো হয়। নাম বা ব্যক্তিগত তথ্য বলবেন না।',
    record: 'ভয়েস রেকর্ড করুন',
    stop: 'রেকর্ড বন্ধ করুন',
    busy: 'আপনার নির্দেশ বোঝার চেষ্টা চলছে…',
    error: 'নির্দেশ বোঝা যায়নি। উপরের ট্যাবগুলো ব্যবহার করুন।',
    confirm: 'প্রস্তাবিত স্ক্রিন খুলুন',
    names: {
      action: 'করণীয়',
      care: 'চিকিৎসাকেন্দ্র',
      followup: 'পরবর্তী ভিজিট',
      insights: 'তথ্যচিত্র',
      staff: 'কর্মী পোর্টাল',
    },
  },
};

function screenForIntent(
  intent: unknown,
): keyof (typeof labels)['en']['names'] | undefined {
  if (intent === 'OPEN_BITE_CARD') return 'action';
  if (intent === 'FIND_CARE') return 'care';
  if (intent === 'OPEN_PRACTICE') return 'insights';
  return undefined;
}

export function VoiceNavigation({
  language,
  online,
  onOpen,
}: {
  language: Language;
  online: boolean;
  onOpen: (screen: Screen) => void;
}) {
  const [configured, setConfigured] = useState(false);
  const [state, setState] = useState<
    'idle' | 'starting' | 'recording' | 'sending' | 'error'
  >('idle');
  const [suggestion, setSuggestion] = useState<ReturnType<typeof screenForIntent>>();
  const stopRecording = useRef<() => void>(() => {});
  const t = labels[language];

  useEffect(() => {
    setConfigured(false);
    if (!online || !navigator.mediaDevices || typeof MediaRecorder === 'undefined') {
      return;
    }
    const controller = new AbortController();
    fetch('/api/voice-status', { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => setConfigured(data?.configured === true))
      .catch(() => {});
    return () => controller.abort();
  }, [online]);

  async function record() {
    setSuggestion(undefined);
    setState('starting');
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const stopTracks = () => stream?.getTracks().forEach((track) => track.stop());
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.start();
      const timer = window.setTimeout(() => stopRecording.current(), 9500);
      stopRecording.current = () => {
        if (recorder.state === 'recording') recorder.stop();
        stopTracks();
      };
      recorder.onerror = () => {
        window.clearTimeout(timer);
        stopTracks();
        setState('error');
      };
      recorder.onstop = async () => {
        window.clearTimeout(timer);
        stopTracks();
        setState('sending');
        try {
          const audio = new Blob(chunks, { type: recorder.mimeType });
          const audioBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(audio);
          });
          const response = await fetch('/api/voice-intent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioBase64, mimeType: recorder.mimeType }),
            signal: AbortSignal.timeout(15000),
          });
          const next = response.ok
            ? screenForIntent((await response.json()).intent)
            : undefined;
          setSuggestion(next);
          setState(next ? 'idle' : 'error');
        } catch {
          setState('error');
        }
      };
      setState('recording');
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      setState('error');
    }
  }

  if (!configured && state === 'idle') return null;

  return (
    <section className="border-t border-[#172724]/12 pt-4 space-y-2">
      <h2 className="text-sm font-bold text-[#172724]">{t.title}</h2>
      <p className="text-xs text-[#172724]/75">{t.notice}</p>
      <div className="flex flex-wrap items-center gap-3">
        {state === 'recording' ? (
          <button
            type="button"
            className="min-h-11 rounded-lg border border-[#991B1B] bg-[#FEF2F2] px-4 py-2 text-sm font-semibold text-[#991B1B]"
            onClick={() => stopRecording.current()}
          >
            {t.stop}
          </button>
        ) : (
          <button
            type="button"
            className="min-h-11 rounded-lg border border-[#172724]/25 bg-white px-4 py-2 text-sm font-semibold text-[#172724] hover:bg-[#EFECE3] disabled:opacity-50"
            disabled={!configured || state === 'starting' || state === 'sending'}
            onClick={record}
          >
            {t.record}
          </button>
        )}
        {suggestion && (
          <button
            type="button"
            className="min-h-11 rounded-lg bg-[#145B52] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F463F]"
            onClick={() => {
              onOpen(suggestion);
              setSuggestion(undefined);
            }}
          >
            {t.confirm} · {t.names[suggestion]}
          </button>
        )}
      </div>
      {state === 'sending' && (
        <p role="status" className="text-xs text-[#172724]/80">
          {t.busy}
        </p>
      )}
      {state === 'error' && (
        <p role="status" className="text-xs text-[#92400E]">
          {t.error}
        </p>
      )}
    </section>
  );
}
