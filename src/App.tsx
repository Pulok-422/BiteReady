import { useEffect, useRef, useState } from 'react';
import facilities from './domain/facilities.json';
import { VoiceNavigation } from './VoiceNavigation';
import { useOnlineStatus } from './hooks/useOnlineStatus';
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
  ListIcon,
  LockIcon,
  MapIcon,
  MapPinIcon,
  PhoneIcon,
  PrinterIcon,
  ShieldIcon,
} from './components/Icons';
import { InteractiveCoordinatePreview } from './components/InteractiveCoordinatePreview';

interface FacilityItem {
  id: string;
  name: Record<Language, string>;
  address: Record<Language, string>;
  service: Record<Language, string>;
  lat: number;
  lng: number;
  phone: string;
  identitySource: string;
  serviceSource: string;
  sourcesCheckedOn: string;
  district: string;
}

interface FollowUpDraft {
  facilityName: string;
  visitDate: string;
  note: string;
}

const FOLLOWUP_STORAGE_KEY = 'biteready-followup-v1';

const SOURCE_FACILITIES: FacilityItem[] = facilities.map((f, index) => ({
  ...f,
  id: `fac-${index + 1}`,
}));

function kmBetween(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function buildDirectionsUrl(lat: number, lng: number): string {
  const params = new URLSearchParams({
    api: '1',
    destination: `${lat},${lng}`,
  });
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    try {
      return localStorage.getItem('biteready-language') === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });
  const [screen, setScreen] = useState<Screen>('action');
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [district, setDistrict] = useState<'all' | 'dhaka' | 'chattogram'>('all');
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(
    SOURCE_FACILITIES[0]?.id ?? null,
  );
  const [mobileFullMap, setMobileFullMap] = useState(false);
  const [quizAnswer, setQuizAnswer] = useState<'correct' | 'retry'>();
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
  const [followUpFacility, setFollowUpFacility] = useState(
    savedFollowUp?.facilityName ?? '',
  );
  const [followUpDate, setFollowUpDate] = useState(
    savedFollowUp?.visitDate ?? '',
  );
  const [followUpNote, setFollowUpNote] = useState(savedFollowUp?.note ?? '');

  const heading = useRef<HTMLHeadingElement>(null);
  const online = useOnlineStatus();
  const t = UI_COPY[language];

  useEffect(() => {
    document.documentElement.lang = language;
    const pageTitle =
      screen === 'action' ? t.actionHeading : screen === 'care' ? t.careHeading : screen === 'followup' ? t.followupHeading : screen === 'prevention' ? t.preventionHeading : t.staffHeading;
    document.title = `BiteReady — ${pageTitle}`;
    try {
      localStorage.setItem('biteready-language', language);
    } catch {
      /* optional preference */
    }
  }, [language, screen, t]);

  function openScreen(next: Screen) {
    setScreen(next);
    setMobileFullMap(false);
    requestAnimationFrame(() => heading.current?.focus());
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

  function saveFollowUp(event: React.FormEvent) {
    event.preventDefault();
    if (!followUpFacility.trim() || !followUpDate) return;
    const next: FollowUpDraft = {
      facilityName: followUpFacility.trim(),
      visitDate: followUpDate,
      note: followUpNote.trim(),
    };
    setSavedFollowUp(next);
    try {
      localStorage.setItem(FOLLOWUP_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* optional device storage */
    }
  }

  function clearFollowUp() {
    setSavedFollowUp(null);
    setFollowUpFacility('');
    setFollowUpDate('');
    setFollowUpNote('');
    try {
      localStorage.removeItem(FOLLOWUP_STORAGE_KEY);
    } catch {
      /* optional device storage */
    }
  }

  const results = SOURCE_FACILITIES.filter(
    (facility) => district === 'all' || facility.district === district,
  )
    .map((facility) => ({
      facility,
      distance: position ? kmBetween(position, facility) : undefined,
    }))
    .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));

  const effectiveSelectedId = results.some(
    (r) => r.facility.id === selectedFacilityId,
  )
    ? selectedFacilityId
    : (results[0]?.facility.id ?? null);

  return (
    <div className="min-h-screen bg-[#F7F5EF] text-[#172724]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[#145B52] focus:px-4 focus:py-2 focus:text-white"
      >
        {t.skipToMain}
      </a>

      {/* Compact BiteReady header + বাংলা / English toggle */}
      <header className="no-print border-b border-[#172724]/12 bg-[#FFFFFF]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              className="min-h-11 inline-flex items-center text-xl font-bold tracking-tight text-[#145B52]"
              onClick={() => openScreen('action')}
            >
              {t.brand}
            </button>
          </div>

          <div
            role="group"
            aria-label={t.languageGroupLabel}
            className="inline-flex rounded-lg border border-[#172724]/20 bg-[#F7F5EF] p-0.5"
          >
            <button
              type="button"
              lang="bn"
              aria-pressed={language === 'bn'}
              onClick={() => setLanguage('bn')}
              className={`min-h-11 rounded-md px-3.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                language === 'bn'
                  ? 'bg-[#145B52] text-white'
                  : 'text-[#172724] hover:bg-[#172724]/5'
              }`}
            >
              বাংলা
            </button>
            <button
              type="button"
              lang="en"
              aria-pressed={language === 'en'}
              onClick={() => setLanguage('en')}
              className={`min-h-11 rounded-md px-3.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                language === 'en'
                  ? 'bg-[#145B52] text-white'
                  : 'text-[#172724] hover:bg-[#172724]/5'
              }`}
            >
              English
            </button>
          </div>

          <nav
            aria-label={t.mainNavLabel}
            className="w-full lg:w-auto flex flex-wrap items-center gap-1.5 border-t border-[#172724]/10 pt-2 lg:border-t-0 lg:pt-0"
          >
            {(Object.keys(t.nav) as Array<keyof typeof t.nav>).map((key) => {
              const active = screen === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => openScreen(key)}
                  className={`min-h-11 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#145B52] text-white'
                      : 'text-[#172724] hover:bg-[#172724]/8'
                  }`}
                >
                  {t.nav[key]}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8"
      >
        {!online && (
          <p
            role="status"
            className="rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-3 text-sm font-medium text-[#92400E]"
          >
            {t.offlineBanner}
          </p>
        )}

        {/* HOMEPAGE / IMMEDIATE ACTION (Strict mobile order) */}
        {screen === 'action' && (
          <div className="max-w-3xl space-y-6">
            {/* 2. Clear immediate-action heading */}
            <section className="space-y-2">
              <h1
                ref={heading}
                tabIndex={-1}
                className="text-2xl sm:text-4xl font-bold tracking-tight text-[#172724]"
              >
                {t.actionHeading}
              </h1>
              <p className="text-base text-[#172724]/85">
                {t.actionSubheading}
              </p>
            </section>

            {/* 3. Approved immediate-action content visible without onboarding */}
            <section className="rounded-xl border border-[#172724]/15 bg-white divide-y divide-[#172724]/10">
              {t.actionSteps.map((step) => (
                <div key={step.title} className="p-4 sm:p-5 space-y-1.5">
                  <h2 className="text-lg font-bold text-[#145B52]">
                    {step.title}
                  </h2>
                  <p className="text-base text-[#172724]/90 leading-[1.65]">
                    {step.detail}
                  </p>
                </div>
              ))}
              <div className="px-4 py-3 sm:px-5 bg-[#F2EFE6]/60 text-xs text-[#172724]/80 space-y-1">
                <p>
                  <span className="font-semibold">{t.clinicalMetaLabel}:</span>{' '}
                  {CLINICAL_GUIDANCE_META.immediateAction.sourceLabel[language]}
                </p>
                <p className="tabular-nums">
                  {t.versionLabel}:{' '}
                  {CLINICAL_GUIDANCE_META.immediateAction.version} ·{' '}
                  {
                    CLINICAL_GUIDANCE_META.immediateAction.reviewerStatus[
                      language
                    ]
                  }
                </p>
              </div>
            </section>

            {/* 4. Prominent "চিকিৎসাকেন্দ্র খুঁজুন" primary CTA */}
            <div className="no-print flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => openScreen('care')}
                className="min-h-12 w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#145B52] px-6 py-3 text-base font-bold text-white hover:bg-[#0F463F] transition-colors"
              >
                <MapPinIcon className="w-5 h-5 shrink-0" />
                <span>{t.primaryCareCta}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-11 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-[#172724]/25 bg-white px-4 py-2.5 text-sm font-semibold text-[#172724] hover:bg-[#F2EFE6]"
              >
                <PrinterIcon className="w-4 h-4 shrink-0" />
                <span>{t.printGuidance}</span>
              </button>
            </div>

            {/* 5. Quieter "আমার পরবর্তী ভিজিট" entry + urgent calling */}
            <section className="no-print border-t border-[#172724]/15 pt-5 space-y-3">
              <h2 className="text-sm font-bold text-[#172724]/80">
                {t.secondaryEntryHeading}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => openScreen('followup')}
                  className="min-h-11 flex items-start gap-3 rounded-xl border border-[#172724]/15 bg-white p-4 text-left hover:bg-[#F2EFE6]/60 transition-colors"
                >
                  <CalendarIcon className="w-5 h-5 text-[#145B52] shrink-0 mt-0.5" />
                  <span className="space-y-0.5">
                    <span className="block font-bold text-[#172724]">
                      {t.nextVisitCta}
                    </span>
                    <span className="block text-xs text-[#172724]/75">
                      {t.nextVisitHint}
                    </span>
                  </span>
                </button>

                <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 space-y-2">
                  <a
                    href="tel:999"
                    className="min-h-11 inline-flex items-center gap-2 text-sm font-bold text-[#991B1B] underline-offset-2 hover:underline"
                  >
                    <AlertIcon className="w-5 h-5 shrink-0" />
                    <span>{t.emergencyLink}</span>
                  </a>
                  <a
                    href="tel:16263"
                    className="min-h-11 flex items-center gap-2 text-sm font-semibold text-[#172724] underline-offset-2 hover:underline"
                  >
                    <PhoneIcon className="w-4 h-4 text-[#145B52] shrink-0" />
                    <span>{t.healthHotline}</span>
                  </a>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* FIND CARE SCREEN */}
        {screen === 'care' && (
          <div className="space-y-5">
            <div className="space-y-2 max-w-3xl">
              <h1
                ref={heading}
                tabIndex={-1}
                className="text-2xl sm:text-3xl font-bold text-[#172724]"
              >
                {t.careHeading}
              </h1>
              <p className="rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E] leading-[1.6]">
                {t.coverageNotice}
              </p>
            </div>

            {/* Origin & filter controls */}
            <section className="rounded-xl border border-[#172724]/15 bg-white p-4 sm:p-5 space-y-3">
              <div className="space-y-1">
                <h2 className="text-base font-bold text-[#172724]">
                  {t.originHeading}
                </h2>
                <p className="text-sm text-[#172724]/80">{t.originHelper}</p>
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1 text-sm font-semibold text-[#172724]">
                  <span>{t.districtLabel}</span>
                  <select
                    className="min-h-11 rounded-lg border border-[#172724]/25 bg-[#F7F5EF] px-3 py-2 text-sm font-medium text-[#172724]"
                    value={district}
                    onChange={(event) =>
                      setDistrict(
                        event.target.value as 'all' | 'dhaka' | 'chattogram',
                      )
                    }
                  >
                    <option value="all">{t.allDistricts}</option>
                    <option value="dhaka">{t.dhakaOnly}</option>
                    <option value="chattogram">{t.chattogramOnly}</option>
                  </select>
                </label>

                <button
                  type="button"
                  onClick={locate}
                  disabled={locating}
                  className="min-h-11 inline-flex items-center gap-2 rounded-lg border border-[#145B52] bg-white px-4 py-2 text-sm font-semibold text-[#145B52] hover:bg-[#145B52]/8 disabled:opacity-50"
                >
                  <CrosshairIcon className="w-4 h-4 shrink-0" />
                  <span>{locating ? t.locating : t.useMyLocation}</span>
                </button>

                {/* Mobile full-map / list switcher preserving selection */}
                <button
                  type="button"
                  onClick={() => setMobileFullMap((v) => !v)}
                  className="lg:hidden min-h-11 inline-flex items-center gap-2 rounded-lg border border-[#172724]/25 bg-[#F7F5EF] px-4 py-2 text-sm font-semibold text-[#172724]"
                >
                  {mobileFullMap ? (
                    <>
                      <ListIcon className="w-4 h-4 shrink-0" />
                      <span>{t.backToList}</span>
                    </>
                  ) : (
                    <>
                      <MapIcon className="w-4 h-4 shrink-0" />
                      <span>{t.viewFullMap}</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs text-[#172724]/75">{t.locationPrivacy}</p>
              {locationError && (
                <p role="status" className="text-sm font-medium text-[#92400E]">
                  {t.locationUnavailable}
                </p>
              )}
            </section>

            {/* List BEFORE map on mobile; List BESIDE map on desktop */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div
                className={`lg:col-span-7 space-y-4 ${
                  mobileFullMap ? 'hidden lg:block' : 'block'
                }`}
              >
                <h2 className="text-sm font-bold text-[#172724]/80">
                  {t.listBeforeMapLabel} ({results.length})
                </h2>

                {results.length === 0 ? (
                  <p className="rounded-xl border border-[#172724]/15 bg-white p-5 text-sm text-[#172724]">
                    {t.emptyResults}
                  </p>
                ) : (
                  results.map(({ facility, distance }, index) => {
                    const isSelected = effectiveSelectedId === facility.id;
                    return (
                      <article
                        key={facility.id}
                        className={`rounded-xl border bg-white p-4 sm:p-5 space-y-3 transition-colors ${
                          isSelected
                            ? 'border-[#145B52] ring-1 ring-[#145B52]/30'
                            : 'border-[#172724]/15'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <button
                              type="button"
                              onClick={() => setSelectedFacilityId(facility.id)}
                              className="text-left group"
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
                        </div>

                        <p className="text-sm text-[#172724]">
                          <span className="font-semibold">
                            {t.documentedServiceLabel}:
                          </span>{' '}
                          {facility.service[language]}
                        </p>

                        {distance !== undefined && (
                          <p className="text-sm font-medium text-[#145B52] tabular-nums">
                            {new Intl.NumberFormat(language, {
                              maximumFractionDigits: 1,
                            }).format(distance)}{' '}
                            {t.distanceUnit} · {t.straightLineLabel}
                          </p>
                        )}

                        <div className="rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] p-3 text-sm text-[#92400E] space-y-0.5">
                          <p className="font-bold">
                            {t.availabilityUnconfirmedTitle}
                          </p>
                          <p className="text-xs leading-relaxed">
                            {t.availabilityUnconfirmedBody}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <a
                            href={`tel:${facility.phone}`}
                            className="min-h-11 inline-flex items-center gap-2 rounded-lg bg-[#145B52] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F463F]"
                          >
                            <PhoneIcon className="w-4 h-4 shrink-0" />
                            <span>
                              {t.callButton} ·{' '}
                              <span className="tabular-nums">
                                {facility.phone}
                              </span>
                            </span>
                          </a>

                          {online ? (
                            <a
                              href={buildDirectionsUrl(
                                facility.lat,
                                facility.lng,
                              )}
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
                        </div>

                        <details className="border-t border-[#172724]/10 pt-2.5 text-sm">
                          <summary className="min-h-11 inline-flex items-center cursor-pointer font-semibold text-[#172724]">
                            {t.sourcesSummary}
                          </summary>
                          <ul className="mt-1.5 space-y-1 text-xs">
                            <li>
                              <a
                                className="underline text-[#145B52]"
                                href={facility.identitySource}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {t.registrySource}
                              </a>
                            </li>
                            <li>
                              <a
                                className="underline text-[#145B52]"
                                href={facility.serviceSource}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {t.serviceSource}
                              </a>
                            </li>
                          </ul>
                          <p className="mt-1.5 text-xs text-[#172724]/75 tabular-nums">
                            {t.checkedOnLabel}:{' '}
                            <time dateTime={facility.sourcesCheckedOn}>
                              {facility.sourcesCheckedOn}
                            </time>
                          </p>
                        </details>
                      </article>
                    );
                  })
                )}
              </div>

              <div
                className={`lg:col-span-5 lg:sticky lg:top-4 ${
                  mobileFullMap ? 'block' : 'block'
                }`}
              >
                <InteractiveCoordinatePreview
                  language={language}
                  facilities={results.map((r) => r.facility)}
                  selectedId={effectiveSelectedId}
                  origin={position}
                  onSelectFacility={(id) => setSelectedFacilityId(id)}
                />
              </div>
            </div>
          </div>
        )}

        {/* MY NEXT VISIT (FOLLOW-UP ON DEVICE) */}
        {screen === 'followup' && (
          <div className="max-w-2xl space-y-5">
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

            {savedFollowUp ? (
              <section className="rounded-xl border border-[#145B52]/30 bg-white p-5 space-y-3">
                <h2 className="text-base font-bold text-[#145B52] flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5 shrink-0" />
                  <span>{t.followupSavedTitle}</span>
                </h2>
                <p className="font-bold text-lg text-[#172724]">
                  {savedFollowUp.facilityName}
                </p>
                <p className="text-sm font-semibold tabular-nums text-[#172724]">
                  {savedFollowUp.visitDate}
                </p>
                {savedFollowUp.note && (
                  <p className="text-sm text-[#172724]/85">
                    {savedFollowUp.note}
                  </p>
                )}
                <button
                  type="button"
                  onClick={clearFollowUp}
                  className="min-h-11 rounded-lg border border-[#991B1B]/40 px-4 py-2 text-sm font-semibold text-[#991B1B] hover:bg-[#FEF2F2]"
                >
                  {t.followupClear}
                </button>
              </section>
            ) : (
              <p className="rounded-xl border border-[#172724]/15 bg-white p-4 text-sm text-[#172724]/75">
                {t.followupEmpty}
              </p>
            )}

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

              <button
                type="submit"
                className="min-h-11 rounded-lg bg-[#145B52] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F463F]"
              >
                {t.followupSave}
              </button>
              <p className="text-xs text-[#172724]/75">
                {t.followupDevicePrivacy}
              </p>
            </form>
          </div>
        )}

        {/* PREVENTION SCREEN */}
        {screen === 'prevention' && (
          <div className="max-w-3xl space-y-5">
            <h1
              ref={heading}
              tabIndex={-1}
              className="text-2xl sm:text-3xl font-bold text-[#172724]"
            >
              {t.preventionHeading}
            </h1>
            <section className="rounded-xl border border-[#172724]/15 bg-white p-5 space-y-4">
              <p className="text-base text-[#172724] leading-[1.65]">
                {t.preventionIntro}
              </p>
              <fieldset className="space-y-3 border-t border-[#172724]/10 pt-4">
                <legend className="font-bold text-[#172724]">
                  {t.quizLegend}
                </legend>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    aria-pressed={quizAnswer === 'retry'}
                    onClick={() => setQuizAnswer('retry')}
                    className={`min-h-11 rounded-lg border px-4 py-2 text-sm font-semibold text-left ${
                      quizAnswer === 'retry'
                        ? 'border-[#92400E] bg-[#FFFBEB] text-[#92400E]'
                        : 'border-[#172724]/25 bg-[#F7F5EF] text-[#172724]'
                    }`}
                  >
                    {t.quizWait}
                  </button>
                  <button
                    type="button"
                    aria-pressed={quizAnswer === 'correct'}
                    onClick={() => setQuizAnswer('correct')}
                    className={`min-h-11 rounded-lg border px-4 py-2 text-sm font-semibold text-left ${
                      quizAnswer === 'correct'
                        ? 'border-[#145B52] bg-[#145B52] text-white'
                        : 'border-[#172724]/25 bg-[#F7F5EF] text-[#172724]'
                    }`}
                  >
                    {t.quizSeek}
                  </button>
                </div>
                {quizAnswer && (
                  <p
                    role="status"
                    className={`rounded-lg p-3 text-sm font-medium ${
                      quizAnswer === 'correct'
                        ? 'bg-[#F2EFE6] text-[#145B52]'
                        : 'bg-[#FFFBEB] text-[#92400E]'
                    }`}
                  >
                    {quizAnswer === 'correct' ? t.quizCorrect : t.quizRetry}
                  </p>
                )}
              </fieldset>

              <p className="text-xs text-[#172724]/75 border-t border-[#172724]/10 pt-3">
                {CLINICAL_GUIDANCE_META.prevention.sourceLabel[language]} ·{' '}
                {CLINICAL_GUIDANCE_META.prevention.version} ·{' '}
                {CLINICAL_GUIDANCE_META.prevention.reviewerStatus[language]}
              </p>
            </section>
          </div>
        )}

        {/* STAFF PORTAL (COMPACT TABLE SHELL FOR STAGE 1 -> AUTH/FIRESTORE IN STAGE 2) */}
        {screen === 'staff' && (
          <div className="space-y-4">
            <div className="space-y-1.5 max-w-3xl">
              <h1
                ref={heading}
                tabIndex={-1}
                className="text-2xl sm:text-3xl font-bold text-[#172724] flex items-center gap-2"
              >
                <ShieldIcon className="w-6 h-6 text-[#145B52] shrink-0" />
                <span>{t.staffHeading}</span>
              </h1>
              <p className="text-sm text-[#172724]/85">{t.staffIntro}</p>
              <p className="rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] px-3.5 py-2.5 text-xs sm:text-sm text-[#92400E]">
                {t.staffAuthNotice}
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#172724]/15 bg-white">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#172724]/15 bg-[#F2EFE6]/70 text-xs font-bold text-[#172724]">
                    <th className="px-3.5 py-2.5">{t.tableColFacility}</th>
                    <th className="px-3.5 py-2.5">{t.tableColService}</th>
                    <th className="px-3.5 py-2.5">{t.tableColAvailability}</th>
                    <th className="px-3.5 py-2.5">{t.tableColChecked}</th>
                    <th className="px-3.5 py-2.5">{t.tableColState}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#172724]/10">
                  {SOURCE_FACILITIES.map((facility) => (
                    <tr key={facility.id} className="hover:bg-[#F7F5EF]/60">
                      <td className="px-3.5 py-2.5 align-top">
                        <div className="font-semibold text-[#172724]">
                          {facility.name[language]}
                        </div>
                        <div className="text-xs text-[#172724]/75">
                          {facility.district === 'dhaka'
                            ? t.dhakaOnly
                            : t.chattogramOnly}{' '}
                          ·{' '}
                          <span className="tabular-nums">{facility.phone}</span>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 align-top text-xs text-[#172724]/90">
                        {facility.service[language]}
                      </td>
                      <td className="px-3.5 py-2.5 align-top text-xs font-medium text-[#92400E]">
                        {t.availabilityUnconfirmedTitle}
                      </td>
                      <td className="px-3.5 py-2.5 align-top text-xs tabular-nums text-[#172724]/80 whitespace-nowrap">
                        {facility.sourcesCheckedOn}
                      </td>
                      <td className="px-3.5 py-2.5 align-top text-xs font-semibold text-[#145B52] whitespace-nowrap">
                        {t.statePublished}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="no-print max-w-3xl">
          <VoiceNavigation
            language={language}
            online={online}
            onOpen={openScreen}
          />
        </div>

        <footer className="no-print border-t border-[#172724]/15 pt-5 flex flex-wrap items-center justify-between gap-4 text-sm text-[#172724]/85">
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
          </div>

          <button
            type="button"
            onClick={() => openScreen('staff')}
            className="min-h-11 inline-flex items-center gap-1.5 text-sm font-medium text-[#172724]/80 hover:text-[#145B52] underline-offset-2 hover:underline"
          >
            <LockIcon className="w-4 h-4 shrink-0" />
            <span>{t.footerStaff}</span>
          </button>
        </footer>
      </main>
    </div>
  );
}
