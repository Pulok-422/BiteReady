import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, Printer } from 'lucide-react';
import type { DirectorySnapshot, ReviewedContentPack } from '../domain/types';

interface PrintShareViewProps {
  contentPack: ReviewedContentPack;
  snapshot: DirectorySnapshot;
  onBack: () => void;
}

export const PrintShareView: React.FC<PrintShareViewProps> = ({
  contentPack,
  snapshot,
  onBack,
}) => {
  const [copied, setCopied] = useState(false);

  const shareText = [
    `BiteReady — ${contentPack.actionCardTitleBn}`,
    `তথ্যের তারিখ: ${contentPack.contentDate} | সংস্করণ: ${snapshot.version}`,
    '',
    ...contentPack.actionSteps.map(
      (s) => `${s.stepNumber}. ${s.titleBn}: ${s.detailBn}`,
    ),
    '',
    `স্বাস্থ্য পরামর্শ (${snapshot.approvedContactInfo.healthAdviceLabelBn}): ${snapshot.approvedContactInfo.healthAdviceNumber}`,
    `জাতীয় জরুরি সেবা (${snapshot.approvedContactInfo.emergencyLabelBn}): ${snapshot.approvedContactInfo.emergencyNumber}`,
    '',
    contentPack.nonDiagnosticNoticeBn,
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-5" data-testid="print-share-view">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>ফিরে যান</span>
        </button>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold inline-flex items-center gap-2"
          >
            {copied ? (
              <Check className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{copied ? 'কপি হয়েছে' : 'সারাংশ কপি করুন'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            data-testid="trigger-print-btn"
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>প্রিন্ট করুন</span>
          </button>
        </div>
      </div>

      {/* Printable Sheet */}
      <article className="print-only-clean rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <header className="border-b border-slate-300 pb-4 space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900">
              BiteReady — জরুরি রেফারেন্স কার্ড
            </h1>
            <span className="text-xs font-semibold text-slate-700 tabular-nums">
              তথ্যের তারিখ: {contentPack.contentDate} · স্ন্যাপশট: {snapshot.version}
            </span>
          </div>
          <p className="text-sm text-slate-700">
            কুকুর কামড়ালে বা আঁচড় দিলে কী করবেন, কোথায় যাবেন (ঢাকা)
          </p>
          <p className="text-xs text-slate-600">{contentPack.provenanceNoteBn}</p>
        </header>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">তাৎক্ষণিক করণীয়</h2>
          <ol className="space-y-2 text-sm text-slate-800">
            {contentPack.actionSteps.map((s) => (
              <li key={s.stepNumber}>
                <strong>
                  {s.stepNumber}. {s.titleBn}:
                </strong>{' '}
                {s.detailBn}
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-2 border-t border-slate-200 pt-4">
          <h2 className="text-base font-bold text-slate-900">যা করবেন না</h2>
          <ul className="list-disc pl-5 space-y-1 text-sm text-slate-800">
            {contentPack.doNotDoBn.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-200 pt-4 text-sm">
          <div className="rounded-xl border border-slate-300 p-3 space-y-1">
            <p className="font-bold text-teal-900">
              স্বাস্থ্য পরামর্শ: {snapshot.approvedContactInfo.healthAdviceNumber}
            </p>
            <p className="text-xs text-slate-700">
              {snapshot.approvedContactInfo.healthAdviceLabelBn}
            </p>
            <p className="text-[11px] text-slate-600">
              {snapshot.approvedContactInfo.healthAdviceSourceNoteBn}
            </p>
          </div>
          <div className="rounded-xl border border-slate-300 p-3 space-y-1">
            <p className="font-bold text-red-900">
              জাতীয় জরুরি সেবা: {snapshot.approvedContactInfo.emergencyNumber}
            </p>
            <p className="text-xs text-slate-700">
              {snapshot.approvedContactInfo.emergencyLabelBn}
            </p>
            <p className="text-[11px] text-slate-600 break-all">
              সূত্র: {snapshot.approvedContactInfo.emergencySourceUrl}
            </p>
          </div>
        </section>

        <footer className="border-t border-slate-200 pt-3 text-xs text-slate-700">
          {contentPack.nonDiagnosticNoticeBn}
        </footer>
      </article>
    </div>
  );
};
