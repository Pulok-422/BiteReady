import React from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Download,
  FileSpreadsheet,
  MapPin,
  Mic,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import type {
  DirectorySnapshot,
  OfflinePackStatus,
  ReviewedContentPack,
} from '../domain/types';
import { formatSnapshotAgeBn } from '../domain/offlinePack';

interface HomeViewProps {
  snapshot: DirectorySnapshot;
  contentPack: ReviewedContentPack;
  offlineStatus: OfflinePackStatus;
  onOpenActionCard: () => void;
  onOpenCareFinder: () => void;
  onOpenPractice: () => void;
  onOpenVoice: () => void;
  onOpenOfflineModal: () => void;
  onOpenPrintView: () => void;
  onOpenDirectoryAdmin: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  snapshot,
  contentPack,
  offlineStatus,
  onOpenActionCard,
  onOpenCareFinder,
  onOpenPractice,
  onOpenVoice,
  onOpenOfflineModal,
  onOpenPrintView,
  onOpenDirectoryAdmin,
}) => {
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Demo & Scope Notice (clean hairline bar, no pill clutter) */}
      <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs sm:text-sm text-amber-950 flex flex-wrap items-center justify-between gap-1.5">
        <p className="font-medium leading-snug">
          {snapshot.isDemoSnapshot
            ? 'নমুনা ডেমো ডিরেক্টরি (ঢাকা): কাল্পনিক কেন্দ্র ও প্লেসহোল্ডার অডিও।'
            : `প্রকাশিত ঢাকা ডিরেক্টরি · সংস্করণ ${snapshot.version}`}
        </p>
        <span className="text-xs text-amber-900 tabular-nums">
          তথ্যের তারিখ: {contentPack.contentDate}
        </span>
      </div>

      {/* Primary Hero Card: Single Dominant Focal Anchor */}
      <section className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-8 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between space-y-4 sm:space-y-6">
            <div className="space-y-2 sm:space-y-3">
              <p className="text-xs sm:text-sm font-semibold text-teal-800">
                ঢাকা শহর প্রস্তুতি ও চিকিৎসাকেন্দ্র নির্দেশিকা · থিম ০১৬ প্রোমোশন
              </p>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                BiteReady
              </h1>
              <p className="text-base sm:text-xl font-semibold text-slate-800 leading-snug">
                কুকুর কামড়ালে বা আঁচড় দিলে কী করবেন, কোথায় যাবেন
              </p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-prose">
                লগইন ছাড়াই এক ট্যাপে তাৎক্ষণিক ধাপ, বাংলা অডিও নির্দেশনা, এবং কাছের চিকিৎসাকেন্দ্র খুঁজুন। কোনো অনুমতি চাওয়ার আগেই করণীয় কার্ড খুলবে।
              </p>
            </div>

            <div className="space-y-3">
              {/* Primary Action CTA — 1 tap opens Action Card immediately */}
              <button
                type="button"
                onClick={onOpenActionCard}
                data-testid="primary-bite-cta"
                className="w-full min-h-[56px] px-5 py-4 rounded-2xl bg-red-700 hover:bg-red-800 active:scale-[0.99] text-white font-bold text-base sm:text-lg shadow-sm transition-all flex items-center justify-center gap-3 text-center"
              >
                <AlertCircle className="w-6 h-6 shrink-0" aria-hidden="true" />
                <span>কুকুর কামড়েছে বা আঁচড় দিয়েছে</span>
              </button>

              {/* Secondary Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onOpenCareFinder}
                  data-testid="secondary-care-cta"
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-teal-700 bg-teal-50/70 hover:bg-teal-100/70 text-teal-900 font-semibold text-sm sm:text-base transition-colors flex items-center justify-center gap-2"
                >
                  <MapPin className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>কাছের চিকিৎসাকেন্দ্র দেখুন</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenPractice}
                  data-testid="secondary-practice-cta"
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 font-semibold text-sm sm:text-base transition-colors flex items-center justify-center gap-2"
                >
                  <BookOpenCheck className="w-5 h-5 shrink-0 text-teal-700" aria-hidden="true" />
                  <span>আগে থেকে অনুশীলন করুন</span>
                </button>
              </div>

              {/* Optional Voice Navigation */}
              <button
                type="button"
                onClick={onOpenVoice}
                data-testid="optional-voice-cta"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-medium text-sm transition-colors flex items-center justify-center gap-2"
              >
                <Mic className="w-4 h-4 shrink-0 text-slate-700" aria-hidden="true" />
                <span>ভয়েস দিয়ে স্ক্রিন খুলুন (ঐচ্ছিক পুশ-টু-টক)</span>
              </button>
            </div>
          </div>

          {/* Right Column: Safety Guardrails & Quick Readiness Tools */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/80 p-5 space-y-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />
                <span>অ্যাপের সীমাবদ্ধতা ও নিরাপত্তা নীতি</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {contentPack.nonDiagnosticNoticeBn}
              </p>
              <div className="pt-2 border-t border-slate-200 text-xs text-slate-600 space-y-1">
                <p>
                  • অবস্থান বা ভয়েস তথ্য সার্ভারে সংরক্ষণ বা লগ করা হয় না।
                </p>
                <p>
                  • ইন্টারনেট বা API কী ছাড়াই মূল কার্ড, অনুশীলন ও সংরক্ষিত ডিরেক্টরি চলে।
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={onOpenOfflineModal}
                data-testid="home-offline-btn"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-900 text-sm font-semibold flex items-center justify-between gap-2 transition-colors"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Download className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
                  <span className="truncate">অফলাইন প্যাক সংরক্ষণ ও যাচাই</span>
                </span>
                <span className="text-xs font-normal text-slate-600 shrink-0">
                  {offlineStatus.hasActivePack && offlineStatus.savedAtIso
                    ? formatSnapshotAgeBn(offlineStatus.savedAtIso)
                    : 'সংরক্ষিত নয়'}
                </span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onOpenPrintView}
                  data-testid="home-print-btn"
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Printer className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
                  <span>প্রিন্ট / শেয়ার</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenDirectoryAdmin}
                  data-testid="home-admin-btn"
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
                  <span>CSV ও যাচাই</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
