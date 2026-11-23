/**
 * AITriage — Gemini-powered wound assessment
 * User describes what happened → Gemini returns WHO category + urgency + next steps
 * Runs entirely client-side. No personal data sent — only the incident description.
 * Clearly labelled as AI-assisted, not a medical diagnosis.
 */

import { useState } from 'react';
import type { Language } from '../i18n/translations';

interface TriageResult {
  category: 'I' | 'II' | 'III' | 'UNKNOWN';
  urgency: 'LOW' | 'MODERATE' | 'HIGH' | 'EMERGENCY';
  summaryEn: string;
  summaryBn: string;
  nextStepEn: string;
  nextStepBn: string;
  seekCareNow: boolean;
  rigIndicated: boolean;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
}

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY as string;
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`;

const CATEGORY_COLORS = {
  I:       { bg: 'bg-green-50',  border: 'border-green-300', text: 'text-green-800',  badge: 'bg-green-100 text-green-800' },
  II:      { bg: 'bg-amber-50',  border: 'border-amber-300', text: 'text-amber-800',  badge: 'bg-amber-100 text-amber-800' },
  III:     { bg: 'bg-red-50',    border: 'border-red-400',   text: 'text-red-800',    badge: 'bg-red-100 text-red-800' },
  UNKNOWN: { bg: 'bg-gray-50',   border: 'border-gray-300',  text: 'text-gray-800',   badge: 'bg-gray-100 text-gray-700' },
};

function buildPrompt(description: string): string {
  return `You are a rabies post-exposure prophylaxis (PEP) triage assistant trained on WHO guidelines.

A person in Bangladesh has described an animal exposure. Classify it and advise.

WHO bite categories:
- Category I: touching/feeding animals, licks on intact skin → no PEP needed
- Category II: nibbling of uncovered skin, minor scratches without bleeding → PEP needed (vaccine only)
- Category III: single or multiple transdermal bites/scratches, contamination of mucous membrane, bat contact → PEP + RIG needed immediately

User's description: "${description}"

Respond ONLY with valid JSON. No markdown, no explanation:
{
  "category": "I" | "II" | "III" | "UNKNOWN",
  "urgency": "LOW" | "MODERATE" | "HIGH" | "EMERGENCY",
  "summaryEn": "1-sentence assessment in English",
  "summaryBn": "1-sentence assessment in Bangla",
  "nextStepEn": "What to do right now, in English (1-2 sentences)",
  "nextStepBn": "এখনই কী করবেন, বাংলায় (১-২ বাক্য)",
  "seekCareNow": true | false,
  "rigIndicated": true | false,
  "confidence": "HIGH" | "MEDIUM" | "LOW"
}

If the description is too vague to classify, use UNKNOWN and LOW confidence.
Never discourage seeking care — when in doubt, recommend assessment.`;
}

async function callGemini(description: string): Promise<TriageResult> {
  const res = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: buildPrompt(description) }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 512 },
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const raw = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
  return JSON.parse(cleaned) as TriageResult;
}

interface Props {
  language: Language;
  onFindCare: () => void;
  onCategoryResult?: (category: 'I' | 'II' | 'III' | 'UNKNOWN') => void;
}

export function AITriage({ language, onFindCare, onCategoryResult }: Props) {
  const bn = language === 'bn';
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TriageResult | null>(null);
  const [error, setError] = useState(false);

  const hasKey = !!API_KEY;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!description.trim() || loading) return;
    setLoading(true);
    setError(false);
    setResult(null);
    try {
      const r = await callGemini(description.trim());
      setResult(r);
      onCategoryResult?.(r.category);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  if (!hasKey) return null;

  const colors = result ? CATEGORY_COLORS[result.category] : null;

  return (
    <div className="rounded-xl border border-[#145B52]/25 bg-white p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <h3 className="font-bold text-[#172724] flex items-center gap-2">
            <span className="text-base">✨</span>
            <span>{bn ? 'AI-সহায়তায় ক্ষত মূল্যায়ন' : 'AI-assisted wound assessment'}</span>
          </h3>
          <p className="text-xs text-[#172724]/60">
            {bn
              ? 'কী ঘটেছে বর্ণনা করুন — Gemini AI WHO নির্দেশিকা অনুযায়ী ক্যাটাগরি নির্ধারণ করবে'
              : 'Describe what happened — Gemini AI classifies by WHO guidelines'}
          </p>
        </div>
        <span className="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#145B52]/10 text-[#145B52]">
          Gemini AI
        </span>
      </div>

      {/* Input form */}
      {!result && (
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#172724]">
              {bn ? 'কামড় বা আঁচড়ের বিবরণ দিন' : 'Describe the bite or scratch'}
            </span>
            <textarea
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder={bn
                ? 'যেমন: কুকুর আমার হাতে কামড় দিয়েছে, রক্ত বের হয়েছে। অথবা: বিড়াল আঁচড় দিয়েছে, সামান্য লাল হয়েছে।'
                : 'e.g. A stray dog bit my hand and drew blood. Or: A cat scratched my arm, slight redness but no bleeding.'}
              className="w-full rounded-lg border border-[#172724]/25 bg-[#F7F5EF] px-3 py-2.5 text-sm text-[#172724] placeholder:text-[#172724]/40 focus:outline-none focus:ring-2 focus:ring-[#145B52]/30 resize-none"
              maxLength={500}
              disabled={loading}
            />
            <p className="text-[10px] text-[#172724]/40">
              {bn
                ? 'ব্যক্তিগত তথ্য (নাম, ফোন) লিখবেন না — শুধু ঘটনার বিবরণ'
                : 'No personal details (name, phone) — describe the incident only'}
            </p>
          </label>

          <button
            type="submit"
            disabled={!description.trim() || loading || description.trim().length < 10}
            className="min-h-11 w-full rounded-xl bg-[#145B52] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F463F] disabled:opacity-40 transition-all active:scale-[0.98]"
          >
            {loading
              ? (bn ? '⏳ বিশ্লেষণ চলছে…' : '⏳ Analysing…')
              : (bn ? '✨ AI দিয়ে মূল্যায়ন করুন' : '✨ Assess with AI')}
          </button>
        </form>
      )}

      {/* Loading shimmer */}
      {loading && (
        <div className="space-y-2 animate-pulse">
          <div className="h-4 bg-[#E5E7EB] rounded w-3/4" />
          <div className="h-4 bg-[#E5E7EB] rounded w-1/2" />
          <div className="h-10 bg-[#E5E7EB] rounded" />
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-sm text-amber-800 space-y-2">
          <p className="font-semibold">
            {bn ? 'AI মূল্যায়ন করতে পারেনি' : 'AI assessment unavailable'}
          </p>
          <p className="text-xs">
            {bn
              ? 'নিচের ম্যানুয়াল ক্যাটাগরি চেক ব্যবহার করুন অথবা সরাসরি চিকিৎসাকেন্দ্রে যান।'
              : 'Use the manual category check below or go directly to a facility.'}
          </p>
          <button type="button" onClick={() => { setError(false); setDescription(''); }}
            className="text-xs font-semibold text-amber-700 underline">
            {bn ? 'আবার চেষ্টা করুন' : 'Try again'}
          </button>
        </div>
      )}

      {/* Result */}
      {result && !loading && colors && (
        <div className={`rounded-xl border-2 ${colors.border} ${colors.bg} p-4 space-y-3 screen-enter`}>
          {/* Category badge + urgency */}
          <div className="flex flex-wrap items-center gap-2">
            <span className={`font-black text-lg px-3 py-1 rounded-lg ${colors.badge}`}>
              {result.category === 'UNKNOWN'
                ? (bn ? 'অনিশ্চিত' : 'Unclear')
                : `Category ${result.category}`}
            </span>
            {result.urgency === 'EMERGENCY' && (
              <span className="animate-pulse font-bold text-xs px-2 py-1 rounded-full bg-red-600 text-white">
                🚨 {bn ? 'জরুরি' : 'EMERGENCY'}
              </span>
            )}
            {result.urgency === 'HIGH' && (
              <span className="font-bold text-xs px-2 py-1 rounded-full bg-red-100 text-red-700">
                ⚠ {bn ? 'উচ্চ ঝুঁকি' : 'HIGH RISK'}
              </span>
            )}
            {result.urgency === 'MODERATE' && (
              <span className="font-bold text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-700">
                {bn ? 'মাঝারি ঝুঁকি' : 'Moderate risk'}
              </span>
            )}
            {result.confidence === 'LOW' && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">
                {bn ? 'কম নিশ্চিত' : 'Low confidence'}
              </span>
            )}
          </div>

          {/* Summary */}
          <p className={`text-sm font-semibold ${colors.text}`}>
            {bn ? result.summaryBn : result.summaryEn}
          </p>

          {/* Next step */}
          <div className={`rounded-lg bg-white/60 border ${colors.border} px-3 py-2.5 space-y-1`}>
            <p className="text-xs font-bold text-[#172724]">{bn ? 'এখনই করুন:' : 'Do now:'}</p>
            <p className="text-sm text-[#172724]">{bn ? result.nextStepBn : result.nextStepEn}</p>
          </div>

          {/* RIG indicator */}
          {result.rigIndicated && (
            <div className="rounded-lg bg-red-100 border border-red-300 px-3 py-2 text-xs font-bold text-red-800">
              💉 {bn
                ? 'RIG (ইমিউনোগ্লোবুলিন) প্রয়োজন হতে পারে — শুধুমাত্র IDH ঢাকা ও BITID চট্টগ্রামে বিনামূল্যে পাওয়া যায়'
                : 'RIG (immunoglobulin) may be needed — free only at IDH Dhaka & BITID Chattogram'}
            </div>
          )}

          {/* CTA buttons */}
          <div className="flex flex-wrap gap-2 pt-1">
            {result.seekCareNow && (
              <button type="button" onClick={onFindCare}
                className="min-h-11 flex-1 rounded-xl bg-[#145B52] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0F463F] transition-colors">
                📍 {bn ? 'এখনই চিকিৎসাকেন্দ্র খুঁজুন' : 'Find care now'}
              </button>
            )}
            <button type="button"
              onClick={() => { setResult(null); setDescription(''); onCategoryResult?.('UNKNOWN'); }}
              className="min-h-11 rounded-xl border border-[#172724]/25 px-4 py-2.5 text-sm font-semibold text-[#172724] hover:bg-[#F7F5EF] transition-colors">
              {bn ? 'নতুন মূল্যায়ন' : 'New assessment'}
            </button>
          </div>

          {/* AI disclaimer */}
          <p className="text-[10px] text-[#172724]/50 leading-relaxed">
            {bn
              ? '⚠ এটি AI-সহায়তায় প্রাথমিক মূল্যায়ন — চিকিৎসা নির্ণয় নয়। সন্দেহ হলে সবসময় চিকিৎসকের পরামর্শ নিন।'
              : '⚠ This is an AI-assisted preliminary assessment — not a medical diagnosis. When in doubt, always seek clinical evaluation.'}
          </p>
        </div>
      )}
    </div>
  );
}
