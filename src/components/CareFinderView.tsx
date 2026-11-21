import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  DEMO_REFERENCE_DATE,
  DEMO_SHAHBAGH_CENTER,
  DHAKA_LOCALITIES,
} from '../domain/demoData';
import { queryFacilities } from '../domain/directory';
import type {
  Coordinates,
  DirectorySnapshot,
  EvaluatedServiceItem,
  FacilitySearchResult,
  RadiusKm,
  ServiceType,
  StockStatus,
} from '../domain/types';
import { ContactsSection } from './ContactsSection';

interface CareFinderViewProps {
  snapshot: DirectorySnapshot;
  onOpenActionCard: () => void;
}

const SERVICE_FILTER_OPTIONS: { value: ServiceType | 'ALL'; labelBn: string }[] = [
  { value: 'ALL', labelBn: 'সব সেবা' },
  { value: 'ASSESSMENT', labelBn: 'প্রাথমিক মূল্যায়ন' },
  { value: 'VACCINE', labelBn: 'জলাতঙ্ক টিকা' },
  { value: 'IMMUNOGLOBULIN', labelBn: 'ইমিউনোগ্লোবিউলিন (RIG)' },
];

const RADIUS_OPTIONS: RadiusKm[] = [5, 10, 25];

function getServiceLabelBn(type: ServiceType): string {
  switch (type) {
    case 'ASSESSMENT':
      return 'প্রাথমিক মূল্যায়ন';
    case 'VACCINE':
      return 'জলাতঙ্ক টিকা';
    case 'IMMUNOGLOBULIN':
      return 'ইমিউনোগ্লোবিউলিন (RIG)';
  }
}

function getStockLabelBn(item: EvaluatedServiceItem): {
  text: string;
  toneClass: string;
} {
  const status: StockStatus = item.effectiveStockStatus;
  if (item.stockExpired) {
    return {
      text: 'মজুত তথ্য মেয়াদোত্তীর্ণ — অজানা (যাচাই প্রয়োজন)',
      toneClass: 'text-amber-900',
    };
  }
  switch (status) {
    case 'IN_STOCK':
      return {
        text: `মজুত আছে (${item.record.stockEvidence?.updatedAt ?? ''})`,
        toneClass: 'text-teal-800 font-semibold',
      };
    case 'LOW_STOCK':
      return {
        text: `সীমিত মজুত (${item.record.stockEvidence?.updatedAt ?? ''})`,
        toneClass: 'text-amber-900 font-semibold',
      };
    case 'OUT_OF_STOCK':
      return {
        text: `মজুত নেই (${item.record.stockEvidence?.updatedAt ?? ''})`,
        toneClass: 'text-red-800 font-semibold',
      };
    case 'UNKNOWN':
    default:
      return {
        text: 'মজুতের তথ্য অজানা (সেবা সক্ষমতা মানেই বর্তমান মজুত নয়)',
        toneClass: 'text-slate-600',
      };
  }
}

export const CareFinderView: React.FC<CareFinderViewProps> = ({
  snapshot,
  onOpenActionCard,
}) => {
  // Coordinates strictly kept in React memory only (never persisted or logged or sent to Gemini)
  const [userCoordinates, setUserCoordinates] = useState<Coordinates | null>(
    null,
  );
  const [locationLabel, setLocationLabel] = useState<string>(
    'অবস্থান নির্বাচন করা হয়নি (এলাকা অনুযায়ী দেখাচ্ছে)',
  );
  const [gpsState, setGpsState] = useState<
    'IDLE' | 'LOADING' | 'GRANTED' | 'DENIED' | 'LOW_ACCURACY' | 'ERROR'
  >('IDLE');
  const [gpsMessageBn, setGpsMessageBn] = useState<string | null>(null);

  const [manualLocality, setManualLocality] = useState<string>(
    DHAKA_LOCALITIES[0],
  );
  const [helpingAnotherArea, setHelpingAnotherArea] = useState<boolean>(false);
  const [serviceFilter, setServiceFilter] = useState<ServiceType | 'ALL'>(
    'ALL',
  );
  const [radiusKm, setRadiusKm] = useState<RadiusKm>(10);
  const [page, setPage] = useState<number>(1);

  // External map origin sharing preference (explicit user choice, off by default)
  const [shareOriginWithMap, setShareOriginWithMap] = useState<boolean>(false);
  const [demoActionNotice, setDemoActionNotice] = useState<string | null>(null);

  const effectiveCoordinates = helpingAnotherArea ? null : userCoordinates;

  const queryResult = useMemo(() => {
    return queryFacilities(snapshot, {
      serviceFilter,
      radiusKm,
      userCoordinates: effectiveCoordinates,
      manualLocality,
      helpingAnotherArea,
      referenceDate: DEMO_REFERENCE_DATE,
      page,
      pageSize: 4,
    });
  }, [
    snapshot,
    serviceFilter,
    radiusKm,
    effectiveCoordinates,
    manualLocality,
    helpingAnotherArea,
    page,
  ]);

  const handleRequestGps = () => {
    setHelpingAnotherArea(false);
    setDemoActionNotice(null);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsState('ERROR');
      setGpsMessageBn(
        'এই ব্রাউজারে লোকেশন সেবা পাওয়া যাচ্ছে না। অনুগ্রহ করে নিচে থেকে এলাকা বেছে নিন।',
      );
      return;
    }

    setGpsState('LOADING');
    setGpsMessageBn('আপনার অবস্থান নেওয়া হচ্ছে...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: Coordinates = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserCoordinates(coords);
        setPage(1);
        if (pos.coords.accuracy > 1500) {
          setGpsState('LOW_ACCURACY');
          setLocationLabel(
            `আনুমানিক GPS অবস্থান (নির্ভুলতা ~${Math.round(pos.coords.accuracy)} মি.)`,
          );
          setGpsMessageBn(
            'GPS নির্ভুলতা কম (~১.৫ কিমির বেশি)। দূরত্ব কেবল আনুমানিক; চাইলে হাতে এলাকা বেছে নিতে পারেন।',
          );
        } else {
          setGpsState('GRANTED');
          setLocationLabel('বর্তমান GPS অবস্থান (শুধু এই সেশনে মেমোরিতে)');
          setGpsMessageBn(
            'অবস্থান পাওয়া গেছে (সংরক্ষণ বা লগ করা হয়নি)। এখন সরলরেখায় দূরত্ব দেখাচ্ছে।',
          );
        }
      },
      (err) => {
        setUserCoordinates(null);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsState('DENIED');
          setGpsMessageBn(
            'লোকেশন অনুমতি দেওয়া হয়নি। চিন্তা নেই — নিচে এলাকা বেছে নিয়ে বা সহায়তা মোডে সব কেন্দ্র দেখতে পারবেন।',
          );
        } else {
          setGpsState('ERROR');
          setGpsMessageBn(
            'বর্তমান অবস্থান পাওয়া যায়নি। নিচে থেকে এলাকা নির্বাচন করুন অথবা আবার চেষ্টা করুন।',
          );
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 0,
      },
    );
  };

  const handleUseDemoDhakaCenter = () => {
    setHelpingAnotherArea(false);
    setUserCoordinates(DEMO_SHAHBAGH_CENTER);
    setGpsState('GRANTED');
    setLocationLabel('ঢাকা নমুনা কেন্দ্র (শাহবাগ স্থানাঙ্ক - ডেমো)');
    setGpsMessageBn(
      'পরীক্ষার জন্য শাহবাগের নমুনা স্থানাঙ্ক ব্যবহার করা হয়েছে (মেমোরিতে সীমাবদ্ধ)।',
    );
    setPage(1);
  };

  const handleClearCoordinates = () => {
    setUserCoordinates(null);
    setGpsState('IDLE');
    setLocationLabel('অবস্থান নির্বাচন করা হয়নি (এলাকা অনুযায়ী দেখাচ্ছে)');
    setGpsMessageBn(null);
    setPage(1);
  };

  const handleToggleHelpingOther = (checked: boolean) => {
    setHelpingAnotherArea(checked);
    if (checked) {
      setUserCoordinates(null);
      setGpsState('IDLE');
      setLocationLabel('অন্য এলাকার জন্য খোঁজা হচ্ছে (দূরত্ব অনুমান করা হয়নি)');
      setGpsMessageBn(
        'অন্য এলাকার কারও জন্য খুঁজলে আপনার GPS দূরত্ব ব্যবহার করা হয় না; প্রশাসনিক এলাকা অনুযায়ী তালিকা দেখানো হয়।',
      );
    } else {
      setLocationLabel('অবস্থান নির্বাচন করা হয়নি (এলাকা অনুযায়ী দেখাচ্ছে)');
      setGpsMessageBn(null);
    }
    setPage(1);
  };

  const renderFacilityCard = (
    item: FacilitySearchResult,
    isReconfirmation = false,
  ) => {
    const { facility, distanceKm, allPublishedServices } = item;
    const mapsUrl = (() => {
      const dest = `${facility.coordinates.lat},${facility.coordinates.lng}`;
      if (shareOriginWithMap && effectiveCoordinates) {
        const orig = `${effectiveCoordinates.lat},${effectiveCoordinates.lng}`;
        return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(orig)}&destination=${encodeURIComponent(dest)}`;
      }
      return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
    })();

    return (
      <article
        key={facility.id}
        data-testid={
          isReconfirmation
            ? `reconfirm-card-${facility.id}`
            : `facility-card-${facility.id}`
        }
        className={`rounded-2xl border p-4 sm:p-5 space-y-4 bg-white ${
          isReconfirmation ? 'border-amber-300 bg-amber-50/20' : 'border-slate-200'
        }`}
      >
        {/* Header & Distance */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span>{facility.locality}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">DGHS কোড: {facility.dghsCode}</span>
              {facility.isDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-amber-900">
                    ডেমো কেন্দ্র (কাল্পনিক)
                  </span>
                </>
              )}
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
              {facility.localizedName}
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              {facility.address}
            </p>
          </div>

          <div className="shrink-0 sm:text-right">
            {distanceKm !== null ? (
              <div className="inline-block sm:block rounded-xl bg-teal-50 border border-teal-200 px-3 py-1.5">
                <p className="text-sm font-bold text-teal-900 tabular-nums">
                  প্রায় {distanceKm.toFixed(1)} কিমি
                </p>
                <p className="text-[11px] text-teal-800">
                  সরলরেখায় দূরত্ব (হিসাবকৃত)
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                এলাকা অনুযায়ী তালিকা (দূরত্ব অনুমান করা হয়নি)
              </p>
            )}
          </div>
        </div>

        {/* Separately Verified Services */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-700">
            আলাদাভাবে যাচাইকৃত সেবাসমূহ:
          </p>
          <div className="grid grid-cols-1 gap-2">
            {allPublishedServices.map((srv) => {
              const stockInfo = getStockLabelBn(srv);
              return (
                <div
                  key={srv.record.id}
                  className={`rounded-xl border p-3 text-xs space-y-1 ${
                    srv.isExpired
                      ? 'border-amber-300 bg-amber-50/50'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-sm text-slate-900">
                      {getServiceLabelBn(srv.record.serviceType)}
                    </span>
                    <span
                      className={
                        srv.isExpired
                          ? 'font-semibold text-amber-900'
                          : 'font-semibold text-teal-800'
                      }
                    >
                      {srv.isExpired
                        ? 'মেয়াদোত্তীর্ণ — পুনরায় যাচাই প্রয়োজন'
                        : 'যাচাইকৃত'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      সময়:{' '}
                      {srv.record.documentedHours === 'UNKNOWN'
                        ? 'অজানা (নথিভুক্ত নেই)'
                        : srv.record.documentedHours}
                    </span>
                    <span>যাচাই: {srv.record.verificationDate}</span>
                    <span>পরবর্তী পর্যালোচনা: {srv.record.reviewDueDate}</span>
                  </div>

                  <p className={`text-xs ${stockInfo.toneClass}`}>
                    মজুত অবস্থা: {stockInfo.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Contact & Optional Directions Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs sm:text-sm">
          <div className="text-slate-700 tabular-nums">
            <span className="font-medium">জনসাধারণের ফোন: </span>
            <span>{facility.publicPhone}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {facility.isDemo ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setDemoActionNotice(
                      `ডেমো সুরক্ষা: "${facility.localizedName}" একটি কাল্পনিক ডেমো কার্ড। আসল নম্বরে ডায়াল (${facility.publicPhone}) বা ম্যাপ রাউটিং নিষ্ক্রিয় রাখা হয়েছে।`,
                    )
                  }
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>কল নিষ্ক্রিয় (ডেমো)</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDemoActionNotice(
                      `ডেমো সুরক্ষা: "${facility.localizedName}"-এর কাল্পনিক ঠিকানায় বাইরের ম্যাপ নির্দেশনা খোলা হয়নি।`,
                    )
                  }
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>দিকনির্দেশনা নিষ্ক্রিয় (ডেমো)</span>
                </button>
              </>
            ) : (
              <>
                <a
                  href={`tel:${facility.publicPhone}`}
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-teal-700 text-teal-900 bg-white hover:bg-teal-50 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>কল করুন</span>
                </a>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>ম্যাপে দিকনির্দেশনা (বাইরের অ্যাপ)</span>
                </a>
              </>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6" data-testid="care-finder-view">
      {/* Action Card Always Accessible Banner */}
      <div className="rounded-2xl border border-red-200 bg-red-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-red-950 font-semibold">
          <AlertCircle className="w-5 h-5 text-red-700 shrink-0" aria-hidden="true" />
          <span>কামড় বা আঁচড় লাগলে আগে ১৫ মিনিট সাবান-পানিতে ধোয়ার কার্ড দেখুন</span>
        </div>
        <button
          type="button"
          onClick={onOpenActionCard}
          data-testid="care-to-action-card"
          className="min-h-[44px] px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-bold whitespace-nowrap"
        >
          তাৎক্ষণিক করণীয় কার্ড
        </button>
      </div>

      {/* Location & Filter Controls */}
      <section
        aria-label="অবস্থান ও সেবা ফিল্টার"
        className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-6 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            কাছের চিকিৎসাকেন্দ্র খুঁজুন
          </h1>
          <span className="text-xs text-slate-600">{snapshot.coverageDescription}</span>
        </div>

        {/* Explicit Tap Location Controls */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>{locationLabel}</span>
            </span>
            {userCoordinates && (
              <button
                type="button"
                onClick={handleClearCoordinates}
                className="min-h-[44px] px-3 text-xs font-semibold text-slate-700 underline"
              >
                অবস্থান সরান
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleRequestGps}
              disabled={gpsState === 'LOADING'}
              data-testid="request-gps-btn"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {gpsState === 'LOADING'
                  ? 'অবস্থান নেওয়া হচ্ছে...'
                  : 'আমার বর্তমান অবস্থান ব্যবহার করুন (GPS)'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleUseDemoDhakaCenter}
              data-testid="use-demo-center-btn"
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <RefreshCw className="w-4 h-4 shrink-0 text-teal-700" aria-hidden="true" />
              <span>শাহবাগ নমুনা কেন্দ্র দিয়ে দূরত্ব দেখুন</span>
            </button>
          </div>

          {/* Helping someone in another area toggle */}
          <label className="flex items-start gap-3 pt-1 cursor-pointer min-h-[44px]">
            <input
              type="checkbox"
              checked={helpingAnotherArea}
              onChange={(e) => handleToggleHelpingOther(e.target.checked)}
              className="mt-1 w-5 h-5 accent-teal-700 rounded shrink-0"
            />
            <span className="text-sm text-slate-800 leading-snug flex items-center gap-1.5">
              <Users className="w-4 h-4 text-teal-700 shrink-0" aria-hidden="true" />
              <span>
                অন্য এলাকার কারও জন্য খুঁজছেন? (GPS ছাড়াই নির্বাচিত এলাকার কেন্দ্র দেখুন)
              </span>
            </span>
          </label>

          {gpsMessageBn && (
            <div
              role="status"
              aria-live="polite"
              data-testid="gps-status-banner"
              className={`rounded-xl border p-3 text-xs sm:text-sm ${
                gpsState === 'DENIED' ||
                gpsState === 'LOW_ACCURACY' ||
                gpsState === 'ERROR'
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : 'border-teal-200 bg-teal-50 text-teal-900'
              }`}
            >
              {gpsMessageBn}
            </div>
          )}
        </div>

        {/* Manual District/Locality Selector & Radius */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="locality-select"
              className="block text-sm font-bold text-slate-900"
            >
              জেলা / এলাকা বেছে নিন (হাতে নির্বাচন)
            </label>
            <select
              id="locality-select"
              value={manualLocality}
              onChange={(e) => {
                setManualLocality(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
            >
              {DHAKA_LOCALITIES.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-bold text-slate-900">
              দূরত্ব সীমা (GPS সক্রিয় থাকলে প্রযোজ্য)
            </span>
            <div
              role="group"
              aria-label="দূরত্ব সীমা নির্বাচন"
              className="grid grid-cols-3 gap-2"
            >
              {RADIUS_OPTIONS.map((km) => (
                <button
                  key={km}
                  type="button"
                  onClick={() => {
                    setRadiusKm(km);
                    setPage(1);
                  }}
                  aria-pressed={radiusKm === km}
                  data-testid={`radius-btn-${km}`}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-sm font-semibold border transition-colors tabular-nums ${
                    radiusKm === km
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {km} কিমি
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Service Filter Tabs (Applied BEFORE distance sorting) */}
        <div className="space-y-1.5">
          <span className="block text-sm font-bold text-slate-900">
            প্রয়োজনীয় সেবা অনুযায়ী ফিল্টার
          </span>
          <div
            role="group"
            aria-label="সেবার ধরন ফিল্টার"
            className="flex flex-wrap gap-2"
          >
            {SERVICE_FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setServiceFilter(opt.value);
                  setPage(1);
                }}
                aria-pressed={serviceFilter === opt.value}
                data-testid={`service-filter-${opt.value}`}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
                  serviceFilter === opt.value
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {opt.labelBn}
              </button>
            ))}
          </div>
        </div>

        {/* Optional map origin sharing consent */}
        <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={shareOriginWithMap}
            onChange={(e) => setShareOriginWithMap(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-teal-700 rounded shrink-0"
          />
          <span>
            ম্যাপ দিকনির্দেশনা খোলার সময় আমার বর্তমান অবস্থান ম্যাপ প্রদানকারীর সাথে শেয়ার করুন (ঐচ্ছিক; বন্ধ থাকলে শুধু গন্তব্য পাঠানো হবে)
          </span>
        </label>
      </section>

      {demoActionNotice && (
        <div
          role="status"
          aria-live="polite"
          data-testid="demo-action-blocked-notice"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex items-start justify-between gap-3"
        >
          <span>{demoActionNotice}</span>
          <button
            type="button"
            onClick={() => setDemoActionNotice(null)}
            className="min-h-[44px] px-3 text-xs font-bold underline shrink-0"
          >
            ঠিক আছে
          </button>
        </div>
      )}

      {/* Verified Results Summary */}
      <section aria-label="যাচাইকৃত চিকিৎসাকেন্দ্রের তালিকা" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">
            যাচাইকৃত কেন্দ্র:{' '}
            <span className="tabular-nums" data-testid="verified-count">
              {queryResult.totalVerifiedCount}টি
            </span>
          </h2>
          <span className="text-xs text-slate-600">
            {queryResult.mode === 'DISTANCE'
              ? `দূরত্ব সীমা: ${radiusKm} কিমি · মানচিত্র ছাড়াই সম্পূর্ণ তালিকা`
              : 'এলাকা অনুযায়ী বিন্যস্ত · কোনো অনুমানকৃত দূরত্ব দেখানো হয়নি'}
          </span>
        </div>

        {queryResult.totalVerifiedCount === 0 ? (
          <div
            data-testid="empty-directory-state"
            className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">
                  এই ফিল্টার বা সীমানার মধ্যে কোনো যাচাইকৃত কেন্দ্র পাওয়া যায়নি
                </h3>
                <p className="text-sm text-slate-700 leading-relaxed">
                  বর্তমান ডিরেক্টরির আওতা সীমিত (ঢাকা শহরের নমুনা/প্রকাশিত এলাকা)। দূরত্ব বাড়িয়ে ২৫ কিমি করুন, এলাকা “সব এলাকা (ঢাকা)” নির্বাচন করুন, অথবা সরাসরি স্বাস্থ্য পরামর্শ হেল্পলাইনে যোগাযোগ করুন।
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {radiusKm < 25 && (
                <button
                  type="button"
                  onClick={() => {
                    setRadiusKm(25);
                    setPage(1);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
                >
                  ২৫ কিমি পর্যন্ত বিস্তৃত করুন
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setManualLocality(DHAKA_LOCALITIES[0]);
                  setServiceFilter('ALL');
                  setPage(1);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold"
              >
                সব এলাকা ও সব সেবা দেখুন
              </button>
            </div>
          </div>
        ) : queryResult.mode === 'DISTANCE' ? (
          <div className="space-y-4">
            {queryResult.verifiedItems.map((item) => renderFacilityCard(item, false))}
          </div>
        ) : (
          <div className="space-y-6">
            {queryResult.localityGroups.map((group) => (
              <div key={group.locality} className="space-y-3">
                <h3 className="text-sm font-bold text-teal-900 border-b border-slate-200 pb-1.5">
                  এলাকা: {group.locality}
                </h3>
                <div className="space-y-4">
                  {group.items.map((item) => renderFacilityCard(item, false))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {queryResult.totalPages > 1 && (
          <nav
            aria-label="চিকিৎসাকেন্দ্র তালিকা পৃষ্ঠা"
            className="flex flex-wrap items-center justify-between gap-3 pt-2"
          >
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={queryResult.currentPage <= 1}
              data-testid="pagination-prev"
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>পূর্ববর্তী</span>
            </button>

            <div className="flex items-center gap-1.5">
              {Array.from({ length: queryResult.totalPages }, (_, i) => i + 1).map(
                (pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    aria-current={
                      queryResult.currentPage === pNum ? 'page' : undefined
                    }
                    className={`min-h-[44px] min-w-[44px] rounded-xl text-sm font-bold tabular-nums border ${
                      queryResult.currentPage === pNum
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {pNum}
                  </button>
                ),
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                setPage((p) => Math.min(queryResult.totalPages, p + 1))
              }
              disabled={queryResult.currentPage >= queryResult.totalPages}
              data-testid="pagination-next"
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <span>পরবর্তী</span>
              <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </nav>
        )}
      </section>

      {/* Separate Reconfirmation List for Stale / Expired Services */}
      {queryResult.reconfirmationItems.length > 0 && (
        <section
          aria-label="পুনরায় যাচাই প্রয়োজন এমন কেন্দ্র"
          data-testid="reconfirmation-section"
          className="rounded-3xl border border-amber-300 bg-amber-50/40 p-4 sm:p-6 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-amber-950 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-800 shrink-0" aria-hidden="true" />
              <span>
                পুনরায় যাচাই প্রয়োজন (যাচাইকৃত সংখ্যায় গণনা করা হয়নি:{' '}
                <span className="tabular-nums">
                  {queryResult.reconfirmationItems.length}টি
                </span>
                )
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-amber-950/90 leading-relaxed">
              নিচের কেন্দ্রগুলোর সেবার তথ্য নির্ধারিত পর্যালোচনা তারিখের চেয়ে পুরনো হয়ে গেছে। যাওয়ার আগে ফোনে বা স্বাস্থ্য পরামর্শ হেল্পলাইনে নিশ্চিত হয়ে নিন।
            </p>
          </div>
          <div className="space-y-4">
            {queryResult.reconfirmationItems.map((item) =>
              renderFacilityCard(item, true),
            )}
          </div>
        </section>
      )}

      {/* Distinct Health Advice & Emergency Contacts */}
      <ContactsSection contacts={snapshot.approvedContactInfo} />
    </div>
  );
};
