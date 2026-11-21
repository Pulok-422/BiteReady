import { useEffect, useRef, useState } from 'react';
import type {Language, Screen} from './App';

const labels = {
  en: {
    title: 'Voice navigation',
    notice: 'A short recording is sent to Google Gemini to choose a screen. Avoid including names or other personal details.',
    record: 'Record voice command',
    stop: 'Stop recording',
    busy: 'Checking your command…',
    error: 'Voice navigation could not understand the command. Use the navigation buttons above.',
    confirm: 'Open suggested screen',
    names: {action: 'What to do', care: 'Find care', prevention: 'Prevention'},
  },
  bn: {
    title: 'কথা বলে স্ক্রিন খুলুন',
    notice: 'স্ক্রিন বাছাই করতে ছোট রেকর্ডিংটি Google Gemini-তে পাঠানো হয়। নাম বা ব্যক্তিগত তথ্য বলবেন না।',
    record: 'ভয়েস রেকর্ড করুন',
    stop: 'রেকর্ড বন্ধ করুন',
    busy: 'আপনার নির্দেশ বোঝার চেষ্টা চলছে…',
    error: 'নির্দেশ বোঝা যায়নি। উপরের বাটনগুলো ব্যবহার করুন।',
    confirm: 'প্রস্তাবিত স্ক্রিন খুলুন',
    names: {action: 'করণীয়', care: 'চিকিৎসাকেন্দ্র', prevention: 'প্রতিরোধ'},
  },
};

function screenForIntent(intent: unknown): Screen | undefined {
  if (intent === 'OPEN_BITE_CARD') return 'action';
  if (intent === 'FIND_CARE') return 'care';
  if (intent === 'OPEN_PRACTICE') return 'prevention';
}

export function VoiceNavigation({language, online, onOpen}: {
  language: Language;
  online: boolean;
  onOpen: (screen: Screen) => void;
}) {
  const [configured, setConfigured] = useState(false);
  const [state, setState] = useState<'idle' | 'starting' | 'recording' | 'sending' | 'error'>('idle');
  const [suggestion, setSuggestion] = useState<Screen>();
  const stopRecording = useRef<() => void>(() => {});
  const t = labels[language];

  useEffect(() => {
    setConfigured(false);
    if (!online || !navigator.mediaDevices || typeof MediaRecorder === 'undefined') return;
    const controller = new AbortController();
    fetch('/api/voice-status', {signal: controller.signal})
      .then(response => response.ok ? response.json() : null)
      .then(data => setConfigured(data?.configured === true))
      .catch(() => {});
    return () => controller.abort();
  }, [online]);

  async function record() {
    setSuggestion(undefined);
    setState('starting');
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const stopTracks = () => stream?.getTracks().forEach(track => track.stop());
      recorder.ondataavailable = event => chunks.push(event.data);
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
          const audio = new Blob(chunks, {type: recorder.mimeType});
          const audioBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(audio);
          });
          const response = await fetch('/api/voice-intent', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({audioBase64, mimeType: recorder.mimeType}),
            signal: AbortSignal.timeout(15000),
          });
          const next = response.ok ? screenForIntent((await response.json()).intent) : undefined;
          setSuggestion(next);
          setState(next ? 'idle' : 'error');
        } catch {
          setState('error');
        }
      };
      setState('recording');
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      setState('error');
    }
  }

  if (!configured && state === 'idle') return null;
  return (
    <section className="space-y-2 rounded-xl border bg-white p-4">
      <h2 className="font-bold">{t.title}</h2>
      <p className="text-sm">{t.notice}</p>
      {state === 'recording' ? (
        <button className="min-h-11 font-semibold underline" onClick={() => stopRecording.current()}>{t.stop}</button>
      ) : (
        <button className="min-h-11 font-semibold underline disabled:opacity-50" disabled={!configured || state === 'starting' || state === 'sending'} onClick={record}>{t.record}</button>
      )}
      {state === 'sending' && <p role="status">{t.busy}</p>}
      {state === 'error' && <p role="status">{t.error}</p>}
      {suggestion && (
        <button className="ml-3 min-h-11 font-semibold underline" onClick={() => { onOpen(suggestion); setSuggestion(undefined); }}>
          {t.confirm} · {t.names[suggestion]}
        </button>
      )}
    </section>
  );
}
