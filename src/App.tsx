import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Download,
  Home,
  MapPin,
  Mic,
  WifiOff,
} from 'lucide-react';
import { ActionCardView } from './components/ActionCardView';
import { CareFinderView } from './components/CareFinderView';
import { DirectoryAdminView } from './components/DirectoryAdminView';
import { HomeView } from './components/HomeView';
import { OfflinePackModal } from './components/OfflinePackModal';
import { PracticeView } from './components/PracticeView';
import { PrintShareView } from './components/PrintShareView';
import { VoiceModal } from './components/VoiceModal';
import {
  createDemoSnapshot,
  DEMO_REVIEWED_CONTENT,
} from './domain/demoData';
import {
  OFFLINE_PACK_STORAGE_KEY,
  validateOfflinePackCandidate,
} from './domain/offlinePack';
import type {
  DirectorySnapshot,
  OfflinePackStatus,
  VoiceIntent,
} from './domain/types';
import { useOnlineStatus } from './hooks/useOnlineStatus';

type ActiveScreen =
  | 'home'
  | 'action'
  | 'care'
  | 'practice'
  | 'print'
  | 'admin';

function loadInitialOfflineStatus(): OfflinePackStatus {
  try {
    const raw = window.localStorage.getItem(OFFLINE_PACK_STORAGE_KEY);
    if (!raw) {
      return {
        hasActivePack: false,
        activePack: null,
        savedAtIso: null,
        lastErrorBn: null,
        lastSuccessBn: null,
      };
    }
    const parsed = JSON.parse(raw) as {
      activePack: OfflinePackStatus['activePack'];
      savedAtIso: string | null;
    };
    const check = validateOfflinePackCandidate(parsed.activePack);
    if (!check.valid || !parsed.activePack) {
      return {
        hasActivePack: false,
        activePack: null,
        savedAtIso: null,
        lastErrorBn: null,
        lastSuccessBn: null,
      };
    }
    return {
      hasActivePack: true,
      activePack: parsed.activePack,
      savedAtIso: parsed.savedAtIso,
      lastErrorBn: null,
      lastSuccessBn: null,
    };
  } catch {
    return {
      hasActivePack: false,
      activePack: null,
      savedAtIso: null,
      lastErrorBn: null,
      lastSuccessBn: null,
    };
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('home');
  const [returnScreen, setReturnScreen] = useState<ActiveScreen>('home');
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showOfflineModal, setShowOfflineModal] = useState(false);
  const [srAnnouncement, setSrAnnouncement] = useState('');

  const [offlineStatus, setOfflineStatus] = useState<OfflinePackStatus>(() =>
    loadInitialOfflineStatus(),
  );

  const [customSnapshot, setCustomSnapshot] =
    useState<DirectorySnapshot | null>(null);

  const activeSnapshot =
    customSnapshot ??
    offlineStatus.activePack?.snapshot ??
    createDemoSnapshot();

  const activeContentPack =
    offlineStatus.activePack?.reviewedContent ?? DEMO_REVIEWED_CONTENT;

  useEffect(() => {
    try {
      if (offlineStatus.hasActivePack && offlineStatus.activePack) {
        window.localStorage.setItem(
          OFFLINE_PACK_STORAGE_KEY,
          JSON.stringify({
            activePack: offlineStatus.activePack,
            savedAtIso: offlineStatus.savedAtIso,
          }),
        );
      } else {
        window.localStorage.removeItem(OFFLINE_PACK_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [offlineStatus]);

  const navigateTo = (screen: ActiveScreen, labelBn: string) => {
    if (screen === 'print') {
      setReturnScreen(activeScreen === 'print' ? 'home' : activeScreen);
    }
    setActiveScreen(screen);
    setSrAnnouncement(`${labelBn} স্ক্রিন খোলা হয়েছে`);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleVoiceConfirm = (intent: Exclude<VoiceIntent, 'UNKNOWN'>) => {
    setShowVoiceModal(false);
    if (intent === 'OPEN_BITE_CARD') {
      navigateTo('action', 'তাৎক্ষণিক করণীয় কার্ড');
    } else if (intent === 'FIND_CARE') {
      navigateTo('care', 'চিকিৎসাকেন্দ্র তালিকা');
    } else if (intent === 'OPEN_PRACTICE') {
      navigateTo('practice', 'প্রতিরোধ ও অনুশীলন');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Screen-reader live announcements */}
      <div className="sr-only" aria-live="polite" role="status">
        {srAnnouncement}
      </div>

      {/* Top Bar Contract: 3 clean zones (wordmark, single-line nav links, 1 primary action). Static on mobile to keep fixed chrome <= 15%. */}
      <header className="no-print md:sticky md:top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-5xl mx-auto h-full px-4 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => navigateTo('home', 'হোম')}
            className="text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 min-h-[44px] flex items-center"
          >
            BiteReady
          </button>

          <nav
            aria-label="প্রধান নেভিগেশন"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700"
          >
            <button
              type="button"
              onClick={() => navigateTo('home', 'হোম')}
              className={`min-h-[44px] whitespace-nowrap shrink-0 hover:text-slate-950 transition-colors ${
                activeScreen === 'home' ? 'text-teal-800 font-bold' : ''
              }`}
            >
              হোম
            </button>
            <button
              type="button"
              onClick={() => navigateTo('care', 'চিকিৎসাকেন্দ্র')}
              className={`min-h-[44px] whitespace-nowrap shrink-0 hover:text-slate-950 transition-colors ${
                activeScreen === 'care' ? 'text-teal-800 font-bold' : ''
              }`}
            >
              চিকিৎসাকেন্দ্র
            </button>
            <button
              type="button"
              onClick={() => navigateTo('practice', 'অনুশীলন')}
              className={`min-h-[44px] whitespace-nowrap shrink-0 hover:text-slate-950 transition-colors ${
                activeScreen === 'practice' ? 'text-teal-800 font-bold' : ''
              }`}
            >
              অনুশীলন
            </button>
            <button
              type="button"
              onClick={() => setShowOfflineModal(true)}
              className="min-h-[44px] whitespace-nowrap shrink-0 hover:text-slate-950 transition-colors"
            >
              অফলাইন প্যাক
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('action', 'তাৎক্ষণিক করণীয় কার্ড')}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              জরুরি কার্ড
            </button>
          </div>
        </div>
      </header>

      {/* Offline Connectivity Banner */}
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          data-testid="offline-banner"
          className="no-print bg-amber-100 border-b border-amber-300 text-amber-950 px-4 py-2 text-xs sm:text-sm"
        >
          <div className="max-w-5xl mx-auto flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              অফলাইন মোড সক্রিয় — সংরক্ষিত করণীয় কার্ড ও স্ন্যাপশট থেকে তথ্য দেখানো হচ্ছে।
            </span>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 pt-5 pb-24 md:pb-10">
        {activeScreen === 'home' && (
          <HomeView
            snapshot={activeSnapshot}
            contentPack={activeContentPack}
            offlineStatus={offlineStatus}
            onOpenActionCard={() =>
              navigateTo('action', 'তাৎক্ষণিক করণীয় কার্ড')
            }
            onOpenCareFinder={() => navigateTo('care', 'চিকিৎসাকেন্দ্র')}
            onOpenPractice={() => navigateTo('practice', 'অনুশীলন')}
            onOpenVoice={() => setShowVoiceModal(true)}
            onOpenOfflineModal={() => setShowOfflineModal(true)}
            onOpenPrintView={() => navigateTo('print', 'প্রিন্ট ও শেয়ার')}
            onOpenDirectoryAdmin={() =>
              navigateTo('admin', 'CSV আমদানি ও প্রকাশ যাচাই')
            }
          />
        )}

        {activeScreen === 'action' && (
          <ActionCardView
            contentPack={activeContentPack}
            snapshot={activeSnapshot}
            onBackHome={() => navigateTo('home', 'হোম')}
            onOpenCareFinder={() => navigateTo('care', 'চিকিৎসাকেন্দ্র')}
            onOpenPrintView={() => navigateTo('print', 'প্রিন্ট ও শেয়ার')}
          />
        )}

        {activeScreen === 'care' && (
          <CareFinderView
            snapshot={activeSnapshot}
            onOpenActionCard={() =>
              navigateTo('action', 'তাৎক্ষণিক করণীয় কার্ড')
            }
          />
        )}

        {activeScreen === 'practice' && (
          <PracticeView
            contentPack={activeContentPack}
            onBackHome={() => navigateTo('home', 'হোম')}
            onOpenActionCard={() =>
              navigateTo('action', 'তাৎক্ষণিক করণীয় কার্ড')
            }
            onOpenCareFinder={() => navigateTo('care', 'চিকিৎসাকেন্দ্র')}
          />
        )}

        {activeScreen === 'print' && (
          <PrintShareView
            contentPack={activeContentPack}
            snapshot={activeSnapshot}
            onBack={() => navigateTo(returnScreen, 'আগের স্ক্রিন')}
          />
        )}

        {activeScreen === 'admin' && (
          <DirectoryAdminView
            activeSnapshot={activeSnapshot}
            contentPack={activeContentPack}
            onPublishPrivateSnapshot={(snap) => {
              setCustomSnapshot(snap);
              setSrAnnouncement('নতুন পাবলিক স্ন্যাপশট তৈরি হয়েছে');
            }}
            onResetToDemo={() => {
              setCustomSnapshot(null);
              setSrAnnouncement('ডেমো ডিরেক্টরি পুনরায় চালু হয়েছে');
            }}
            onBackHome={() => navigateTo('home', 'হোম')}
          />
        )}
      </main>

      {/* Mobile Bottom Thumb-Zone Navigation (Height 56px <= 15% cap, >= 44px hit targets) */}
      <nav
        aria-label="মোবাইল নিচের নেভিগেশন"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center"
      >
        <button
          type="button"
          onClick={() => navigateTo('home', 'হোম')}
          aria-current={activeScreen === 'home' ? 'page' : undefined}
          className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeScreen === 'home' ? 'text-teal-800' : 'text-slate-600'
          }`}
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span>হোম</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('action', 'করণীয় কার্ড')}
          aria-current={activeScreen === 'action' ? 'page' : undefined}
          className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeScreen === 'action' ? 'text-red-700' : 'text-slate-600'
          }`}
        >
          <AlertCircle className="w-5 h-5" aria-hidden="true" />
          <span>করণীয়</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('care', 'চিকিৎসাকেন্দ্র')}
          aria-current={activeScreen === 'care' ? 'page' : undefined}
          className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeScreen === 'care' ? 'text-teal-800' : 'text-slate-600'
          }`}
        >
          <MapPin className="w-5 h-5" aria-hidden="true" />
          <span>কেন্দ্র</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('practice', 'অনুশীলন')}
          aria-current={activeScreen === 'practice' ? 'page' : undefined}
          className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
            activeScreen === 'practice' ? 'text-teal-800' : 'text-slate-600'
          }`}
        >
          <BookOpenCheck className="w-5 h-5" aria-hidden="true" />
          <span>অনুশীলন</span>
        </button>

        <button
          type="button"
          onClick={() => setShowVoiceModal(true)}
          className="h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-slate-600"
        >
          <Mic className="w-5 h-5" aria-hidden="true" />
          <span>ভয়েস</span>
        </button>
      </nav>

      {/* Modals */}
      {showVoiceModal && (
        <VoiceModal
          onConfirmScreen={handleVoiceConfirm}
          onClose={() => setShowVoiceModal(false)}
        />
      )}

      {showOfflineModal && (
        <OfflinePackModal
          status={offlineStatus}
          onUpdateStatus={setOfflineStatus}
          onClose={() => setShowOfflineModal(false)}
        />
      )}

      {/* Subtle Desktop Footer */}
      <footer className="no-print hidden md:block border-t border-slate-200 bg-white py-4 px-6 text-xs text-slate-600">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>
            BiteReady · Theme 016 Promotion · তথ্যের তারিখ: {activeContentPack.contentDate}
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setShowOfflineModal(true)}
              className="hover:text-slate-900 inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>অফলাইন প্যাক</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('print', 'প্রিন্ট ও শেয়ার')}
              className="hover:text-slate-900"
            >
              প্রিন্ট / শেয়ার
            </button>
            <button
              type="button"
              onClick={() => navigateTo('admin', 'CSV ও প্রকাশ যাচাই')}
              className="hover:text-slate-900"
            >
              CSV ও প্রকাশ যাচাই
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
