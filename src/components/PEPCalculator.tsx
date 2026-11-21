import { useState } from 'react';
import type { Language } from '../i18n/translations';

interface Props {
  language: Language;
}

interface DoseDate {
  label: string;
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

export function PEPCalculator({ language: lang }: Props) {
  const [day0, setDay0] = useState('');
  const [schedule, setSchedule] = useState<DoseDate[] | null>(null);
  const bn = lang === 'bn';

  function calculate() {
    if (!day0) return;
    const base = new Date(day0 + 'T00:00:00');
    // WHO Essen intradermal schedule (most common in Bangladesh): Days 0, 3, 7, 14
    setSchedule([
      { label: bn ? 'ডোজ ১ (দিন ০)' : 'Dose 1 (Day 0)', date: addDays(base, 0), dayOffset: 0 },
      { label: bn ? 'ডোজ ২ (দিন ৩)' : 'Dose 2 (Day 3)', date: addDays(base, 3), dayOffset: 3 },
      { label: bn ? 'ডোজ ৩ (দিন ৭)' : 'Dose 3 (Day 7)', date: addDays(base, 7), dayOffset: 7 },
      { label: bn ? 'ডোজ ৪ (দিন ১৪)' : 'Dose 4 (Day 14)', date: addDays(base, 14), dayOffset: 14 },
    ]);
  }

  return (
    <div className="rounded-xl border border-[#145B52]/25 bg-white p-4 sm:p-5 space-y-4">
      <div className="space-y-1">
        <h3 className="font-bold text-[#172724]">
          {bn ? 'টিকার সূচি হিসাব করুন' : 'PEP Dose Schedule Calculator'}
        </h3>
        <p className="text-xs text-[#172724]/70">
          {bn
            ? 'প্রথম টিকার তারিখ দিন — বাকি ডোজের তারিখ স্বয়ংক্রিয়ভাবে দেখাবে (WHO Essen ৪-ডোজ ID সূচি অনুযায়ী)'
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
        <button
          type="button"
          onClick={calculate}
          disabled={!day0}
          className="min-h-11 rounded-xl bg-[#145B52] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F463F] disabled:opacity-40"
        >
          {bn ? 'সূচি দেখুন' : 'Show schedule'}
        </button>
      </div>

      {schedule && (
        <div className="space-y-2">
          {schedule.map((dose) => {
            const done = isPast(dose.date) && !isToday(dose.date);
            const today = isToday(dose.date);
            return (
              <div key={dose.label}
                className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${
                  today ? 'border-[#145B52] bg-[#145B52]/5 ring-1 ring-[#145B52]/20' :
                  done ? 'border-[#172724]/10 bg-[#F7F5EF]/60' :
                  'border-[#172724]/15 bg-white'
                }`}
              >
                <div className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${
                  today ? 'bg-[#145B52] text-white' :
                  done ? 'bg-[#172724]/15 text-[#172724]/50' :
                  'bg-[#145B52]/10 text-[#145B52]'
                }`}>
                  {done ? '✓' : today ? '!' : dose.dayOffset === 0 ? '1' : dose.dayOffset === 3 ? '2' : dose.dayOffset === 7 ? '3' : '4'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold ${done ? 'text-[#172724]/50 line-through' : 'text-[#172724]'}`}>
                    {dose.label}
                  </p>
                  <p className={`text-sm tabular-nums ${today ? 'font-bold text-[#145B52]' : 'text-[#172724]/70'}`}>
                    {formatDate(dose.date, lang)}{today ? (bn ? ' — আজ!' : ' — Today!') : ''}
                  </p>
                </div>
              </div>
            );
          })}

          <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-800 space-y-1">
            <p className="font-bold">{bn ? '⚠ গুরুত্বপূর্ণ:' : '⚠ Important:'}</p>
            <p>{bn
              ? 'শুধুমাত্র ১৭% রোগী পুরো কোর্স সম্পন্ন করেন। সব ডোজ নিলে জলাতঙ্ক প্রতিরোধ করা যায়।'
              : 'Only 17% of patients complete the full course. Completing all doses is what prevents rabies.'}
            </p>
            <p>{bn
              ? 'চিকিৎসক আলাদা সূচি দিলে সেটি অনুসরণ করুন। এই হিসাব শুধু তথ্যের জন্য।'
              : 'Always follow your clinician\'s prescribed schedule. This calculator is informational only.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
