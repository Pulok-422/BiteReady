import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  SEARCH_AREA_OPTIONS,
  searchPublishedCare,
  type OriginMode,
  type RoadMetric,
} from './domain/careSearch';
import {
  buildOfficialFacilityDirectionsUrl,
  buildPrivateFacilityShareText,
  buildPrivateFacilityShareUrl,
  MODERATION_REASONS,
  validatePublicModerationPayload,
  type ModerationReason,
} from './domain/navigationUtils';
import {
  evaluateAvailabilityStatus,
  type DirectoryFacilityRecord,
} from './domain/verifiedDirectory';
import {
  loadInitialPublishedState,
  submitModerationReportToFirestore,
  subscribePublishedFacilities,
  subscribeShortageQueue,
  type PublishedDirectoryState,
  type ShortageQueueItem,
} from './services/directoryStore';
import { VoiceNavigation } from './VoiceNavigation';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { AITriage } from './components/AITriage';
import { SymptomChecker } from './components/SymptomChecker';
import {
  CLINICAL_GUIDANCE_META,
  UI_COPY,
  type Language,
  type Screen,
} from './i18n/translations';
import {
  AlertIcon,
  CalendarIcon,
  CrosshairIcon,
  DirectionsIcon,
  FlagIcon,
  ListIcon,
  LockIcon,
  MapIcon,
  MapPinIcon,
  PhoneIcon,
  PrinterIcon,
  ShareIcon,
} from './components/Icons';
import { FacilityStreetMap } from './components/FacilityStreetMap';
import { StaffPortal } from './components/StaffPortal';
import { WashIllustration } from './components/WashIllustration';
import { WashTimer } from './components/WashTimer';
import { AnimalTriage } from './components/AnimalTriage';
import { PEPCalculator } from './components/PEPCalculator';
const InsightsCharts = lazy(() =>
  import('./components/InsightsCharts').then(m => ({ default: m.InsightsCharts }))
);
import { AdminDashboard } from './components/AdminDashboard';
import { VoiceGuide } from './components/VoiceGuide';

interface FollowUpDraft {
  facilityName: string;
  visitDate: string;
  note: string;
}

type DistrictFilter = 'all' | 'dhaka' | 'chattogram' | 'mymensingh' | 'rajshahi' | 'rangpur' | 'khulna' | 'barishal' | 'sylhet' | 'gaibandha';


const FOLLOWUP_STORAGE_KEY = 'biteready-followup-v1';
const VALID_SCREENS: readonly Screen[] = [
  'action',
  'care',
  'followup',
  'insights',
  'staff',
  'admin',
];
const VALID_DISTRICTS: readonly DistrictFilter[] = [
  'all', 'dhaka', 'chattogram', 'mymensingh', 'rajshahi', 'rangpur', 'khulna', 'barishal', 'sylhet', 'gaibandha',
];

function readRouteFromUrl(): {
  screen: Screen;
  district: DistrictFilter;
  facilityId: string | null;
} {
  try {
    const params = new URLSearchParams(window.location.search);
    const rawTab = params.get('tab') as Screen | null;
    const rawDistrict = params.get('district') as DistrictFilter | null;
    const rawFacility = params.get('facility');

    const screen: Screen =
      rawTab && VALID_SCREENS.includes(rawTab) ? rawTab : 'action';
    const district: DistrictFilter =
      rawDistrict && VALID_DISTRICTS.includes(rawDistrict)
        ? rawDistrict
        : 'all';

    return { screen, district, facilityId: rawFacility || null };
  } catch {
    return {
      screen: 'action',
      district: 'all',
      facilityId: null,
    };
  }
}

function writeRouteToUrl(
  next: { screen: Screen; district: DistrictFilter; facilityId: string | null },
  mode: 'push' | 'replace',
) {
  try {
    const params = new URLSearchParams();
    if (next.screen !== 'action') params.set('tab', next.screen);
    if (next.screen === 'care') {
      if (next.district !== 'all') params.set('district', next.district);
      if (next.facilityId) params.set('facility', next.facilityId);
    }
    const qs = params.toString();
    const targetUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    if (mode === 'push') {
      window.history.pushState(next, '', targetUrl);
    } else {
      window.history.replaceState(next, '', targetUrl);
    }
  } catch {
    /* history optional */
  }
}

function getBuildTimeMapsKey(): string {
  const fromVite = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ?? '';
  const fromDefine =
    typeof __BITEREADY_RUNTIME_MAPS_KEY__ === 'string'
      ? __BITEREADY_RUNTIME_MAPS_KEY__.trim()
      : '';
  const raw = fromVite || fromDefine;
  return raw && raw !== 'MY_GOOGLE_MAPS_API_KEY' ? raw : '';
}

export default function App() {
  const initialRoute = readRouteFromUrl();
  const [language, setLanguage] = useState<Language>(() => {
    try {
      return localStorage.getItem('biteready-language') === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });
  const [screen, setScreen] = useState<Screen>(initialRoute.screen);
  const [aiTriageCategory, setAiTriageCategory] = useState<'I' | 'II' | 'III' | 'UNKNOWN' | null>(null);
  const [manualTriageCategory, setManualTriageCategory] = useState<'I' | 'II' | 'III' | null>(null);
  const [adminTapCount, setAdminTapCount] = useState(0);
  const [showAdminLinks, setShowAdminLinks] = useState(false);
  const [shortageItems, setShortageItems] = useState<ShortageQueueItem[]>([]);
  const [originMode, setOriginMode] = useState<OriginMode>('none');
  const [selectedAreaId, setSelectedAreaId] = useState<string>('');
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [radiusKm, setRadiusKm] = useState<15 | 25 | 50>(25);
  const [district, setDistrict] = useState<DistrictFilter>(
    initialRoute.district,
  );
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(
    initialRoute.facilityId,
  );
  const [careViewMode, setCareViewMode] = useState<'list' | 'map'>('list');
  // insightsMode and quizAnswer removed — Insights now uses InsightsCharts component
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(false);

  const [savedFollowUp, setSavedFollowUp] = useState<FollowUpDraft | null>(
    () => {
      try {
        const raw = localStorage.getItem(FOLLOWUP_STORAGE_KEY);
        return raw ? (JSON.parse(raw) as FollowUpDraft) : null;
      } catch {
        return null;
      }
    },
  );
  const [showFollowUpForm, setShowFollowUpForm] = useState(false);
  const [followUpFacility, setFollowUpFacility] = useState(
    savedFollowUp?.facilityName ?? '',
  );
  const [followUpDate, setFollowUpDate] = useState(
    savedFollowUp?.visitDate ?? '',
  );
  const [followUpNote, setFollowUpNote] = useState(savedFollowUp?.note ?? '');
  const [followUpStorageError, setFollowUpStorageError] = useState(false);

  const [mapsApiKey, setMapsApiKey] = useState<string>(() =>
    getBuildTimeMapsKey(),
  );
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [roadMetricsByFacilityId, setRoadMetricsByFacilityId] = useState<
    Record<string, RoadMetric>
  >({});
  const [sharedFacilityId, setSharedFacilityId] = useState<string | null>(null);

  const [reportFacilityId, setReportFacilityId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<ModerationReason>('CLOSED');
  const [reportNote, setReportNote] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportOutcome, setReportOutcome] = useState<{
    facilityId: string;
    ok: boolean;
    text: string;
  } | null>(null);

  const heading = useRef<HTMLHeadingElement>(null);
  const online = useOnlineStatus();
  const t = UI_COPY[language];
  const [directoryState, setDirectoryState] = useState<PublishedDirectoryState>(
    () => loadInitialPublishedState(),
  );

  useEffect(() => {
    const unsub = subscribePublishedFacilities(setDirectoryState);
    return () => unsub();
  }, []);

  useEffect(() => {
    // Subscribe to shortage queue — only confirmed shortages matter for the badge
    const unsub = subscribeShortageQueue((items) => {
      setShortageItems(items.filter(i => i.is_shortage === true));
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () =>
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    if (mapsApiKey) return;
    let active = true;
    fetch('/api/public-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { mapsApiKey?: string } | null) => {
        if (active && data?.mapsApiKey) {
          setMapsApiKey(data.mapsApiKey);
        }
      })
      .catch(() => {
        /* offline or static host without backend */
      });
    return () => {
      active = false;
    };
  }, [mapsApiKey]);

  useEffect(() => {
    document.documentElement.lang = language;
    const pageTitle =
      screen === 'action'
        ? t.actionHeading
        : screen === 'care'
          ? t.careHeading
          : screen === 'followup'
            ? t.followupHeading
            : screen === 'insights'
              ? t.insightsHeading
              : t.staffHeading;
    document.title = `BiteReady — ${pageTitle}`;
    try {
      localStorage.setItem('biteready-language', language);
    } catch {
      /* optional preference */
    }
  }, [language, screen, t]);

  useEffect(() => {
    const onPopState = () => {
      const next = readRouteFromUrl();
      setScreen(next.screen);
      setDistrict(next.district);
      setSelectedFacilityId(next.facilityId);
      requestAnimationFrame(() => heading.current?.focus());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function openScreen(nextScreen: Screen) {
    setScreen(nextScreen);
    setCareViewMode('list');
    writeRouteToUrl(
      { screen: nextScreen, district, facilityId: selectedFacilityId },
      'push',
    );
    requestAnimationFrame(() => heading.current?.focus());
  }

  function changeDistrict(nextDistrict: DistrictFilter) {
    setDistrict(nextDistrict);
    writeRouteToUrl(
      { screen, district: nextDistrict, facilityId: selectedFacilityId },
      'replace',
    );
  }

  function selectFacility(id: string) {
    setSelectedFacilityId(id);
    writeRouteToUrl({ screen, district, facilityId: id }, 'replace');
  }

  function locate() {
    setLocationError(false);
    if (!navigator.geolocation) {
      setLocationError(true);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setOriginMode('gps');
        setSelectedAreaId('');
        setPosition({ lat: coords.latitude, lng: coords.longitude });
        setLocating(false);
      },
      () => {
        setLocationError(true);
        setLocating(false);
      },
      { timeout: 8000, maximumAge: 60000 },
    );
  }

  function chooseAreaOrigin(areaId: string) {
    setLocationError(false);
    setSelectedAreaId(areaId);
    if (!areaId) {
      setOriginMode('none');
      setPosition(null);
      return;
    }
    const found = SEARCH_AREA_OPTIONS.find((item) => item.id === areaId);
    setOriginMode('area');
    if (found && district !== 'all' && district !== found.district) {
      changeDistrict('all');
    }
  }

  function clearOriginSelection() {
    setOriginMode('none');
    setSelectedAreaId('');
    setPosition(null);
    setLocationError(false);
    setRoadMetricsByFacilityId({});
  }

  async function handleShareFacility(facility: DirectoryFacilityRecord) {
    const base = `${window.location.origin}${window.location.pathname}`;
    const shareUrl = buildPrivateFacilityShareUrl(base, facility);
    const payload = buildPrivateFacilityShareText(facility, language, shareUrl);

    try {
      if (typeof navigator.share === 'function') {
        await navigator.share(payload);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload.text);
      }
      setSharedFacilityId(facility.id);
      setTimeout(() => {
        setSharedFacilityId((curr) => (curr === facility.id ? null : curr));
      }, 3000);
    } catch {
      /* user dismissed share dialog */
    }
  }

  async function handleSubmitModerationReport(
    event: React.FormEvent,
    facilityId: string,
  ) {
    event.preventDefault();
    const check = validatePublicModerationPayload({
      facilityId,
      reason: reportReason,
      note: reportNote,
    });
    if (!check.ok) return;

    if (!online) {
      setReportOutcome({
        facilityId,
        ok: false,
        text: t.reportOfflineError,
      });
      return;
    }

    setReportSubmitting(true);
    setReportOutcome(null);
    try {
      await submitModerationReportToFirestore({
        facilityId: check.facilityId,
        reason: check.reason,
        note: check.note,
      });
      setReportOutcome({
        facilityId,
        ok: true,
        text: t.reportSuccess,
      });
      setReportNote('');
      setReportFacilityId(null);
    } catch {
      setReportOutcome({
        facilityId,
        ok: false,
        text: t.reportOfflineError,
      });
    } finally {
      setReportSubmitting(false);
    }
  }

  function saveFollowUp(event: React.FormEvent) {
    event.preventDefault();
    setFollowUpStorageError(false);
    if (!followUpFacility.trim() || !followUpDate) return;
    const next: FollowUpDraft = {
      facilityName: followUpFacility.trim(),
      visitDate: followUpDate,
      note: followUpNote.trim(),
    };
    try {
      localStorage.setItem(FOLLOWUP_STORAGE_KEY, JSON.stringify(next));
      const verified = localStorage.getItem(FOLLOWUP_STORAGE_KEY);
      if (!verified) {
        setFollowUpStorageError(true);
        return;
      }
      setSavedFollowUp(next);
      setShowFollowUpForm(false);
    } catch {
      setFollowUpStorageError(true);
    }
  }

  function startEditFollowUp() {
    setFollowUpStorageError(false);
    setFollowUpFacility(savedFollowUp?.facilityName ?? '');
    setFollowUpDate(savedFollowUp?.visitDate ?? '');
    setFollowUpNote(savedFollowUp?.note ?? '');
    setShowFollowUpForm(true);
  }

  function clearFollowUp() {
    setFollowUpStorageError(false);
    try {
      localStorage.removeItem(FOLLOWUP_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setSavedFollowUp(null);
    setFollowUpFacility('');
    setFollowUpDate('');
    setFollowUpNote('');
    setShowFollowUpForm(false);
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const publishedFacilities: DirectoryFacilityRecord[] = useMemo(
    () =>
      directoryState.records.filter(
        (facility) => facility.publicationState === 'PUBLISHED',
      ),
    [directoryState.records],
  );

  const searchOutput = useMemo(
    () =>
      searchPublishedCare({
        facilities: publishedFacilities,
        originMode,
        originCoords: position,
        areaId: selectedAreaId,
        districtFilter: district,
        radiusKm,
        roadMetricsByFacilityId,
      }),
    [
      publishedFacilities,
      originMode,
      position,
      selectedAreaId,
      district,
      radiusKm,
      roadMetricsByFacilityId,
    ],
  );

  const results = searchOutput.nearbyResults;

  const effectiveSelectedId = results.some(
    (r) => r.facility.id === selectedFacilityId,
  )
    ? selectedFacilityId
    : results[0]?.facility.id ?? null;

  const streetMapFacilities = useMemo(
    () =>
      results.map(({ facility }) => {
        const dirInfo = buildOfficialFacilityDirectionsUrl(facility);
        return {
          id: facility.id,
          name: facility.name,
          address: facility.address,
          district: facility.district,
          lat: dirInfo.destinationLat,
          lng: dirInfo.destinationLng,
          usedEntrancePin: dirInfo.usedEntrancePin,
          clinicCounterName: facility.arrivalDetails.clinicCounterName,
        };
      }),
    [results],
  );

  return (
    <div className="min-h-screen bg-[#F7F5EF] text-[#172724]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#145B52] focus:px-4 focus:py-2 focus:text-white"
      >
        {t.skipToMain}
      </a>

      {/* Compact BiteReady header + বাংলা / English switch + 4 main tabs */}
      <header className="no-print border-b border-[#172724]/12 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
          <button
            type="button"
            className="min-h-11 inline-flex items-center text-xl font-bold tracking-tight text-[#145B52]"
            onClick={() => {
              openScreen('action');
              // Secret: 5 rapid taps reveals admin links
              const next = adminTapCount + 1;
              setAdminTapCount(next);
              if (next >= 5) { setShowAdminLinks(true); setAdminTapCount(0); }
            }}
          >
            {t.brand}
          </button>

          {/* Single pill language toggle — shows the OTHER language */}
          <button
            type="button"
            lang={language === 'bn' ? 'en' : 'bn'}
            aria-label={language === 'bn' ? 'Switch to English' : 'বাংলায় দেখুন'}
            onClick={() => setLanguage(language === 'bn' ? 'en' : 'bn')}
            className="lg:order-last min-h-9 rounded-full border border-[#172724]/25 bg-white px-3.5 py-1.5 text-sm font-semibold text-[#145B52] hover:bg-[#145B52]/8 transition-colors whitespace-nowrap shadow-sm"
          >
            {language === 'bn' ? 'EN' : 'বাংলা'}
          </button>

          <nav
            aria-label={t.mainNavLabel}
            className="w-full lg:w-auto grid grid-cols-4 sm:flex sm:flex-wrap items-center gap-1 border-t border-[#172724]/10 pt-2 lg:border-t-0 lg:pt-0"
          >
            {(Object.keys(t.nav) as Array<keyof typeof t.nav>).map((key) => {
              const active = screen === key;
              const hasShortage = key === 'care' && shortageItems.length > 0;
              return (
                <button
                  key={key}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => openScreen(key)}
                  className={`relative min-h-11 rounded-lg px-1.5 sm:px-3 py-2 text-xs sm:text-sm font-semibold text-center transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#145B52] text-white'
                      : 'text-[#172724] hover:bg-[#172724]/8'
                  }`}
                >
                  {t.nav[key]}
                  {hasShortage && (
                    <span
                      aria-label={language === 'bn' ? 'ভ্যাকসিন ঘাটতি সতর্কতা' : 'Shortage alert'}
                      className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-red-500 border-2 border-white"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-6xl space-y-5 px-4 py-4 sm:px-6 sm:py-6"
      >
        {!online && (
          <p
            role="status"
            className="rounded-lg border border-[#F59E0B]/50 bg-[#FFFBEB] px-3.5 py-2.5 text-sm font-medium text-[#92400E]"
          >
            {t.offlineBanner}
          </p>
        )}

        {/* TAB 1: WHAT TO DO / করণীয় — Step 1 + Find Care CTA visible together on narrow phone */}
        {screen === 'action' && (
          <div className="max-w-3xl space-y-5 screen-enter">
            <div className="flex flex-wrap items-center justify-end gap-2 text-xs text-[#92400E]">
              <a
                href="tel:999"
                className="inline-flex items-center gap-1.5 font-bold text-[#991B1B] underline underline-offset-2"
              >
                <AlertIcon className="w-4 h-4 shrink-0" />
                <span>{t.emergencyCompact}</span>
              </a>
            </div>

            <section className="space-y-3">
              <h1
                ref={heading}
                tabIndex={-1}
                className="text-2xl sm:text-4xl font-bold tracking-tight text-[#172724]"
              >
                {aiTriageCategory && aiTriageCategory !== 'UNKNOWN'
                  ? (language === 'bn'
                      ? `ক্যাটাগরি ${aiTriageCategory} — ${aiTriageCategory === 'III' ? 'এখনই চিকিৎসা নিন' : aiTriageCategory === 'II' ? 'টিকা নিতে হবে' : 'ক্ষত পরিষ্কার করুন'}`
                      : `Category ${aiTriageCategory} — ${aiTriageCategory === 'III' ? 'Seek care immediately' : aiTriageCategory === 'II' ? 'Vaccination needed' : 'Clean the wound'}`)
                  : t.actionHeading}
              </h1>

              {/* Primary immediate-action block: Step 1 + Illustration + Primary Find Care CTA */}
              <div className="rounded-xl border border-[#145B52]/25 bg-white p-4 sm:p-5 space-y-3">
                <h2 className="text-base sm:text-lg font-bold text-[#145B52]">
                  {t.step1Title}
                </h2>
                <p className="text-sm sm:text-base text-[#172724] leading-[1.6]">
                  {t.step1Detail}
                </p>
                <WashIllustration language={language} />
                <WashTimer language={language} />

                <div className="no-print pt-1 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openScreen('care')}
                    className="min-h-12 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#145B52] px-6 py-3 text-base font-bold text-white hover:bg-[#0F463F] hover:shadow-lg active:scale-[0.98] transition-all duration-150"
                  >
                    <MapPinIcon className="w-5 h-5 shrink-0" />
                    <span>{t.primaryCareCta}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-11 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-[#172724]/25 bg-[#F7F5EF] px-4 py-2 text-sm font-semibold text-[#172724] hover:bg-[#EFECE3]"
                  >
                    <PrinterIcon className="w-4 h-4 shrink-0" />
                    <span>{t.printGuidance}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Subsequent immediate guidance steps without redundant boxed cards */}
            <section
              aria-label={t.otherStepsHeading}
              className="border-t border-[#172724]/15 pt-4 space-y-4"
            >
              <h2 className="text-sm font-bold text-[#172724]/80">
                {t.otherStepsHeading}
              </h2>
              <div className="space-y-4 divide-y divide-[#172724]/10 stagger-children">
                {t.otherSteps.map((step, i) => (
                  <div key={step.title} className="pt-3 first:pt-0 space-y-1">
                    <h3 className="text-base font-bold text-[#172724]">
                      {step.title}
                    </h3>
                    <p className="text-sm sm:text-base text-[#172724]/90 leading-[1.65]">
                      {step.detail}
                    </p>
                    {/* Prominent warning on step 3 (never apply home remedies) */}
                    {i === 1 && (
                      <div className="mt-2 rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs font-semibold text-[#991B1B]">
                        ⚠️ {language === 'bn'
                          ? 'ক্ষতে মরিচ, হলুদ, চুন, কেরোসিন বা তেল দেবেন না — এগুলো সংক্রমণ বাড়ায়।'
                          : 'Never apply chilli, turmeric, lime, kerosene, or herbal oils — these increase infection risk.'}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* AI Triage — primary, shown first */}
            <section className="space-y-2 border-t border-[#172724]/15 pt-4">
              <AITriage
                language={language}
                onFindCare={() => openScreen('care')}
                onCategoryResult={(cat) => setAiTriageCategory(cat)}
              />
            </section>

            {/* Manual WHO triage wizard — fallback / confirmation */}
            <section className="space-y-2 border-t border-[#172724]/15 pt-4">
              <h2 className="text-sm font-bold text-[#172724]">
                {language === 'bn' ? 'ম্যানুয়াল ক্যাটাগরি চেক (WHO ট্রায়াজ)' : 'Manual category check (WHO triage)'}
              </h2>
              <AnimalTriage
                language={language}
                onFindCare={() => openScreen('care')}
                onCategoryResult={(level) => setManualTriageCategory(level)}
              />
            </section>

            {/* Quiet follow-up + calling strip */}
            <section className="no-print border-t border-[#172724]/15 pt-4 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => openScreen('followup')}
                className="min-h-11 inline-flex items-center gap-2.5 text-sm font-semibold text-[#145B52] underline-offset-2 hover:underline"
              >
                <CalendarIcon className="w-4 h-4 shrink-0" />
                <span>
                  {t.nextVisitEntry} — {t.nextVisitHint}
                </span>
              </button>
              <a
                href="tel:16263"
                className="min-h-11 inline-flex items-center gap-2 text-sm font-semibold text-[#172724] underline-offset-2 hover:underline"
              >
                <PhoneIcon className="w-4 h-4 text-[#145B52] shrink-0" />
                <span className="tabular-nums">{t.healthHotline}</span>
              </a>
            </section>

            {/* Compact source & review disclosure */}
            <details className="border-t border-[#172724]/12 pt-3 text-xs text-[#172724]/80">
              <summary className="min-h-11 inline-flex items-center cursor-pointer font-semibold text-[#172724]">
                {t.clinicalDisclosureSummary}
              </summary>
              <div className="mt-1 space-y-1 pl-1 leading-relaxed">
                <p>
                  <span className="font-semibold">
                    {t.clinicalSourceLabel}:
                  </span>{' '}
                  <a
                    href={CLINICAL_GUIDANCE_META.immediateAction.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline text-[#145B52]"
                  >
                    {CLINICAL_GUIDANCE_META.immediateAction.sourceLabel[language]}
                  </a>
                </p>
                <p className="tabular-nums">
                  <span className="font-semibold">
                    {t.clinicalVersionLabel}:
                  </span>{' '}
                  {CLINICAL_GUIDANCE_META.immediateAction.version} ·{' '}
                  <span className="font-semibold">
                    {t.clinicalStatusLabel}:
                  </span>{' '}
                  {CLINICAL_GUIDANCE_META.immediateAction.reviewerStatus[language]}
                </p>
              </div>
            </details>

            <div className="no-print">
              <VoiceNavigation
                language={language}
                online={online}
                onOpen={openScreen}
              />
            </div>
          </div>
        )}

        {/* TAB 2: FIND CARE / চিকিৎসাকেন্দ্র */}
        {screen === 'care' && (
          <div className="space-y-5 screen-enter">
            <div className="max-w-3xl space-y-2">
              <h1
                ref={heading}
                tabIndex={-1}
                className="text-2xl sm:text-3xl font-bold text-[#172724]"
              >
                {t.careHeading}
              </h1>
              <p className="text-sm text-[#92400E] bg-[#FFFBEB] border border-[#F59E0B]/40 rounded-lg px-3.5 py-2.5 leading-relaxed">
                {t.coverageNotice}
              </p>
              {directoryState.source === 'baseline' && (
                <div className="flex items-center gap-2 text-xs text-[#172724]/60 animate-pulse">
                  <span className="inline-block w-2 h-2 rounded-full bg-[#145B52]/50 animate-pulse" />
                  <span>{language === 'bn' ? 'সর্বশেষ তথ্য লোড হচ্ছে…' : 'Syncing latest facility data…'}</span>
                </div>
              )}
            </div>

            {/* Explicit 3-choice origin bar + Radius + District + List/Map switch */}
            <section className="border-y border-[#172724]/12 py-4 space-y-3.5">
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-[#172724]">
                  {t.originHeading}
                </h2>
                <p className="text-xs sm:text-sm text-[#172724]/80">
                  {t.originHelper}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={locate}
                  disabled={locating}
                  aria-pressed={originMode === 'gps'}
                  className={`min-h-11 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50 ${
                    originMode === 'gps'
                      ? 'border-[#145B52] bg-[#145B52] text-white'
                      : 'border-[#145B52] bg-white text-[#145B52] hover:bg-[#145B52]/8'
                  }`}
                >
                  <CrosshairIcon className="w-4 h-4 shrink-0" />
                  <span>{locating ? t.locating : t.useMyLocation}</span>
                </button>

                <button
                  type="button"
                  aria-pressed={originMode === 'area'}
                  onClick={() => {
                    setLocationError(false);
                    setOriginMode('area');
                    if (!selectedAreaId) {
                      chooseAreaOrigin('dhaka-shahbagh');
                    }
                  }}
                  className={`min-h-11 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold ${
                    originMode === 'area'
                      ? 'border-[#145B52] bg-[#145B52] text-white'
                      : 'border-[#172724]/25 bg-white text-[#172724] hover:bg-[#F2EFE6]'
                  }`}
                >
                  <MapPinIcon className="w-4 h-4 shrink-0" />
                  <span>{t.originModeArea}</span>
                </button>

                <button
                  type="button"
                  aria-pressed={originMode === 'pin'}
                  onClick={() => {
                    setLocationError(false);
                    setOriginMode('pin');
                    setSelectedAreaId('');
                    if (!position) {
                      setPosition({ lat: 23.745, lng: 90.395 });
                    }
                    setCareViewMode('map');
                  }}
                  className={`min-h-11 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold ${
                    originMode === 'pin'
                      ? 'border-[#145B52] bg-[#145B52] text-white'
                      : 'border-[#172724]/25 bg-white text-[#172724] hover:bg-[#F2EFE6]'
                  }`}
                >
                  <MapIcon className="w-4 h-4 shrink-0" />
                  <span>{t.originModePin}</span>
                </button>

                {originMode !== 'none' && (
                  <button
                    type="button"
                    onClick={clearOriginSelection}
                    className="min-h-11 rounded-lg border border-[#172724]/20 px-3 py-2 text-xs font-semibold text-[#172724]/80 hover:bg-[#F2EFE6]"
                  >
                    {t.clearOriginButton}
                  </button>
                )}
              </div>

              {originMode === 'area' && (
                <div className="flex flex-wrap items-end gap-3 pt-1">
                  <label className="flex flex-col gap-1 text-xs font-semibold text-[#172724] min-w-[240px]">
                    <span>{t.chooseAreaLabel}</span>
                    <select
                      value={selectedAreaId}
                      onChange={(e) => chooseAreaOrigin(e.target.value)}
                      className="min-h-11 rounded-lg border border-[#172724]/25 bg-white px-3 py-2 text-sm font-medium text-[#172724]"
                    >
                      <option value="">{t.chooseAreaPlaceholder}</option>
                      {SEARCH_AREA_OPTIONS.map((area) => (
                        <option key={area.id} value={area.id}>
                          {area.label[language]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}

              {originMode === 'pin' && (
                <div className="rounded-lg border border-[#145B52]/25 bg-white p-3 space-y-2 text-xs text-[#172724]">
                  <p>{t.dropPinHelper}</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPosition({ lat: 23.7389, lng: 90.3958 })}
                      className="min-h-10 rounded-lg border border-[#145B52]/40 px-3 py-1.5 font-semibold text-[#145B52]"
                    >
                      {t.dropPinDhakaCenter}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPosition({ lat: 22.3569, lng: 91.7832 })}
                      className="min-h-10 rounded-lg border border-[#145B52]/40 px-3 py-1.5 font-semibold text-[#145B52]"
                    >
                      {t.dropPinCtgCenter}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1 text-xs font-semibold text-[#172724]">
                  <span>{t.districtLabel}</span>
                  <select
                    className="min-h-11 rounded-lg border border-[#172724]/25 bg-white px-3 py-2 text-sm font-medium text-[#172724]"
                    value={district}
                    onChange={(event) =>
                      changeDistrict(event.target.value as DistrictFilter)
                    }
                  >
                    <option value="all">{t.allDistricts}</option>
                    <option value="dhaka">{language === 'bn' ? 'ঢাকা বিভাগ' : 'Dhaka division'}</option>
                    <option value="chattogram">{language === 'bn' ? 'চট্টগ্রাম বিভাগ' : 'Chattogram division'}</option>
                    <option value="mymensingh">{language === 'bn' ? 'ময়মনসিংহ বিভাগ' : 'Mymensingh division'}</option>
                    <option value="rajshahi">{language === 'bn' ? 'রাজশাহী বিভাগ' : 'Rajshahi division'}</option>
                    <option value="rangpur">{language === 'bn' ? 'রংপুর বিভাগ' : 'Rangpur division'}</option>
                    <option value="khulna">{language === 'bn' ? 'খুলনা বিভাগ' : 'Khulna division'}</option>
                    <option value="barishal">{language === 'bn' ? 'বরিশাল বিভাগ' : 'Barishal division'}</option>
                    <option value="sylhet">{language === 'bn' ? 'সিলেট বিভাগ' : 'Sylhet division'}</option>
                  </select>
                </label>

                {searchOutput.hasActiveOrigin && (
                  <label className="flex flex-col gap-1 text-xs font-semibold text-[#172724]">
                    <span>{t.radiusLabel}</span>
                    <select
                      className="min-h-11 rounded-lg border border-[#172724]/25 bg-white px-3 py-2 text-sm font-medium tabular-nums text-[#172724]"
                      value={radiusKm}
                      onChange={(event) =>
                        setRadiusKm(Number(event.target.value) as 15 | 25 | 50)
                      }
                    >
                      <option value={15}>15 {t.distanceUnit}</option>
                      <option value={25}>25 {t.distanceUnit}</option>
                      <option value={50}>50 {t.distanceUnit}</option>
                    </select>
                  </label>
                )}

                <div
                  role="group"
                  aria-label={`${t.listTabLabel} / ${t.mapTabLabel}`}
                  className="lg:hidden inline-flex rounded-lg border border-[#172724]/20 bg-white p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={careViewMode === 'list'}
                    onClick={() => setCareViewMode('list')}
                    className={`min-h-11 inline-flex items-center gap-1.5 rounded-md px-3 text-sm font-semibold ${
                      careViewMode === 'list'
                        ? 'bg-[#145B52] text-white'
                        : 'text-[#172724]'
                    }`}
                  >
                    <ListIcon className="w-4 h-4 shrink-0" />
                    <span>{t.listTabLabel}</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={careViewMode === 'map'}
                    onClick={() => setCareViewMode('map')}
                    className={`min-h-11 inline-flex items-center gap-1.5 rounded-md px-3 text-sm font-semibold ${
                      careViewMode === 'map'
                        ? 'bg-[#145B52] text-white'
                        : 'text-[#172724]'
                    }`}
                  >
                    <MapIcon className="w-4 h-4 shrink-0" />
                    <span>{t.mapTabLabel}</span>
                  </button>
                </div>
              </div>

              <p className="text-xs text-[#172724]/70">{t.locationPrivacy}</p>
              {locationError && (
                <p role="status" className="text-sm font-medium text-[#92400E]">
                  {t.locationUnavailable}
                </p>
              )}
            </section>

            {/* Concise call-ahead checklist */}
            <section
              aria-label={t.callChecklistTitle}
              className="rounded-xl border border-[#145B52]/20 bg-white px-4 py-3 text-xs sm:text-sm space-y-1.5 hover:shadow-sm transition-shadow duration-200"
            >
              <h2 className="font-bold text-[#145B52] flex items-center gap-1.5">
                <PhoneIcon className="w-4 h-4 shrink-0" />
                <span>{t.callChecklistTitle}</span>
              </h2>
              <ul className="list-disc pl-5 space-y-0.5 text-[#172724]/90">
                {t.callChecklistItems.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>

            {/* List first on small screens (or Map when switched); side-by-side on desktop */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div
                className={`lg:col-span-7 space-y-4 ${
                  careViewMode === 'map' ? 'hidden lg:block' : 'block'
                }`}
              >
                <div className="divide-y divide-[#172724]/15 bg-white rounded-xl border border-[#172724]/15">
                  <div className="px-4 py-3 bg-[#F2EFE6]/60 rounded-t-xl flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#172724]">
                      {t.listCountLabel} ({results.length})
                    </h2>
                    {searchOutput.hasActiveOrigin && searchOutput.outsideRadiusCount > 0 && (
                      <span className="text-xs text-[#172724]/75 tabular-nums">
                        {language === 'bn'
                          ? `${radiusKm} কিমি ব্যাসার্ধের বাইরে ${searchOutput.outsideRadiusCount}টি দূরের কেন্দ্র বাদ দেওয়া হয়েছে`
                          : `${searchOutput.outsideRadiusCount} distant facilities excluded (> ${radiusKm} km)`}
                      </span>
                    )}
                  </div>

                  {results.length === 0 ? (
                    <div className="p-5 space-y-3 text-sm text-[#172724]">
                      <p>{t.emptyResults}</p>
                      <a
                        href="tel:16263"
                        className="min-h-11 inline-flex items-center gap-2 rounded-lg bg-[#145B52] px-4 py-2 text-sm font-semibold text-white"
                      >
                        <PhoneIcon className="w-4 h-4 shrink-0" />
                        <span>{t.healthHotline}</span>
                      </a>
                    </div>
                  ) : (
                    results.map(({ facility, distanceKm, distanceKind, roadDurationMinutes }, index) => {
                      const isSelected = effectiveSelectedId === facility.id;
                      const isPrimary =
                        searchOutput.hasActiveOrigin &&
                        searchOutput.primaryFacility?.facility.id === facility.id;
                      const isBackup =
                        searchOutput.hasActiveOrigin &&
                        searchOutput.backupFacility?.facility.id === facility.id;
                      const vaxEval = evaluateAvailabilityStatus(
                        facility.availability.vaccination,
                        todayIso,
                      );
                      const documentedLabels = (
                        [
                          ['assessment', language === 'bn' ? 'মূল্যায়ন' : 'Assessment'],
                          ['vaccination', language === 'bn' ? 'জলাতঙ্ক টিকা' : 'Rabies vaccine'],
                          ['rig', 'RIG'],
                        ] as const
                      )
                        .filter(([key]) => facility.capabilities[key].status === 'DOCUMENTED')
                        .map(([, label]) => label);

                      const primaryEvidenceSource =
                        facility.capabilities.vaccination.evidenceSource ||
                        facility.capabilities.assessment.evidenceSource ||
                        facility.capabilities.rig.evidenceSource;
                      const checkedOnDate =
                        facility.capabilities.vaccination.verifiedAt ||
                        facility.capabilities.assessment.verifiedAt ||
                        facility.updatedAt.slice(0, 10);
                      const directionsInfo =
                        buildOfficialFacilityDirectionsUrl(facility);
                      const isReportOpen = reportFacilityId === facility.id;

                      return (
                        <article
                          key={facility.id}
                          style={{ animationDelay: `${index * 40}ms` }}
                          className={`p-4 sm:p-5 space-y-3 transition-all duration-200 screen-enter ${
                            isSelected ? 'bg-[#145B52]/[0.04]' : ''
                          }`}
                        >
                          <div className="space-y-1">
                            {(isPrimary || isBackup) && (
                              <p
                                className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${
                                  isPrimary
                                    ? 'bg-[#145B52] text-white'
                                    : 'bg-[#F2EFE6] text-[#145B52] border border-[#145B52]/30'
                                }`}
                              >
                                {isPrimary ? t.primaryMatchBadge : t.backupMatchBadge}
                              </p>
                            )}
                            <button
                              type="button"
                              onClick={() => selectFacility(facility.id)}
                              className="block text-left group"
                            >
                              <h3 className="text-lg font-bold text-[#172724] group-hover:text-[#145B52]">
                                <span className="tabular-nums text-[#145B52] mr-1.5">
                                  {index + 1}.{' '}
                                </span>
                                {facility.name[language]}
                              </h3>
                            </button>
                            <p className="text-sm text-[#172724]/80">
                              {facility.address[language]}
                            </p>
                          </div>

                          <p className="text-sm text-[#172724]">
                            <span className="font-semibold">
                              {t.documentedServiceLabel}:
                            </span>{' '}
                            {documentedLabels.length > 0
                              ? documentedLabels.join(' · ')
                              : language === 'bn'
                                ? 'যাচাই অপেক্ষমাণ'
                                : 'Pending verification'}
                            {language === 'en' &&
                              facility.capabilities.vaccination.notes &&
                              ` — ${facility.capabilities.vaccination.notes}`}
                          </p>

                          {(facility.arrivalDetails.clinicCounterName ||
                            facility.arrivalDetails.afterHoursInstructions) && (
                            <div className="space-y-0.5 text-xs text-[#172724]/85">
                              {facility.arrivalDetails.clinicCounterName && (
                                <p>
                                  <strong>
                                    {language === 'bn' ? 'কাউন্টার / প্রবেশ:' : 'Counter / arrival:'}
                                  </strong>{' '}
                                  {facility.arrivalDetails.clinicCounterName}
                                  {facility.arrivalDetails.landmark
                                    ? ` · ${facility.arrivalDetails.landmark}`
                                    : ''}
                                </p>
                              )}
                              {facility.arrivalDetails.afterHoursInstructions && (
                                <p>
                                  <strong>{t.afterHoursLabel}:</strong>{' '}
                                  {facility.arrivalDetails.afterHoursInstructions}
                                </p>
                              )}
                            </div>
                          )}

                          {distanceKm !== null && (
                            <p className="text-sm font-semibold text-[#145B52] tabular-nums">
                              {distanceKind === 'ROAD' && roadDurationMinutes !== null ? (
                                <>
                                  {t.roadEstimateLabel}: ~
                                  {new Intl.NumberFormat(language).format(
                                    roadDurationMinutes,
                                  )}{' '}
                                  {t.minutesUnit} ·{' '}
                                </>
                              ) : null}
                              {new Intl.NumberFormat(language, {
                                maximumFractionDigits: 1,
                              }).format(distanceKm)}{' '}
                              {t.distanceUnit}
                              {distanceKind === 'STRAIGHT_LINE'
                                ? ` · ${t.straightLineLabel}`
                                : ''}
                            </p>
                          )}

                          {vaxEval.effectiveStatus === 'CONFIRMED_UNAVAILABLE' ? (
                            <p className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs sm:text-sm text-[#991B1B]">
                              <strong className="block">
                                {language === 'bn'
                                  ? 'টিকা সাময়িকভাবে অনুপলব্ধ (নিশ্চিত)'
                                  : 'Vaccine confirmed unavailable'}
                              </strong>
                              <span>
                                {language === 'bn'
                                  ? `যাচাইকৃত: ${facility.availability.vaccination.checkedAt}। বিকল্প কেন্দ্র দেখুন বা কল করুন।`
                                  : `Confirmed on ${facility.availability.vaccination.checkedAt}. Call ahead or check another facility.`}
                              </span>
                            </p>
                          ) : vaxEval.effectiveStatus === 'AVAILABLE' ||
                            vaxEval.effectiveStatus === 'LIMITED' ? (
                            <p className="rounded-lg bg-[#F2EFE6] border border-[#145B52]/30 px-3 py-2 text-xs sm:text-sm text-[#145B52]">
                              <strong className="block">
                                {vaxEval.effectiveStatus === 'LIMITED'
                                  ? language === 'bn'
                                    ? 'সীমিত প্রাপ্যতা (যাচাইকৃত)'
                                    : 'Limited availability (verified)'
                                  : language === 'bn'
                                    ? 'সেবা চালু ও যাচাইকৃত'
                                    : 'Verified available'}
                              </strong>
                              <span>
                                {facility.availability.vaccination.hoursText
                                  ? `${facility.availability.vaccination.hoursText} · `
                                  : ''}
                                {language === 'bn'
                                  ? `মেয়াদ: ${facility.availability.vaccination.expiresAt}`
                                  : `Valid until ${facility.availability.vaccination.expiresAt}`}
                              </span>
                            </p>
                          ) : (
                            <p className="rounded-lg bg-[#FFFBEB] border border-[#F59E0B]/35 px-3 py-2 text-xs sm:text-sm text-[#92400E]">
                              <strong className="block">
                                {t.availabilityUnconfirmedTitle}
                              </strong>
                              <span>{t.availabilityUnconfirmedBody}</span>
                            </p>
                          )}

                          {/* Call, Entrance-aware Directions, Private Share, and Couldn't-Help Fallback */}
                          <div className="space-y-2 pt-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <a
                                href={`tel:${facility.clinicPhone || facility.publicPhone}`}
                                className="min-h-11 inline-flex items-center gap-2 rounded-lg bg-[#145B52] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F463F]"
                              >
                                <PhoneIcon className="w-4 h-4 shrink-0" />
                                <span>
                                  {t.callButton} ·{' '}
                                  <span className="tabular-nums">
                                    {facility.clinicPhone || facility.publicPhone}
                                  </span>
                                </span>
                              </a>

                              {online ? (
                                <a
                                  href={directionsInfo.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  title={t.directionsExternalHint}
                                  className="min-h-11 inline-flex items-center gap-2 rounded-lg border border-[#145B52] bg-white px-4 py-2 text-sm font-semibold text-[#145B52] hover:bg-[#145B52]/8"
                                >
                                  <DirectionsIcon className="w-4 h-4 shrink-0" />
                                  <span>{t.directionsButton}</span>
                                </a>
                              ) : (
                                <span className="min-h-11 inline-flex items-center rounded-lg border border-[#172724]/15 bg-[#F7F5EF] px-3 py-2 text-xs font-medium text-[#172724]/75">
                                  {t.directionsOffline}
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => void handleShareFacility(facility)}
                                className="min-h-11 inline-flex items-center gap-1.5 rounded-lg border border-[#172724]/25 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-[#172724] hover:bg-[#F7F5EF]"
                              >
                                <ShareIcon className="w-4 h-4 shrink-0 text-[#145B52]" />
                                <span>
                                  {sharedFacilityId === facility.id
                                    ? t.shareCopied
                                    : t.shareFacilityButton}
                                </span>
                              </button>

                              <button
                                type="button"
                                aria-expanded={isReportOpen}
                                onClick={() => {
                                  setReportOutcome(null);
                                  setReportFacilityId(
                                    isReportOpen ? null : facility.id,
                                  );
                                }}
                                className="min-h-11 inline-flex items-center gap-1.5 rounded-lg border border-[#92400E]/35 bg-[#FFFBEB] px-3 py-2 text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7]"
                              >
                                <FlagIcon className="w-3.5 h-3.5 shrink-0" />
                                <span>{t.cannotHelpButton}</span>
                              </button>
                            </div>

                            <p className="text-[11px] text-[#172724]/70">
                              {directionsInfo.usedEntrancePin
                                ? t.entrancePinLabel
                                : t.generalPinLabel}
                            </p>
                          </div>

                          {reportOutcome?.facilityId === facility.id && (
                            <p
                              role="status"
                              className={`rounded-lg px-3 py-2 text-xs font-medium ${
                                reportOutcome.ok
                                  ? 'bg-[#F2EFE6] text-[#145B52] border border-[#145B52]/30'
                                  : 'bg-[#FFFBEB] text-[#92400E] border border-[#F59E0B]/40'
                              }`}
                            >
                              {reportOutcome.text}
                            </p>
                          )}

                          {isReportOpen && (
                            <div className="rounded-xl border border-[#F59E0B]/45 bg-[#FFFBEB]/70 p-4 space-y-3 text-xs sm:text-sm">
                              <div className="space-y-1">
                                <h4 className="font-bold text-[#92400E]">
                                  {t.cannotHelpTitle}
                                </h4>
                                <p className="text-[#172724]/85 leading-relaxed">
                                  {t.cannotHelpBody}
                                </p>
                              </div>

                              <div className="flex flex-wrap gap-2">
                                {searchOutput.backupFacility &&
                                  searchOutput.backupFacility.facility.id !==
                                    facility.id && (
                                    <a
                                      href={`tel:${
                                        searchOutput.backupFacility.facility
                                          .clinicPhone ||
                                        searchOutput.backupFacility.facility
                                          .publicPhone
                                      }`}
                                      className="min-h-11 inline-flex items-center gap-1.5 rounded-lg bg-[#145B52] px-3 py-2 text-xs font-semibold text-white"
                                    >
                                      <PhoneIcon className="w-3.5 h-3.5 shrink-0" />
                                      <span>
                                        {t.cannotHelpCallBackup}{' '}
                                        {
                                          searchOutput.backupFacility.facility
                                            .name[language]
                                        }
                                      </span>
                                    </a>
                                  )}
                                <a
                                  href="tel:16263"
                                  className="min-h-11 inline-flex items-center gap-1.5 rounded-lg border border-[#92400E]/45 bg-white px-3 py-2 text-xs font-semibold text-[#92400E]"
                                >
                                  <PhoneIcon className="w-3.5 h-3.5 shrink-0" />
                                  <span>{t.healthHotline}</span>
                                </a>
                                {searchOutput.hasActiveOrigin && radiusKm < 50 && (
                                  <button
                                    type="button"
                                    onClick={() => setRadiusKm(50)}
                                    className="min-h-11 rounded-lg border border-[#145B52]/40 bg-white px-3 py-2 text-xs font-semibold text-[#145B52]"
                                  >
                                    {t.cannotHelpExpandRadius}
                                  </button>
                                )}
                              </div>

                              <form
                                onSubmit={(ev) =>
                                  void handleSubmitModerationReport(
                                    ev,
                                    facility.id,
                                  )
                                }
                                className="border-t border-[#92400E]/20 pt-3 space-y-2.5"
                              >
                                <p className="font-bold text-[#172724]">
                                  {t.reportIssueHeading}
                                </p>
                                <label className="block space-y-1 text-xs font-semibold text-[#172724]">
                                  <span>{t.reportReasonLabel}</span>
                                  <select
                                    value={reportReason}
                                    onChange={(e) =>
                                      setReportReason(
                                        e.target.value as ModerationReason,
                                      )
                                    }
                                    className="min-h-11 w-full rounded-lg border border-[#172724]/25 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#172724]"
                                  >
                                    {MODERATION_REASONS.map((reasonKey) => (
                                      <option key={reasonKey} value={reasonKey}>
                                        {t.reportReasons[reasonKey]}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <label className="block space-y-1 text-xs font-semibold text-[#172724]">
                                  <span>{t.reportNoteLabel}</span>
                                  <textarea
                                    rows={2}
                                    maxLength={400}
                                    value={reportNote}
                                    onChange={(e) =>
                                      setReportNote(e.target.value)
                                    }
                                    className="w-full rounded-lg border border-[#172724]/25 bg-white px-3 py-2 text-xs sm:text-sm font-normal text-[#172724]"
                                  />
                                </label>
                                <p className="text-[11px] text-[#92400E]">
                                  {t.reportNotePrivacy}
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="submit"
                                    disabled={reportSubmitting}
                                    className="min-h-11 rounded-lg bg-[#172724] px-4 py-2 text-xs font-semibold text-white hover:bg-[#145B52] disabled:opacity-50"
                                  >
                                    {reportSubmitting
                                      ? t.reportSubmitting
                                      : t.reportSubmitButton}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setReportFacilityId(null)}
                                    className="min-h-11 rounded-lg border border-[#172724]/25 bg-white px-3 py-2 text-xs font-semibold text-[#172724]"
                                  >
                                    {t.followupCancelButton}
                                  </button>
                                </div>
                              </form>
                            </div>
                          )}

                          <details className="pt-1 text-xs">
                            <summary className="min-h-11 flex items-center cursor-pointer font-semibold text-[#172724] hover:text-[#145B52] transition-colors w-full">
                              {t.sourcesSummary}
                            </summary>
                            <ul className="mt-1 space-y-1">
                              <li>
                                <a
                                  className="underline text-[#145B52]"
                                  href={facility.registryUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {t.registrySource} (DGHS #{facility.dghsCode})
                                </a>
                              </li>
                              {primaryEvidenceSource && (
                                <li>
                                  <a
                                    className="underline text-[#145B52]"
                                    href={primaryEvidenceSource}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    {t.serviceSource}
                                  </a>
                                </li>
                              )}
                            </ul>
                            {checkedOnDate && (
                              <p className="mt-1 text-[#172724]/75 tabular-nums">
                                {t.checkedOnLabel}:{' '}
                                <time dateTime={checkedOnDate}>{checkedOnDate}</time>
                              </p>
                            )}
                          </details>
                        </article>
                      );
                    })
                  )}
                </div>

                {/* Honest 16263 fallback whenever no genuine second local backup exists */}
                {searchOutput.hasActiveOrigin &&
                  searchOutput.primaryFacility &&
                  !searchOutput.backupFacility && (
                    <section className="rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 space-y-2 text-sm text-[#92400E]">
                      <h3 className="font-bold">{t.noLocalBackupTitle}</h3>
                      <p className="text-xs sm:text-sm">{t.noLocalBackupBody}</p>
                      <a
                        href="tel:16263"
                        className="min-h-11 inline-flex items-center gap-2 rounded-lg border border-[#92400E]/40 bg-white px-4 py-2 text-sm font-semibold text-[#92400E]"
                      >
                        <PhoneIcon className="w-4 h-4 shrink-0" />
                        <span>{t.healthHotline}</span>
                      </a>
                    </section>
                  )}
              </div>

              <div
                className={`lg:col-span-5 lg:sticky lg:top-4 ${
                  careViewMode === 'list' ? 'hidden lg:block' : 'block'
                }`}
              >
                <FacilityStreetMap
                  language={language}
                  online={online}
                  mapsApiKey={mapsApiKey}
                  facilities={streetMapFacilities}
                  selectedId={effectiveSelectedId}
                  origin={searchOutput.effectiveOriginCoords}
                  allowDropPin={originMode === 'pin'}
                  onPickOriginPin={(coords) => {
                    setOriginMode('pin');
                    setPosition(coords);
                  }}
                  onSelectFacility={(id) => selectFacility(id)}
                  onRoadMetricsChange={(metrics) =>
                    setRoadMetricsByFacilityId((prev) => {
                      const changed = Object.entries(metrics).some(
                        ([id, m]) =>
                          prev[id]?.distanceKm !== m.distanceKm ||
                          prev[id]?.durationMinutes !== m.durationMinutes,
                      );
                      return changed ? { ...prev, ...metrics } : prev;
                    })
                  }
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: NEXT VISIT / পরবর্তী ভিজিট — Either 1 empty state + Add button OR 1 summary + actions; form on request */}
        {screen === 'followup' && (
          <div className="max-w-2xl space-y-5 screen-enter">
            <div className="space-y-1.5">
              <h1
                ref={heading}
                tabIndex={-1}
                className="text-2xl sm:text-3xl font-bold text-[#172724]"
              >
                {t.followupHeading}
              </h1>
              <p className="text-sm text-[#172724]/85 leading-[1.65]">
                {t.followupIntro}
              </p>
            </div>

            {followUpStorageError && (
              <p
                role="alert"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm font-medium text-[#991B1B]"
              >
                {t.followupStorageError}
              </p>
            )}

            {showFollowUpForm ? (
              <form
                onSubmit={saveFollowUp}
                className="rounded-xl border border-[#172724]/15 bg-white p-5 space-y-4"
              >
                <label className="block space-y-1 text-sm font-semibold text-[#172724]">
                  <span>{t.followupFacilityLabel}</span>
                  <input
                    type="text"
                    required
                    value={followUpFacility}
                    onChange={(e) => setFollowUpFacility(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-[#172724]/25 bg-[#F7F5EF] px-3 py-2 text-base font-normal text-[#172724]"
                  />
                </label>

                <label className="block space-y-1 text-sm font-semibold text-[#172724]">
                  <span>{t.followupDateLabel}</span>
                  <input
                    type="date"
                    required
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-[#172724]/25 bg-[#F7F5EF] px-3 py-2 text-base font-normal tabular-nums text-[#172724]"
                  />
                </label>

                <label className="block space-y-1 text-sm font-semibold text-[#172724]">
                  <span>{t.followupNoteLabel}</span>
                  <input
                    type="text"
                    value={followUpNote}
                    onChange={(e) => setFollowUpNote(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-[#172724]/25 bg-[#F7F5EF] px-3 py-2 text-base font-normal text-[#172724]"
                  />
                </label>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    className="min-h-11 rounded-lg bg-[#145B52] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F463F]"
                  >
                    {t.followupSaveButton}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFollowUpForm(false)}
                    className="min-h-11 rounded-lg border border-[#172724]/25 px-4 py-2 text-sm font-semibold text-[#172724] hover:bg-[#F7F5EF]"
                  >
                    {t.followupCancelButton}
                  </button>
                </div>
                <p className="text-xs text-[#172724]/75">
                  {t.followupDevicePrivacy}
                </p>
              </form>
            ) : savedFollowUp ? (
              <section className="rounded-xl border border-[#145B52]/30 bg-white p-5 space-y-3">
                <h2 className="text-sm font-bold text-[#145B52] flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 shrink-0" />
                  <span>{t.followupSavedHeading}</span>
                </h2>
                <p className="font-bold text-xl text-[#172724]">
                  {savedFollowUp.facilityName}
                </p>
                <p className="text-base font-semibold tabular-nums text-[#172724]">
                  {savedFollowUp.visitDate}
                </p>
                {savedFollowUp.note && (
                  <p className="text-sm text-[#172724]/85">
                    {savedFollowUp.note}
                  </p>
                )}
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={startEditFollowUp}
                    className="min-h-11 rounded-lg border border-[#145B52] px-4 py-2 text-sm font-semibold text-[#145B52] hover:bg-[#145B52]/8"
                  >
                    {t.followupEditButton}
                  </button>
                  <button
                    type="button"
                    onClick={clearFollowUp}
                    className="min-h-11 rounded-lg border border-[#991B1B]/40 px-4 py-2 text-sm font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
                  >
                    {t.followupClearButton}
                  </button>
                </div>
                <p className="text-xs text-[#172724]/70">
                  {t.followupDevicePrivacy}
                </p>
              </section>
            ) : (
              <section className="border-t border-[#172724]/15 pt-5 space-y-4">
                <p className="text-base text-[#172724]/85">
                  {t.followupEmptyText}
                </p>
                <button
                  type="button"
                  onClick={() => setShowFollowUpForm(true)}
                  className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-[#145B52] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#0F463F]"
                >
                  <CalendarIcon className="w-4 h-4 shrink-0" />
                  <span>{t.followupAddButton}</span>
                </button>
              </section>
            )}

            {/* PEP Calculator + symptom checker — only shown after PEP has started */}
            {savedFollowUp && (
              <>
                {/* Missed dose warning */}
                <div className="rounded-lg bg-[#FFFBEB] border border-[#F59E0B]/40 px-3.5 py-2.5 text-xs text-[#92400E]">
                  <span className="font-bold">{language === 'bn' ? '⚠ ডোজ মিস করলে:' : '⚠ Missed a dose?'}</span>{' '}
                  {language === 'bn'
                    ? 'অবিলম্বে চিকিৎসাকেন্দ্রে যোগাযোগ করুন — আংশিক PEP কম সুরক্ষা দেয়।'
                    : 'Contact your clinic immediately — partial PEP provides reduced protection.'}
                </div>

                {/* PEP Calculator with WhatsApp share */}
                <section className="border-t border-[#172724]/15 pt-5">
                  <PEPCalculator language={language} />
                </section>
                <p className="text-xs text-[#172724]/60">
                  {language === 'bn'
                    ? 'সূচি WHO Essen ID প্রোটোকল অনুযায়ী তৈরি। চিকিৎসকের দেওয়া সূচি সর্বদা অনুসরণ করুন।'
                    : 'Schedule generated from WHO Essen intradermal protocol. Always confirm with your clinician.'}
                </p>

                {/* AI Symptom Checker */}
                <section className="border-t border-[#172724]/15 pt-5">
                  <SymptomChecker language={language} onFindCare={() => openScreen('care')} />
                </section>
              </>
            )}
          </div>
        )}

        {/* TAB 4: INSIGHTS / তথ্যচিত্র */}
        {screen === 'insights' && (
          <div className="max-w-4xl space-y-6 screen-enter">
            <header className="space-y-2 border-b border-[#172724]/15 pb-4">
              <h1
                ref={heading}
                tabIndex={-1}
                className="text-2xl sm:text-3xl font-bold text-[#172724]"
              >
                {t.insightsHeading}
              </h1>
              <p className="text-sm sm:text-base text-[#172724]/85 max-w-2xl leading-[1.65]">
                {t.insightsIntro}
              </p>
            </header>

            <Suspense fallback={
              <div className="space-y-4 animate-pulse">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-48 rounded-xl bg-[#172724]/8" />
                ))}
              </div>
            }>
              <InsightsCharts language={language} onFindCare={() => openScreen('care')} />
            </Suspense>
          </div>
        )}

        {/* SEPARATE STAFF PORTAL ROUTE (Behind Google Sign-In) */}
        {screen === 'staff' && (
          <StaffPortal language={language} headingRef={heading} />
        )}

        {/* ADMIN DASHBOARD */}
        {screen === 'admin' && (
          <AdminDashboard language={language} headingRef={heading} />
        )}

        <footer className="no-print border-t border-[#172724]/15 pt-4 flex flex-wrap items-center justify-between gap-4 text-sm text-[#172724]/85">
          <div className="flex flex-wrap items-center gap-5">
            <a
              className="min-h-11 inline-flex items-center gap-1.5 underline underline-offset-2 hover:text-[#145B52]"
              href="tel:16263"
            >
              <PhoneIcon className="w-4 h-4 text-[#145B52] shrink-0" />
              <span className="tabular-nums">{t.healthHotline}</span>
            </a>
            <a
              className="min-h-11 inline-flex items-center underline underline-offset-2 hover:text-[#145B52]"
              href="https://www.who.int/news-room/fact-sheets/detail/rabies/"
              target="_blank"
              rel="noreferrer"
            >
              {t.footerWho}
            </a>
            <a
              className="min-h-11 inline-flex items-center underline underline-offset-2 hover:text-[#145B52]"
              href="https://dghs.gov.bd/pages/notices/6922df21dbfbab28ce06dc12"
              target="_blank"
              rel="noreferrer"
            >
              {t.footerDghs}
            </a>
          </div>

          <div className="flex items-center gap-3">
            {showAdminLinks && (
              <>
                <button
                  type="button"
                  onClick={() => openScreen('staff')}
                  className="min-h-11 inline-flex items-center gap-1.5 text-sm font-medium text-[#172724]/80 hover:text-[#145B52] underline-offset-2 hover:underline"
                >
                  <LockIcon className="w-4 h-4 shrink-0" />
                  <span>{t.footerStaff}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openScreen('admin')}
                  className="min-h-11 inline-flex items-center gap-1.5 text-xs font-medium text-[#172724]/50 hover:text-[#145B52] underline-offset-2 hover:underline"
                >
                  <span>📊 Admin</span>
                </button>
              </>
            )}
          </div>
        </footer>
      </main>

      {/* Voice guide — floating, screen-aware */}
      <VoiceGuide language={language} screen={screen as 'action' | 'care' | 'followup' | 'insights' | 'admin'} />
    </div>
  );
}
