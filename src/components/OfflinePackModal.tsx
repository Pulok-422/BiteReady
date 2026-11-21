import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import {
  applyPackRefreshResult,
  formatSnapshotAgeBn,
  OFFLINE_AUDIO_CACHE_NAME,
} from '../domain/offlinePack';
import type { OfflinePackPayload, OfflinePackStatus } from '../domain/types';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface OfflinePackModalProps {
  status: OfflinePackStatus;
  onUpdateStatus: (next: OfflinePackStatus) => void;
  onClose: () => void;
}

export const OfflinePackModal: React.FC<OfflinePackModalProps> = ({
  status,
  onUpdateStatus,
  onClose,
}) => {
  const [busy, setBusy] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const handleDownloadPack = async (simulateFailure = false) => {
    setBusy(true);
    try {
      if (simulateFailure) {
        // Test hook to verify previous active pack stays intact on failed refresh
        const nextStatus = applyPackRefreshResult(status, {
          ok: false,
          errorBn:
            'নতুন প্যাক ডাউনলোড বা যাচাই ব্যর্থ হয়েছে (নেটওয়ার্ক/ক্ষতিগ্রস্ত প্যাক পরীক্ষা)। আপনার আগের সম্পূর্ণ অফলাইন প্যাকটি সুরক্ষিত আছে।',
        });
        onUpdateStatus(nextStatus);
        return;
      }

      const res = await fetch('/snapshot/demo-dhaka-v1.json', {
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const candidate = (await res.json()) as OfflinePackPayload;

      // Verify and cache audio file into Cache Storage (never API responses!)
      let audioVerified = false;
      if (candidate.audioUrl) {
        const audioRes = await fetch(candidate.audioUrl, { cache: 'no-store' });
        if (audioRes.ok) {
          if ('caches' in window) {
            const cache = await caches.open(OFFLINE_AUDIO_CACHE_NAME);
            await cache.put(candidate.audioUrl, audioRes.clone());
          }
          audioVerified = true;
        }
      } else {
        audioVerified = true;
      }

      const verifiedCandidate: OfflinePackPayload = {
        ...candidate,
        audioVerified,
      };

      const nextStatus = applyPackRefreshResult(status, {
        ok: true,
        payload: verifiedCandidate,
        savedAtIso: new Date().toISOString(),
      });
      onUpdateStatus(nextStatus);
    } catch {
      const nextStatus = applyPackRefreshResult(status, {
        ok: false,
        errorBn:
          'অফলাইন প্যাক ডাউনলোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন; আগের সম্পূর্ণ প্যাকটি অপরিবর্তিত আছে।',
      });
      onUpdateStatus(nextStatus);
    } finally {
      setBusy(false);
    }
  };

  const handleClearPack = async () => {
    setBusy(true);
    try {
      if ('caches' in window) {
        await caches.delete(OFFLINE_AUDIO_CACHE_NAME);
      }
      onUpdateStatus({
        hasActivePack: false,
        activePack: null,
        savedAtIso: null,
        lastErrorBn: null,
        lastSuccessBn: 'সংরক্ষিত অফলাইন প্যাক ও অডিও ক্যাশ মুছে ফেলা হয়েছে।',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="offline-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xl max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="offline-modal-title"
              className="text-lg sm:text-xl font-extrabold text-slate-900"
            >
              অফলাইন প্যাক ও অ্যাপ ইনস্টল
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              ইন্টারনেট ছাড়াই করণীয় কার্ড, বাংলা অডিও ও ঢাকা ডিরেক্টরি স্ন্যাপশট ব্যবহার করুন। API ও ভয়েস ডেটা কখনোই অফলাইনে সংরক্ষণ করা হয় না।
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="অফলাইন প্যাক উইন্ডো বন্ধ করুন"
            className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Active Pack Status */}
        <div
          data-testid="offline-pack-status-box"
          className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-900">
              বর্তমান অফলাইন প্যাক অবস্থা:
            </span>
            <span
              className={`font-bold ${
                status.hasActivePack ? 'text-teal-800' : 'text-slate-600'
              }`}
            >
              {status.hasActivePack ? 'সক্রিয় ও যাচাইকৃত' : 'সংরক্ষিত নেই'}
            </span>
          </div>

          {status.hasActivePack && status.activePack && (
            <div className="text-xs text-slate-700 space-y-1 tabular-nums">
              <p>প্যাক সংস্করণ: {status.activePack.version}</p>
              <p>
                কেন্দ্র সংখ্যা:{' '}
                {status.activePack.snapshot.facilities.length}টি · অডিও:{' '}
                {status.activePack.audioVerified ? 'যাচাইকৃত' : 'নেই'}
              </p>
              <p>
                স্ন্যাপশটের বয়স:{' '}
                {status.savedAtIso
                  ? formatSnapshotAgeBn(status.savedAtIso)
                  : status.activePack.generatedDate}
              </p>
            </div>
          )}
        </div>

        {status.lastSuccessBn && (
          <div
            role="status"
            aria-live="polite"
            data-testid="offline-success-msg"
            className="rounded-xl border border-teal-300 bg-teal-50 p-3 text-xs sm:text-sm text-teal-950 flex items-start gap-2"
          >
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{status.lastSuccessBn}</span>
          </div>
        )}

        {status.lastErrorBn && (
          <div
            role="alert"
            data-testid="offline-error-msg"
            className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs sm:text-sm text-amber-950 flex items-start gap-2"
          >
            <AlertTriangle className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{status.lastErrorBn}</span>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => handleDownloadPack(false)}
            disabled={busy}
            data-testid="download-offline-pack-btn"
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {status.hasActivePack
                ? 'অফলাইন প্যাক হালনাগাদ ও যাচাই করুন'
                : 'অফলাইন প্যাক ডাউনলোড ও সংরক্ষণ করুন'}
            </span>
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleDownloadPack(true)}
              disabled={busy}
              data-testid="simulate-failed-refresh-btn"
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span>ব্যর্থ হালনাগাদ পরীক্ষা (রোলব্যাক)</span>
            </button>

            <button
              type="button"
              onClick={handleClearPack}
              disabled={busy || !status.hasActivePack}
              data-testid="clear-offline-pack-btn"
              className="min-h-[44px] px-3 py-2 rounded-xl border border-red-200 bg-red-50/60 hover:bg-red-100/70 disabled:opacity-40 text-red-900 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>সংরক্ষিত প্যাক মুছুন</span>
            </button>
          </div>
        </div>

        {/* PWA Install Prompt (when supported and not already standalone) */}
        {!isInstalled && (isInstallable || isIOS) && (
          <div className="pt-3 border-t border-slate-200 space-y-2">
            {isInstallable ? (
              <button
                type="button"
                onClick={install}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-900 bg-slate-900 text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>হোম স্ক্রিনে অ্যাপ ইনস্টল করুন</span>
              </button>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowIOSGuide((v) => !v)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-slate-800 text-xs font-semibold"
                >
                  iPhone / Safari-তে ইনস্টল নির্দেশিকা দেখুন
                </button>
                {showIOSGuide && (
                  <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    ১. Safari-র নিচের Share আইকনে ট্যাপ করুন। ২. “Add to Home Screen” বেছে নিন।
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
