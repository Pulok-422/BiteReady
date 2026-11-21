import React, { useState } from 'react';
import { Phone, ShieldAlert, Stethoscope } from 'lucide-react';
import type { ApprovedContactInfo } from '../domain/types';

interface ContactsSectionProps {
  contacts: ApprovedContactInfo;
  compact?: boolean;
}

export const ContactsSection: React.FC<ContactsSectionProps> = ({
  contacts,
  compact = false,
}) => {
  const [pendingDialNotice, setPendingDialNotice] = useState<string | null>(
    null,
  );

  return (
    <section
      aria-label="জরুরি সেবা ও স্বাস্থ্য পরামর্শ যোগাযোগ"
      className="space-y-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900">
          আলাদা দুটি যোগাযোগ মাধ্যম (ঐচ্ছিক)
        </h2>
        <span className="text-xs text-slate-600">
          {contacts.verifiedForLiveRelease
            ? 'সরকারি সূত্র যাচাইকৃত'
            : 'লাইভ প্রকাশের আগে সরকারি নম্বর পুনরায় যাচাই করুন'}
        </span>
      </div>

      <div
        className={
          compact
            ? 'grid grid-cols-1 gap-3'
            : 'grid grid-cols-1 md:grid-cols-2 gap-4'
        }
      >
        {/* Health Advice Contact — Distinct from Emergency */}
        <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-teal-900 font-semibold text-sm">
              <Stethoscope className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>স্বাস্থ্য পরামর্শ (চিকিৎসকের কথা বলার জন্য)</span>
            </div>
            <p className="text-sm font-bold text-slate-900">
              {contacts.healthAdviceLabelBn}
            </p>
            <p className="text-xs text-slate-700 leading-relaxed">
              {contacts.healthAdviceDescriptionBn}
            </p>
            <p className="text-xs text-slate-600">
              {contacts.healthAdviceSourceNoteBn}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-teal-200/70">
            <span className="text-lg font-bold tracking-tight text-teal-900 tabular-nums">
              নম্বর: {contacts.healthAdviceNumber}
            </span>
            {contacts.verifiedForLiveRelease ? (
              <a
                href={`tel:${contacts.healthAdviceNumber}`}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>স্বাস্থ্য পরামর্শে কল করুন</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setPendingDialNotice(
                    `নম্বর ${contacts.healthAdviceNumber}: এটি ডেমো/প্রাক-প্রকাশ মোডে রয়েছে। লাইভ ব্যবহারের আগে সরকারি সূত্র (DGHS) থেকে নম্বর নিশ্চিত হয়ে সরাসরি ডায়াল করুন।`,
                  )
                }
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-teal-700 text-teal-900 bg-white text-sm font-semibold hover:bg-teal-50 transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>নম্বর দেখুন ({contacts.healthAdviceNumber})</span>
              </button>
            )}
          </div>
        </div>

        {/* National Emergency Services — Distinct from Health Advice */}
        <div className="rounded-2xl border border-red-200 bg-red-50/50 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-red-900 font-semibold text-sm">
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>জরুরি সেবা (অ্যাম্বুলেন্স / পুলিশ / জীবন-সংকট)</span>
            </div>
            <p className="text-sm font-bold text-slate-900">
              {contacts.emergencyLabelBn}
            </p>
            <p className="text-xs text-slate-700 leading-relaxed">
              {contacts.emergencyDescriptionBn}
            </p>
            <p className="text-xs text-slate-600 break-all">
              তথ্যসূত্র: {contacts.emergencySourceUrl}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-red-200/70">
            <span className="text-lg font-bold tracking-tight text-red-900 tabular-nums">
              জরুরি নম্বর: {contacts.emergencyNumber}
            </span>
            {contacts.verifiedForLiveRelease ? (
              <a
                href={`tel:${contacts.emergencyNumber}`}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-red-700 text-white text-sm font-semibold hover:bg-red-800 transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>জরুরি কল ({contacts.emergencyNumber})</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setPendingDialNotice(
                    `জরুরি নম্বর ${contacts.emergencyNumber}: ডেমো/প্রাক-প্রকাশ মোডে সরাসরি অটো-ডায়াল নিষ্ক্রিয় রাখা হয়েছে। প্রয়োজনে সরকারি হটলাইন ডিরেক্টরি যাচাই করে ফোনে ${contacts.emergencyNumber} ডায়াল করুন।`,
                  )
                }
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-red-700 text-red-900 bg-white text-sm font-semibold hover:bg-red-50 transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>জরুরি নম্বর ({contacts.emergencyNumber})</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {pendingDialNotice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs sm:text-sm text-amber-950 flex items-start justify-between gap-3"
        >
          <span>{pendingDialNotice}</span>
          <button
            type="button"
            onClick={() => setPendingDialNotice(null)}
            className="min-h-[44px] min-w-[44px] px-2 text-xs font-semibold text-amber-900 underline shrink-0"
          >
            বন্ধ করুন
          </button>
        </div>
      )}
    </section>
  );
};
