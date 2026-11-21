import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Mic,
  Square,
  X,
} from 'lucide-react';
import type { VoiceIntent } from '../domain/types';
import {
  classifyMockVoiceUtterance,
  getVoiceProposalInfo,
  validateVoiceIntent,
} from '../domain/voiceIntent';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface VoiceModalProps {
  onConfirmScreen: (intent: Exclude<VoiceIntent, 'UNKNOWN'>) => void;
  onClose: () => void;
}

const MAX_RECORDING_MS = 10_000;

export const VoiceModal: React.FC<VoiceModalProps> = ({
  onConfirmScreen,
  onClose,
}) => {
  const isOnline = useOnlineStatus();
  const [serverConfigured, setServerConfigured] = useState<boolean | null>(
    null,
  );
  const [recordingState, setRecordingState] = useState<
    'IDLE' | 'RECORDING' | 'UPLOADING' | 'PROPOSED' | 'ERROR'
  >('IDLE');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [errorBn, setErrorBn] = useState<string | null>(null);
  const [proposedIntent, setProposedIntent] = useState<VoiceIntent | null>(
    null,
  );
  const [isMockProposal, setIsMockProposal] = useState(false);
  const [mockUtterance, setMockUtterance] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const cancelledRef = useRef(false);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    let active = true;
    fetch('/api/voice-status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { configured: false }))
      .then((data: { configured?: boolean }) => {
        if (active) setServerConfigured(Boolean(data.configured));
      })
      .catch(() => {
        if (active) setServerConfigured(false);
      });
    return () => {
      active = false;
      cleanupMedia();
    };
  }, []);

  const cleanupMedia = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    chunksRef.current = [];
  };

  const handleStartRecording = async () => {
    setErrorBn(null);
    setProposedIntent(null);
    setIsMockProposal(false);
    cancelledRef.current = false;

    if (!isOnline) {
      setRecordingState('ERROR');
      setErrorBn(
        'আপনি এখন অফলাইনে আছেন। ভয়েস নেভিগেশন শুধু অনলাইনে কাজ করে; নিচের ট্যাপ বাটন ব্যবহার করুন।',
      );
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setRecordingState('ERROR');
      setErrorBn(
        'এই ব্রাউজারে মাইক্রোফোন রেকর্ডিং সমর্থিত নয়। নিচের সরাসরি ট্যাপ বাটন ব্যবহার করুন।',
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      startTimeRef.current = Date.now();
      setElapsedMs(0);
      setRecordingState('RECORDING');

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const durationMs = Math.max(100, Date.now() - startTimeRef.current);
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        cleanupMedia();

        if (cancelledRef.current) {
          setRecordingState('IDLE');
          return;
        }

        await uploadVoiceClip(blob, durationMs);
      };

      recorder.start();

      timerRef.current = window.setInterval(() => {
        const ms = Date.now() - startTimeRef.current;
        setElapsedMs(ms);
        if (ms >= MAX_RECORDING_MS && recorder.state === 'recording') {
          recorder.stop();
        }
      }, 100);
    } catch {
      cleanupMedia();
      setRecordingState('ERROR');
      setErrorBn(
        'মাইক্রোফোনের অনুমতি পাওয়া যায়নি। চিন্তা নেই — নিচের সরাসরি বাটন দিয়ে সব স্ক্রিনে যেতে পারবেন।',
      );
    }
  };

  const handleStopAndSend = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === 'recording'
    ) {
      mediaRecorderRef.current.stop();
    }
  };

  const handleCancelRecording = () => {
    cancelledRef.current = true;
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state === 'recording'
    ) {
      mediaRecorderRef.current.stop();
    } else {
      cleanupMedia();
      setRecordingState('IDLE');
    }
    setErrorBn('রেকর্ডিং বাতিল করা হয়েছে; কোনো অডিও পাঠানো হয়নি।');
  };

  const uploadVoiceClip = async (blob: Blob, durationMs: number) => {
    setRecordingState('UPLOADING');
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result;
          if (typeof result === 'string') {
            resolve(result.split(',')[1] ?? '');
          } else {
            reject(new Error('READ_ERROR'));
          }
        };
        reader.onerror = () => reject(new Error('READ_ERROR'));
        reader.readAsDataURL(blob);
      });

      const res = await fetch('/api/voice-intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: blob.type || 'audio/webm',
          durationMs,
        }),
      });

      const data = (await res.json()) as {
        intent?: unknown;
        errorBn?: string;
      };

      if (!res.ok) {
        setRecordingState('ERROR');
        setErrorBn(
          data.errorBn ??
            'ভয়েস সেবা সাময়িকভাবে পাওয়া যায়নি। নিচের ট্যাপ বাটন ব্যবহার করুন।',
        );
        return;
      }

      const validated = validateVoiceIntent(data.intent);
      setProposedIntent(validated);
      setIsMockProposal(false);
      setRecordingState('PROPOSED');
    } catch {
      setRecordingState('ERROR');
      setErrorBn(
        'ভয়েস অনুরোধ পাঠানো যায়নি। নিচের ট্যাপ বাটন দিয়ে সরাসরি স্ক্রিন খুলুন।',
      );
    }
  };

  const runMockTest = (sampleText: string, forceMistaken = false) => {
    setErrorBn(null);
    setMockUtterance(sampleText);
    if (forceMistaken) {
      // Explicitly simulate a mistaken suggestion so user can test rejection/correction
      setProposedIntent('OPEN_PRACTICE');
      setIsMockProposal(true);
      setRecordingState('PROPOSED');
      return;
    }
    const res = classifyMockVoiceUtterance(sampleText);
    setProposedIntent(res.intent);
    setIsMockProposal(true);
    setRecordingState('PROPOSED');
  };

  const proposal = proposedIntent ? getVoiceProposalInfo(proposedIntent) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xl max-h-[92vh] overflow-y-auto space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="voice-modal-title"
              className="text-lg sm:text-xl font-extrabold text-slate-900"
            >
              ভয়েস নেভিগেশন (ঐচ্ছিক)
            </h2>
            <p className="text-xs text-slate-600">
              সর্বোচ্চ ১০ সেকেন্ডের পুশ-টু-টক। নিশ্চিত না করে কোনো স্ক্রিন খোলা হবে না।
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              cleanupMedia();
              onClose();
            }}
            aria-label="ভয়েস উইন্ডো বন্ধ করুন"
            className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* External Processing Notice BEFORE Upload */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 leading-relaxed space-y-1">
          <p className="font-bold text-slate-900">
            বাহ্যিক প্রসেসিং তথ্য (অডিও পাঠানোর আগে জানুন):
          </p>
          <p>
            আপনি মাইক্রোফোন দিয়ে রেকর্ড করলে অডিও ক্লিপটি শুধু স্ক্রিনের ধরন বোঝার জন্য সার্ভারের মাধ্যমে Google Gemini-তে পাঠানো হয়। অডিও বা লেখা কোথাও সংরক্ষণ বা লগ করা হয় না। আসল রোগীর অডিও পাঠানোর আগে সেবা প্রদানকারীর ডেটা নীতি যাচাই করুন।
          </p>
          <p className="font-semibold text-slate-800">
            AI কোনো চিকিৎসা পরামর্শ, ঝুঁকি নির্ণয় বা কেন্দ্রের তালিকা তৈরি করে না।
          </p>
        </div>

        {/* Live Push-to-Talk Control */}
        <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>
              লাইভ ভয়েস স্ট্যাটাস:{' '}
              {!isOnline
                ? 'অফলাইন (ট্যাপ নেভিগেশন সক্রিয়)'
                : serverConfigured === false
                  ? 'API কী ছাড়া চলছে (ট্যাপ বা ডেমো সিমুলেশন ব্যবহার করুন)'
                  : 'সার্ভার প্রস্তুত'}
            </span>
            {recordingState === 'RECORDING' && (
              <span className="font-bold text-red-700 tabular-nums">
                {(elapsedMs / 1000).toFixed(1)} / 10.0 সে.
              </span>
            )}
          </div>

          {recordingState === 'RECORDING' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleStopAndSend}
                className="min-h-[48px] px-4 py-3 rounded-xl bg-red-700 hover:bg-red-800 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <Square className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>থামান ও দেখুন</span>
              </button>
              <button
                type="button"
                onClick={handleCancelRecording}
                data-testid="voice-cancel-btn"
                className="min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm"
              >
                বাতিল করুন
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleStartRecording}
              disabled={recordingState === 'UPLOADING'}
              data-testid="voice-ptt-btn"
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              <Mic className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>
                {recordingState === 'UPLOADING'
                  ? 'স্ক্রিন নির্ধারণ করা হচ্ছে...'
                  : 'কথা বলতে চাপুন (Push-to-Talk)'}
              </span>
            </button>
          )}
        </div>

        {errorBn && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs sm:text-sm text-amber-950 flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{errorBn}</span>
          </div>
        )}

        {/* Confirmation Proposal Box */}
        {proposal && (
          <div
            role="region"
            aria-live="polite"
            data-testid="voice-proposal-box"
            className="rounded-2xl border-2 border-teal-700 bg-teal-50/60 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-teal-900 font-semibold">
              <span>
                {isMockProposal
                  ? 'ডেমো ভয়েস সিমুলেশন প্রস্তাব (মক পরীক্ষা)'
                  : 'ভয়েস প্রস্তাবনা (অনুগ্রহ করে নিশ্চিত করুন)'}
              </span>
              <span className="tabular-nums font-mono">{proposal.intent}</span>
            </div>

            <h3 className="text-base font-extrabold text-slate-900">
              প্রস্তাবিত স্ক্রিন: {proposal.screenTitleBn}
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              {proposal.explanationBn}
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              {proposal.intent !== 'UNKNOWN' && (
                <button
                  type="button"
                  onClick={() => {
                    onConfirmScreen(proposal.intent as Exclude<VoiceIntent, 'UNKNOWN'>);
                  }}
                  data-testid="voice-confirm-btn"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{proposal.confirmLabelBn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setProposedIntent(null);
                  setErrorBn(
                    'প্রস্তাবটি বাতিল করা হয়েছে। নিচের সরাসরি ট্যাপ বাটন থেকে সঠিক স্ক্রিন বেছে নিন।',
                  );
                }}
                data-testid="voice-reject-btn"
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold"
              >
                ভুল হয়েছে — আমি নিজে বেছে নেব
              </button>
            </div>
          </div>
        )}

        {/* Explicitly Marked Mock Intent Demo Harness */}
        <section
          aria-label="ডেমো ভয়েস সিমুলেশন"
          className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 space-y-3"
        >
          <div className="space-y-0.5">
            <h3 className="text-xs sm:text-sm font-bold text-slate-900">
              ডেমো ভয়েস সিমুলেশন (API ছাড়াই পরীক্ষা — স্পষ্টভাবে চিহ্নিত)
            </h3>
            <p className="text-xs text-slate-600">
              আঁচড়, বাংলা-ইংরেজি মিশ্রণ, কোলাহল বা ভুল প্রস্তাব সংশোধন পরীক্ষা করতে নিচের নমুনা বাক্য বা লিখিত ইনপুট চালান:
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => runMockTest('কামড়ায়নি, আঁচড় দিয়েছে')}
              data-testid="mock-scratch-btn"
              className="min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-900"
            >
              “কামড়ায়নি, আঁচড় দিয়েছে”
            </button>
            <button
              type="button"
              onClick={() => runMockTest('Dhaka তে nearest hospital কোথায়?')}
              data-testid="mock-mixed-btn"
              className="min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-900"
            >
              “Dhaka তে nearest hospital কোথায়?”
            </button>
            <button
              type="button"
              onClick={() => runMockTest('*** কোলাহল ***')}
              data-testid="mock-noise-btn"
              className="min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-900"
            >
              কোলাহল / অস্পষ্ট শব্দ
            </button>
            <button
              type="button"
              onClick={() => runMockTest('ভুল প্রস্তাবনা পরীক্ষা', true)}
              data-testid="mock-mistaken-btn"
              className="min-h-[44px] px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-950"
            >
              ভুল প্রস্তাব সংশোধন পরীক্ষা
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runMockTest(mockUtterance);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={mockUtterance}
              onChange={(e) => setMockUtterance(e.target.value)}
              placeholder="ডেমো পরীক্ষা বাক্য লিখুন..."
              aria-label="ডেমো ভয়েস পরীক্ষা বাক্য"
              className="flex-1 min-w-0 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shrink-0"
            >
              পরীক্ষা করুন
            </button>
          </form>
        </section>

        {/* Always-Available Tap Navigation Fallback */}
        <div className="pt-2 border-t border-slate-200 space-y-2">
          <p className="text-xs font-bold text-slate-700">
            সরাসরি ট্যাপ করে স্ক্রিন খুলুন (সবসময় সচল):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onConfirmScreen('OPEN_BITE_CARD')}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-red-700 text-white text-xs font-bold"
            >
              করণীয় কার্ড
            </button>
            <button
              type="button"
              onClick={() => onConfirmScreen('FIND_CARE')}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold"
            >
              চিকিৎসাকেন্দ্র
            </button>
            <button
              type="button"
              onClick={() => onConfirmScreen('OPEN_PRACTICE')}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs font-bold"
            >
              অনুশীলন
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
