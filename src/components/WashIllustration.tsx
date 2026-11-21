import type { Language } from '../i18n/translations';
import { UI_COPY } from '../i18n/translations';

export function WashIllustration({ language }: { language: Language }) {
  const t = UI_COPY[language];
  return (
    <div
      role="img"
      aria-label={t.washIllustrationLabel}
      className="flex items-center gap-3 rounded-lg bg-[#F2EFE6] px-3 py-2.5 border border-[#172724]/10"
    >
      <svg
        viewBox="0 0 120 56"
        className="h-12 w-24 shrink-0"
        aria-hidden="true"
      >
        {/* Running tap */}
        <path
          d="M14 14 H36 Q42 14 42 20 V24"
          fill="none"
          stroke="#172724"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <line x1="22" y1="8" x2="22" y2="14" stroke="#172724" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="17" y1="8" x2="27" y2="8" stroke="#172724" strokeWidth="2.5" strokeLinecap="round" />
        {/* Water stream */}
        <path
          d="M42 28 C40 34 40 40 42 46 M46 30 C48 36 48 41 46 47"
          fill="none"
          stroke="#145B52"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Soap bar */}
        <rect
          x="58"
          y="20"
          width="24"
          height="14"
          rx="5"
          fill="#FFFFFF"
          stroke="#145B52"
          strokeWidth="2"
        />
        <circle cx="65" cy="14" r="2.2" fill="#145B52" fillOpacity="0.45" />
        <circle cx="72" cy="11" r="1.6" fill="#145B52" fillOpacity="0.35" />
        {/* 15 min timer dial */}
        <circle cx="101" cy="28" r="13" fill="#FFFFFF" stroke="#145B52" strokeWidth="2" />
        <line x1="101" y1="28" x2="101" y2="20" stroke="#172724" strokeWidth="2" strokeLinecap="round" />
        <line x1="101" y1="28" x2="107" y2="31" stroke="#145B52" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <div className="text-xs leading-snug text-[#172724]">
        <span className="font-bold text-[#145B52] tabular-nums">
          {language === 'bn' ? '১৫+ মিনিট · সাবান + প্রবহমান পানি' : '15+ min · Soap + running water'}
        </span>
        <span className="block text-[#172724]/75">
          {language === 'bn'
            ? 'প্রাথমিক চিত্র (চিকিৎসক পর্যালোচনা সাপেক্ষ)'
            : 'Instructional diagram (pending clinician review)'}
        </span>
      </div>
    </div>
  );
}
