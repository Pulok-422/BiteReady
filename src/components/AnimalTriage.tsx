import { useState } from 'react';
import type { Language } from '../i18n/translations';

interface Props {
  language: Language;
  onFindCare: () => void;
  onCategoryResult?: (level: 'I' | 'II' | 'III') => void;
}

type AnimalType = 'dog' | 'cat' | 'bat' | 'monkey' | 'jackal' | 'other';
type WoundType = 'none' | 'scratch' | 'bite_minor' | 'bite_deep';
type SiteType = 'hand_arm' | 'trunk_leg' | 'head_neck_face';

interface Category {
  level: 'I' | 'II' | 'III';
  needsRIG: boolean;
  urgency: 'low' | 'medium' | 'high' | 'critical';
}

function getCategory(animal: AnimalType, wound: WoundType, site: SiteType): Category {
  if (wound === 'none') return { level: 'I', needsRIG: false, urgency: 'low' };
  // Bats and jackals are high-risk regardless of wound appearance — escalate
  if (animal === 'bat') return { level: 'III', needsRIG: true, urgency: 'critical' };
  if (animal === 'jackal') return { level: 'III', needsRIG: true, urgency: site === 'head_neck_face' ? 'critical' : 'high' };
  if (wound === 'scratch') return { level: 'II', needsRIG: false, urgency: 'medium' };
  // Category III: deep bite, any bite to head/face/neck
  if (wound === 'bite_deep' || site === 'head_neck_face') {
    return { level: 'III', needsRIG: true, urgency: site === 'head_neck_face' ? 'critical' : 'high' };
  }
  return { level: 'II', needsRIG: false, urgency: 'medium' };
}

const ANIMAL_OPTIONS: { id: AnimalType; labelBn: string; labelEn: string; emoji: string; warningBn?: string; warningEn?: string }[] = [
  { id: 'dog', labelBn: 'কুকুর', labelEn: 'Dog', emoji: '🐕' },
  { id: 'cat', labelBn: 'বিড়াল', labelEn: 'Cat', emoji: '🐈' },
  { id: 'bat', labelBn: 'বাদুড়', labelEn: 'Bat', emoji: '🦇', warningBn: 'সর্বদা Cat III', warningEn: 'Always Cat III' },
  { id: 'jackal', labelBn: 'শিয়াল', labelEn: 'Jackal / Fox', emoji: '🦊', warningBn: 'অত্যন্ত ঝুঁকিপূর্ণ', warningEn: 'Very high risk' },
  { id: 'monkey', labelBn: 'বানর', labelEn: 'Monkey', emoji: '🐒' },
  { id: 'other', labelBn: 'অন্যান্য', labelEn: 'Other animal', emoji: '🐾' },
];

export function AnimalTriage({ language: lang, onFindCare, onCategoryResult }: Props) {
  const [step, setStep] = useState<'animal' | 'wound' | 'site' | 'result'>('animal');
  const [animal, setAnimal] = useState<AnimalType | null>(null);
  const [wound, setWound] = useState<WoundType | null>(null);
  const [site, setSite] = useState<SiteType | null>(null);

  const bn = lang === 'bn';
  const category = animal && wound && site ? getCategory(animal, wound, site) : null;

  const urgencyColors = {
    low: 'bg-green-50 border-green-300 text-green-900',
    medium: 'bg-amber-50 border-amber-300 text-amber-900',
    high: 'bg-orange-50 border-orange-400 text-orange-900',
    critical: 'bg-red-50 border-red-500 text-red-900',
  };

  const catLabel: Record<'I' | 'II' | 'III', { bn: string; en: string }> = {
    I: { bn: 'ক্যাটাগরি ১ — ঝুঁকিমুক্ত', en: 'Category I — No exposure' },
    II: { bn: 'ক্যাটাগরি ২ — টিকা নিন', en: 'Category II — Vaccine needed' },
    III: { bn: 'ক্যাটাগরি ৩ — জরুরি, RIG দরকার', en: 'Category III — Urgent, RIG needed' },
  };

  const reset = () => { setStep('animal'); setAnimal(null); setWound(null); setSite(null); };

  return (
    <div className="rounded-xl border border-[#172724]/15 bg-white overflow-hidden">
      {/* Progress dots */}
      <div className="flex gap-1.5 px-4 pt-3 pb-2 border-b border-[#172724]/10">
        {(['animal', 'wound', 'site', 'result'] as const).map((s, i) => (
          <div key={s} className={`h-1.5 flex-1 rounded-full transition-colors ${
            step === s ? 'bg-[#145B52]' :
            (['animal', 'wound', 'site', 'result'].indexOf(step) > i) ? 'bg-[#145B52]/40' : 'bg-[#172724]/10'
          }`} />
        ))}
      </div>

      <div className="p-4 space-y-4">
        {step === 'animal' && (
          <>
            <h3 className="font-bold text-[#172724]">
              {bn ? 'কোন প্রাণী কামড় বা আঁচড় দিয়েছে?' : 'What animal was involved?'}
            </h3>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {ANIMAL_OPTIONS.map((opt) => (
                <button key={opt.id} type="button"
                  onClick={() => { setAnimal(opt.id); setStep('wound'); }}
                  className="flex flex-col items-center gap-1 rounded-xl border border-[#172724]/20 bg-[#F7F5EF] py-3 px-2 text-center hover:border-[#145B52] hover:bg-[#145B52]/5 transition-colors min-h-16"
                >
                  <span className="text-2xl">{opt.emoji}</span>
                  <span className="text-xs font-semibold text-[#172724]">{bn ? opt.labelBn : opt.labelEn}</span>
                  {opt.warningBn && (
                    <span className="text-[9px] font-bold text-red-600 leading-tight">{bn ? opt.warningBn : opt.warningEn}</span>
                  )}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 'wound' && (
          <>
            <button type="button" onClick={() => setStep('animal')} className="text-xs text-[#145B52] font-semibold">← {bn ? 'পেছনে' : 'Back'}</button>
            <h3 className="font-bold text-[#172724]">
              {bn ? 'ক্ষতের ধরন কী?' : 'What type of wound?'}
            </h3>
            <div className="space-y-2">
              {[
                { id: 'none' as WoundType, labelBn: 'কামড় বা আঁচড় নেই, শুধু লালা স্পর্শ করেছে অক্ষত ত্বকে', labelEn: 'No wound — saliva only on intact skin' },
                { id: 'scratch' as WoundType, labelBn: 'আঁচড় বা হালকা কামড় (ত্বক ছিঁড়েছে, গভীর নয়)', labelEn: 'Scratch or minor bite (skin broken, not deep)' },
                { id: 'bite_minor' as WoundType, labelBn: 'কামড় — মাঝারি (রক্ত বের হয়েছে)', labelEn: 'Bite — moderate (bleeding)' },
                { id: 'bite_deep' as WoundType, labelBn: 'গভীর কামড় বা একাধিক কামড়', labelEn: 'Deep bite or multiple bites' },
              ].map((opt) => (
                <button key={opt.id} type="button"
                  onClick={() => { setWound(opt.id); setStep('site'); }}
                  className="w-full text-left rounded-xl border border-[#172724]/20 bg-[#F7F5EF] px-4 py-3 text-sm font-medium text-[#172724] hover:border-[#145B52] hover:bg-[#145B52]/5 transition-colors min-h-12"
                >
                  {bn ? opt.labelBn : opt.labelEn}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 'site' && (
          <>
            <button type="button" onClick={() => setStep('wound')} className="text-xs text-[#145B52] font-semibold">← {bn ? 'পেছনে' : 'Back'}</button>
            <h3 className="font-bold text-[#172724]">
              {bn ? 'শরীরের কোন অংশে?' : 'Where on the body?'}
            </h3>
            <div className="space-y-2">
              {[
                { id: 'head_neck_face' as SiteType, labelBn: '🔴 মাথা, ঘাড় বা মুখ', labelEn: '🔴 Head, neck or face' },
                { id: 'hand_arm' as SiteType, labelBn: 'হাত বা বাহু', labelEn: 'Hand or arm' },
                { id: 'trunk_leg' as SiteType, labelBn: 'পেট, পিঠ বা পা', labelEn: 'Trunk or leg' },
              ].map((opt) => (
                <button key={opt.id} type="button"
                  onClick={() => {
                    setSite(opt.id);
                    setStep('result');
                    if (animal && wound) {
                      const cat = getCategory(animal, wound, opt.id);
                      onCategoryResult?.(cat.level);
                    }
                  }}
                  className="w-full text-left rounded-xl border border-[#172724]/20 bg-[#F7F5EF] px-4 py-3 text-sm font-medium text-[#172724] hover:border-[#145B52] hover:bg-[#145B52]/5 transition-colors min-h-12"
                >
                  {bn ? opt.labelBn : opt.labelEn}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 'result' && category && (
          <div className="space-y-4">
            <div className={`rounded-xl border-2 p-4 space-y-2 ${urgencyColors[category.urgency]}`}>
              <p className="text-lg font-bold">{bn ? catLabel[category.level].bn : catLabel[category.level].en}</p>
              {category.level === 'I' && (
                <p className="text-sm">{bn ? 'ক্ষত নেই বা অক্ষত ত্বকে শুধু স্পর্শ — এখনই সাবান-পানিতে ধুয়ে ফেলুন। সন্দেহ হলে চিকিৎসকের পরামর্শ নিন।' : 'No wound or intact skin contact. Wash thoroughly. If uncertain, consult a clinician.'}</p>
              )}
              {category.level === 'II' && (
                <p className="text-sm">{bn ? 'সাবান-পানিতে ১৫ মিনিট ধুয়ে দ্রুত DRPCC-তে গিয়ে জলাতঙ্ক টিকা (TCV) নিন।' : 'Wash for 15 min, then get rabies vaccine (TCV) at a DRPCC today.'}</p>
              )}
              {category.level === 'III' && (
                <div className="space-y-1">
                  <p className="text-sm font-bold">{bn ? '⚠ এখনই ধুয়ে জরুরিভাবে হাসপাতালে যান।' : '⚠ Wash immediately and go to hospital urgently.'}</p>
                  <p className="text-sm">{bn ? 'RIG (Rabies Immunoglobulin) এবং TCV উভয়ই দরকার। RIG শুধু IDH ঢাকা ও BITID চট্টগ্রামে নিশ্চিত পাওয়া যায়।' : 'Both RIG (Rabies Immunoglobulin) and TCV vaccine are needed. RIG is reliably available at IDH Dhaka and BITID Chattogram.'}</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={onFindCare}
                className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-[#145B52] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F463F]"
              >
                {bn ? '📍 চিকিৎসাকেন্দ্র খুঁজুন' : '📍 Find care now'}
              </button>
              <a href="tel:16263"
                className="min-h-11 inline-flex items-center gap-2 rounded-xl border border-[#145B52] px-4 py-2 text-sm font-semibold text-[#145B52]"
              >
                📞 16263
              </a>
              <button type="button" onClick={reset}
                className="min-h-11 rounded-xl border border-[#172724]/20 px-4 py-2 text-xs font-semibold text-[#172724]/70"
              >
                {bn ? 'আবার করুন' : 'Start over'}
              </button>
            </div>

            <p className="text-xs text-[#172724]/60">
              {bn
                ? 'এটি একটি সহায়ক তথ্য মাত্র — চূড়ান্ত সিদ্ধান্ত চিকিৎসক নেবেন। WHO SEARO ও DGHS নির্দেশিকা অনুযায়ী।'
                : 'This is informational guidance only — a clinician makes the final assessment. Based on WHO SEARO & DGHS guidelines.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
