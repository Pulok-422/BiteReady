import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  MapPin,
  Printer,
  Volume2,
} from 'lucide-react';
import type {
  DirectorySnapshot,
  ReviewedContentPack,
} from '../domain/types';
import { ContactsSection } from './ContactsSection';

interface ActionCardViewProps {
  contentPack: ReviewedContentPack;
  snapshot: DirectorySnapshot;
  onBackHome: () => void;
  onOpenCareFinder: () => void;
  onOpenPrintView: () => void;
}

export const ActionCardView: React.FC<ActionCardViewProps> = ({
  contentPack,
  snapshot,
  onBackHome,
  onOpenCareFinder,
  onOpenPrintView,
}) => {
  return (
    <div className="space-y-6" data-testid="action-card-view">
      {/* Top Action Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>হোমে ফিরুন</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
          <span>
            {contentPack.approvalStatus === 'APPROVED'
              ? 'অনুমোদিত ক্লিনিক্যাল কার্ড'
              : 'খসড়া / ডেমো পর্যালোচনা কার্ড'}
          </span>
          <span aria-hidden="true">·</span>
          <span>তারিখ: {contentPack.contentDate}</span>
        </div>
      </div>

      {/* Main Action Card */}
      <article className="rounded-3xl border border-red-200 bg-white p-5 sm:p-8 shadow-sm space-y-6">
        <header className="space-y-2 border-b border-slate-200 pb-4">
          <p className="text-xs font-semibold text-red-800">
            কোনো অনুমতি ছাড়াই তাৎক্ষণিক নির্দেশনা
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {contentPack.actionCardTitleBn}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {contentPack.provenanceNoteBn}
          </p>
        </header>

        {/* Approved Audio Playback (when provided) */}
        {contentPack.audioUrl && (
          <section
            aria-label="অনুমোদিত অডিও নির্দেশনা"
            className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2.5"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Volume2 className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />
              <span>অডিও নির্দেশনা শুনুন</span>
            </div>
            <p className="text-xs text-slate-600">{contentPack.audioLabelBn}</p>
            <audio
              controls
              preload="metadata"
              src={contentPack.audioUrl}
              className="w-full min-h-[44px]"
              aria-label="বাংলা করণীয় অডিও প্লেয়ার"
            >
              আপনার ব্রাউজারে অডিও প্লেয়ার সমর্থিত নয়।
            </audio>
          </section>
        )}

        {/* Step-by-step Approved Bangla Instructions */}
        <section aria-label="তাৎক্ষণিক করণীয় ধাপসমূহ" className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            এখনই যে ৩টি ধাপ অনুসরণ করবেন
          </h2>
          <ol className="space-y-3">
            {contentPack.actionSteps.map((step) => (
              <li
                key={step.stepNumber}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex items-start gap-3.5"
              >
                <span
                  aria-hidden="true"
                  className="w-8 h-8 rounded-full bg-teal-700 text-white font-bold text-sm flex items-center justify-center shrink-0 tabular-nums"
                >
                  {step.stepNumber}
                </span>
                <div className="space-y-1 min-w-0">
                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    {step.titleBn}
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {step.detailBn}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* What NOT to do */}
        <section
          aria-label="যা করবেন না"
          className="rounded-2xl border border-red-200 bg-red-50/40 p-4 sm:p-5 space-y-2.5"
        >
          <div className="flex items-center gap-2 text-red-900 font-bold text-base">
            <Ban className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>যা একদমই করবেন না</span>
          </div>
          <ul className="space-y-2 text-sm text-slate-800">
            {contentPack.doNotDoBn.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2 leading-relaxed">
                <span className="text-red-700 font-bold shrink-0" aria-hidden="true">
                  ×
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Uncertain input / scratch vs bite note + non-diagnostic guardrail */}
        <section
          aria-label="অনিশ্চিত সংস্পর্শ ও সীমাবদ্ধতা"
          className="rounded-2xl border border-amber-300 bg-amber-50/70 p-4 space-y-2"
        >
          <div className="flex items-center gap-2 text-amber-950 font-bold text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>নিশ্চিত না হলে বা শুধু আঁচড় লাগলেও অবহেলা করবেন না</span>
          </div>
          <p className="text-sm text-amber-950 leading-relaxed">
            {contentPack.uncertainExposureNoteBn}
          </p>
          <p className="text-xs text-slate-700 leading-relaxed pt-2 border-t border-amber-200 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{contentPack.nonDiagnosticNoticeBn}</span>
          </p>
        </section>

        {/* Primary Action from Card: Open Care Finder + Print/Share */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={onOpenCareFinder}
            data-testid="action-to-care-finder"
            className="flex-1 min-h-[48px] px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-base flex items-center justify-center gap-2 transition-colors"
          >
            <MapPin className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>কাছের চিকিৎসাকেন্দ্র খুঁজুন</span>
          </button>

          <button
            type="button"
            onClick={onOpenPrintView}
            className="min-h-[48px] px-5 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>প্রিন্ট / শেয়ার ভিউ</span>
          </button>
        </div>
      </article>

      {/* Distinct Health Advice & Emergency Contacts */}
      <ContactsSection contacts={snapshot.approvedContactInfo} />
    </div>
  );
};
