/**
 * SymptomChecker — AI-powered post-bite symptom urgency flag
 * Shows on Next Visit screen. User describes symptoms → Gemini returns urgency flag.
 * Clearly NOT a diagnosis. Only flags urgency and recommends action.
 */

import { useState } from 'react';
import type { SymptomResult } from '../domain/aiTriage';
import { useAiAvailable } from '../hooks/useAiAvailable';
import type { Language } from '../i18n/translations';

const URGENCY_STYLES = {
  SEEK_EMERGENCY: { bg: 'bg-red-50',   border: 'border-red-500',   text: 'text-red-800',   icon: '🚨' },
  SEEK_CARE_TODAY:{ bg: 'bg-amber-50', border: 'border-amber-400', text: 'text-amber-800', icon: '⚠️' },
  MONITOR:        { bg: 'bg-blue-50',  border: 'border-blue-300',  text: 'text-blue-800',  icon: 'ℹ️' },
  NORMAL:         { bg: 'bg-green-50', border: 'border-green-300', text: 'text-green-800', icon: '✅' },
};

async function checkSymptoms(symptoms: string, daysSinceBite: string): Promise<SymptomResult> {
  const res = await fetch('/api/ai-check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'symptoms', text: symptoms, daysSinceBite }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json() as SymptomResult;
}

export function SymptomChecker({ language, onFindCare }: { language: Language; onFindCare: () => void }) {
  const bn = language === 'bn';
  const available = useAiAvailable();
  const [open, setOpen] = useState(false);
  const [symptoms, setSymptoms] = useState('');
  const [daysSince, setDaysSince] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SymptomResult | null>(null);
  const [error, setError] = useState(false);

  if (!available) return null;

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    if (!symptoms.trim() || loading) return;
    setLoading(true); setError(false); setResult(null);
    try {
      const r = await checkSymptoms(symptoms.trim(), daysSince);
      setResult(r);
    } catch { setError(true); }
    finally { setLoading(false); }
  }

  const style = result ? URGENCY_STYLES[result.urgencyLevel] : null;

  return (
    <div className="rounded-xl border border-[#172724]/15 bg-white overflow-hidden">
      <button type="button" onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#F7F5EF] transition-colors">
        <div className="flex items-center gap-2">
          <span>🤒</span>
          <span className="text-sm font-bold text-[#172724]">
            {bn ? 'উপসর্গ পরীক্ষা করুন (AI)' : 'Check symptoms (AI)'}
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#145B52]/10 text-[#145B52]">
            Gemini
          </span>
        </div>
        <span className="text-[#172724]/40 text-sm">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="border-t border-[#172724]/10 p-4 space-y-4">
          <p className="text-xs text-[#172724]/60">
            {bn
              ? 'কামড়ের পর কোনো উপসর্গ দেখা দিলে এখানে বর্ণনা করুন। AI জরুরি অবস্থা আছে কিনা মূল্যায়ন করবে।'
              : 'Describe any symptoms since your animal exposure. AI will flag if urgent attention is needed.'}
          </p>

          {!result && (
            <form onSubmit={handleCheck} className="space-y-3">
              <label className="block space-y-1 text-xs font-semibold text-[#172724]">
                <span>{bn ? 'কামড়ের কতদিন পরে?' : 'Days since bite/exposure?'}</span>
                <input type="number" min="0" max="365" value={daysSince}
                  onChange={e => setDaysSince(e.target.value)}
                  placeholder={bn ? 'যেমন: ৫' : 'e.g. 5'}
                  className="min-h-10 w-full rounded-lg border border-[#172724]/25 bg-[#F7F5EF] px-3 py-2 text-sm text-[#172724]" />
              </label>
              <label className="block space-y-1 text-xs font-semibold text-[#172724]">
                <span>{bn ? 'বর্তমান উপসর্গ বর্ণনা করুন' : 'Describe current symptoms'}</span>
                <textarea rows={2} maxLength={500} value={symptoms} onChange={e => setSymptoms(e.target.value)}
                  placeholder={bn
                    ? 'যেমন: জ্বর আছে, মাথা ব্যথা, কামড়ের জায়গায় চুলকানি'
                    : 'e.g. fever, headache, itching at wound site, difficulty swallowing'}
                  className="w-full rounded-lg border border-[#172724]/25 bg-[#F7F5EF] px-3 py-2 text-sm text-[#172724] resize-none" />
              </label>
              <button type="submit" disabled={!symptoms.trim() || loading}
                className="min-h-10 w-full rounded-xl bg-[#172724] px-4 py-2 text-sm font-bold text-white hover:bg-[#145B52] disabled:opacity-40 transition-colors">
                {loading ? (bn ? '⏳ বিশ্লেষণ…' : '⏳ Analysing…') : (bn ? '✨ AI দিয়ে পরীক্ষা করুন' : '✨ Check with AI')}
              </button>
            </form>
          )}

          {error && !loading && (
            <p className="text-xs text-amber-700">
              {bn ? 'AI এখন উপলব্ধ নয়। উপসর্গ গুরুতর হলে সরাসরি ডাক্তার দেখান।' : 'AI unavailable. If symptoms are serious, seek care immediately.'}
              <button type="button" onClick={() => { setError(false); setResult(null); }}
                className="ml-2 underline">{bn ? 'আবার চেষ্টা' : 'Retry'}</button>
            </p>
          )}

          {result && style && (
            <div className={`rounded-xl border-2 ${style.border} ${style.bg} p-3 space-y-2 screen-enter`}>
              <div className="flex items-center gap-2">
                <span className="text-lg">{style.icon}</span>
                <span className={`font-bold text-sm ${style.text}`}>
                  {result.urgencyLevel === 'SEEK_EMERGENCY' && (bn ? 'জরুরি চিকিৎসা প্রয়োজন' : 'SEEK EMERGENCY CARE')}
                  {result.urgencyLevel === 'SEEK_CARE_TODAY' && (bn ? 'আজই ডাক্তার দেখান' : 'Seek care today')}
                  {result.urgencyLevel === 'MONITOR' && (bn ? 'পর্যবেক্ষণ করুন' : 'Monitor closely')}
                  {result.urgencyLevel === 'NORMAL' && (bn ? 'স্বাভাবিক মনে হচ্ছে' : 'Looks normal')}
                </span>
              </div>
              <p className={`text-sm ${style.text}`}>{bn ? result.summaryBn : result.summaryEn}</p>
              <p className={`text-xs font-semibold ${style.text}`}>{bn ? result.actionBn : result.actionEn}</p>
              {result.rabiesRiskFlag && (
                <div className="rounded-lg bg-red-700 text-white px-3 py-2 text-xs font-bold">
                  🚨 {bn ? 'জলাতঙ্কের উপসর্গ সন্দেহজনক — এখনই জরুরি বিভাগে যান' : 'Possible rabies symptoms — go to emergency department immediately'}
                </div>
              )}
              <div className="flex gap-2 pt-1">
                {(result.urgencyLevel === 'SEEK_EMERGENCY' || result.urgencyLevel === 'SEEK_CARE_TODAY') && (
                  <button type="button" onClick={onFindCare}
                    className="flex-1 min-h-9 rounded-lg bg-[#145B52] text-white text-xs font-bold py-2">
                    📍 {bn ? 'চিকিৎসাকেন্দ্র খুঁজুন' : 'Find care'}
                  </button>
                )}
                <button type="button" onClick={() => { setResult(null); setSymptoms(''); setDaysSince(''); }}
                  className="min-h-9 rounded-lg border border-[#172724]/20 text-xs font-semibold px-3 py-2 text-[#172724]">
                  {bn ? 'নতুন' : 'New'}
                </button>
              </div>
              <p className="text-[10px] text-[#172724]/40">
                {bn ? 'AI মূল্যায়ন — চিকিৎসা নির্ণয় নয়।' : 'AI assessment — not a medical diagnosis.'}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
