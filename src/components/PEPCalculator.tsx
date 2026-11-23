import { useState } from 'react';
import type { Language } from '../i18n/translations';

interface Props {
  language: Language;
}

interface DoseDate {
  label: string;
  labelBn: string;
  date: string;
  dayOffset: number;
}

function addDays(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function formatDate(iso: string, lang: Language): string {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });
}

function isToday(iso: string): boolean {
  return iso === new Date().toISOString().slice(0, 10);
}

function isPast(iso: string): boolean {
  return iso < new Date().toISOString().slice(0, 10);
}

function buildWhatsAppText(schedule: DoseDate[], lang: Language): string {
  const bn = lang === 'bn';
  const header = bn
    ? '🐾 BiteReady — আমার জলাতঙ্ক টিকার সূচি (WHO Essen ID প্রোটোকল):\n\n'
    : '🐾 BiteReady — My rabies PEP schedule (WHO Essen intradermal protocol):\n\n';
  const lines = schedule.map(d => {
    const label = bn ? d.labelBn : d.label;
    const date = formatDate(d.date, lang);
    return `${label}: ${date}`;
  }).join('\n');
  const footer = bn
    ? '\n\n⚠ চিকিৎসকের দেওয়া সূচি সর্বদা অনুসরণ করুন। সব ডোজ নেওয়া বাধ্যতামূলক।'
    : '\n\n⚠ Always follow your clinician\'s prescribed schedule. All doses are essential.';
  return header + lines + footer;
}

export function PEPCalculator({ language: lang }: Props) {
  const [day0, setDay0] = useState('');
  const [schedule, setSchedule] = useState<DoseDate[] | null>(null);
  const [shared, setShared] = useState(false);
  const bn = lang === 'bn';

  function calculate() {
    if (!day0) return;
    const base = new Date(day0 + 'T00:00:00');
    setSchedule([
      { label: 'Dose 1 (Day 0)',  labelBn: 'ডোজ ১ (দিন ০)',  date: addDays(base, 0),  dayOffset: 0  },
      { label: 'Dose 2 (Day 3)',  labelBn: 'ডোজ ২ (দিন ৩)',  date: addDays(base, 3),  dayOffset: 3  },
      { label: 'Dose 3 (Day 7)',  labelBn: 'ডোজ ৩ (দিন ৭)',  date: addDays(base, 7),  dayOffset: 7  },
      { label: 'Dose 4 (Day 14)', labelBn: 'ডোজ ৪ (দিন ১৪)', date: addDays(base, 14), dayOffset: 14 },
    ]);
    setShared(false);
  }

  // Missed dose detection
  const missedDoses = schedule?.filter(d => isPast(d.date) && !isToday(d.date)) ?? [];
  const nextUpcoming = schedule?.find(d => !isPast(d.date) && !isToday(d.date));
  const todayDose = schedule?.find(d => isToday(d.date));

  function shareWhatsApp() {
    if (!schedule) return;
    const text = buildWhatsAppText(schedule, lang);
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener');
    setShared(true);
  }

  async function copySchedule() {
    if (!schedule) return;
    const text = buildWhatsAppText(schedule, lang);
    try {
      await navigator.clipboard.writeText(text);
      setShared(true);
      setTimeout(() => setShared(false), 3000);
    } catch { /* ignore */ }
  }

  return (
    <div className="rounded-xl border border-[#145B52]/25 bg-white p-4 sm:p-5 space-y-4">
      <div className="space-y-1">
        <h3 className="font-bold text-[#172724]">
          {bn ? 'টিকার সূচি হিসাব করুন' : 'PEP Dose Schedule Calculator'}
        </h3>
        <p className="text-xs text-[#172724]/70">
          {bn
            ? 'প্রথম টিকার তারিখ দিন — বাকি ডোজের তারিখ স্বয়ংক্রিয়ভাবে দেখাবে (WHO Essen ৪-ডোজ ID সূচি)'
            : 'Enter Day 0 date — your full 4-dose schedule appears (WHO Essen intradermal protocol)'}
        </p>
      </div>

      <div className="flex flex-wrap gap-3 items-end">
        <label className="flex flex-col gap-1 text-sm font-semibold text-[#172724]">
          <span>{bn ? 'প্রথম টিকার তারিখ (দিন ০)' : 'First vaccine date (Day 0)'}</span>
          <input
            type="date"
            value={day0}
            onChange={(e) => { setDay0(e.target.value); setSchedule(null); }}
            className="min-h-11 rounded-lg border border-[#172724]/25 bg-[#F7F5EF] px-3 py-2 text-sm tabular-nums text-[#172724]"
          />
        </label>
        <button type="button" onClick={calculate} disabled={!day0}
          className="min-h-11 rounded-xl bg-[#145B52] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F463F] disabled:opacity-40 transition-colors">
          {bn ? 'সূচি দেখুন' : 'Show schedule'}
        </button>
      </div>

      {schedule && (
        <div className="space-y-2">
          {/* Missed dose alert */}
          {missedDoses.length > 0 && (
            <div className="rounded-lg bg-red-50 border-2 border-red-400 px-3 py-2.5 text-sm text-red-800 font-semibold space-y-1">
              <p>🚨 {bn
                ? `আপনি ${missedDoses.length}টি ডোজ মিস করেছেন — এখনই চিকিৎসাকেন্দ্রে যোগাযোগ করুন`
                : `You may have missed ${missedDoses.length} dose${missedDoses.length > 1 ? 's' : ''} — contact your clinic immediately`}
              </p>
              <p className="text-xs font-normal">
                {bn
                  ? 'আংশিক PEP কম সুরক্ষা দেয়। দেরি হলেও ডোজ নেওয়া বন্ধ করবেন না।'
                  : 'Partial PEP provides reduced protection. Even if delayed, do not stop taking doses.'}
              </p>
            </div>
          )}

          {/* Today's dose alert */}
          {todayDose && (
            <div className="rounded-lg bg-[#145B52]/10 border border-[#145B52] px-3 py-2.5 text-sm text-[#145B52] font-bold">
              💉 {bn ? `আজ ${todayDose.labelBn} নেওয়ার দিন!` : `Today is your ${todayDose.label} day!`}
            </div>
          )}

          {/* Next upcoming dose */}
          {nextUpcoming && !todayDose && (
            <div className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-xs text-blue-800">
              📅 {bn
                ? `পরবর্তী ডোজ: ${nextUpcoming.labelBn} — ${formatDate(nextUpcoming.date, lang)}`
                : `Next dose: ${nextUpcoming.label} — ${formatDate(nextUpcoming.date, lang)}`}
            </div>
          )}

          {/* Schedule list */}
          {schedule.map((dose) => {
            const done = isPast(dose.date) && !isToday(dose.date);
            const today = isToday(dose.date);
            return (
              <div key={dose.label}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${
                  today ? 'border-[#145B52] bg-[#145B52]/5 ring-1 ring-[#145B52]/20' :
                  done  ? 'border-[#172724]/10 bg-[#F7F5EF]/60 opacity-70' :
                          'border-[#172724]/15 bg-white'
                }`}>
                <div className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${
                  today ? 'bg-[#145B52] text-white' :
                  done  ? 'bg-[#172724]/15 text-[#172724]/50' :
                          'bg-[#145B52]/10 text-[#145B52]'
                }`}>
                  {done ? '✓' : today ? '!' : dose.dayOffset === 0 ? '1' : dose.dayOffset === 3 ? '2' : dose.dayOffset === 7 ? '3' : '4'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold ${done ? 'text-[#172724]/50 line-through' : 'text-[#172724]'}`}>
                    {bn ? dose.labelBn : dose.label}
                  </p>
                  <p className={`text-sm tabular-nums ${today ? 'font-bold text-[#145B52]' : 'text-[#172724]/70'}`}>
                    {formatDate(dose.date, lang)}{today ? (bn ? ' — আজ!' : ' — Today!') : ''}
                  </p>
                </div>
              </div>
            );
          })}

          {/* Share / copy row */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" onClick={shareWhatsApp}
              className="min-h-10 flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 text-sm font-bold text-white hover:bg-[#1db954] transition-colors">
              <span>💬</span>
              <span>{bn ? 'WhatsApp-এ শেয়ার করুন' : 'Share on WhatsApp'}</span>
            </button>
            <button type="button" onClick={copySchedule}
              className="min-h-10 rounded-xl border border-[#172724]/25 px-4 py-2 text-sm font-semibold text-[#172724] hover:bg-[#F7F5EF] transition-colors">
              {shared ? (bn ? '✓ কপি হয়েছে' : '✓ Copied') : (bn ? 'কপি করুন' : 'Copy')}
            </button>
          </div>

          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-800 space-y-1">
            <p className="font-bold">{bn ? '⚠ গুরুত্বপূর্ণ:' : '⚠ Important:'}</p>
            <p>{bn
              ? 'মাত্র ১৭% রোগী পুরো কোর্স সম্পন্ন করেন। সব ডোজ নেওয়া বাধ্যতামূলক।'
              : 'Only 17% of patients complete the full course. All doses are essential to prevent rabies.'}
            </p>
            <p>{bn
              ? 'চিকিৎসকের দেওয়া সূচি সর্বদা অনুসরণ করুন। এই হিসাব শুধু তথ্যের জন্য।'
              : 'Always follow your clinician\'s schedule. This calculator is informational only.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
