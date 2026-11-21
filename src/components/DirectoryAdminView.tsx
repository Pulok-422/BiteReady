import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileCheck2,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import {
  importFacilitiesFromCsv,
  importServicesFromCsv,
  inspectCsvHeaders,
} from '../domain/csvImport';
import {
  DEMO_APPROVED_CONTACTS,
  DEMO_REFERENCE_DATE,
} from '../domain/demoData';
import {
  buildPublicSnapshot,
  validateReleaseReadiness,
} from '../domain/directory';
import type {
  CsvInspectionResult,
  DirectorySnapshot,
  FacilityCsvImportResult,
  PrivateFacilityRecord,
  ReviewedContentPack,
  ServiceCsvImportResult,
  ServiceRecord,
} from '../domain/types';

interface DirectoryAdminViewProps {
  activeSnapshot: DirectorySnapshot;
  contentPack: ReviewedContentPack;
  onPublishPrivateSnapshot: (snapshot: DirectorySnapshot) => void;
  onResetToDemo: () => void;
  onBackHome: () => void;
}

const SAMPLE_VALID_FACILITIES_CSV = `id,dghs_code,localized_name,locality,address,lat,lng,public_phone,identity_source,hospital_type,internal_notes
dhaka-cand-01,001105,ঢাকা মেডিকেল কলেজ হাসপাতাল (নমুনা আমদানি),শাহবাগ ও নিউমার্কেট,"সেক্রেটারিয়েট রোড, শাহবাগ, ঢাকা-১০০০",23.7258,90.3976,01000-001105,DGHS Facility Registry CSV Candidate,Medical College Hospital,Internal review note: verify OPD hours
dhaka-cand-02,001208,সংক্রামক ব্যাধি হাসপাতাল (নমুনা আমদানি),মহাখালী ও বনানী,"টিবি গেট, মহাখালী, ঢাকা-১২১২",23.7785,90.4059,01000-001208,DGHS Facility Registry CSV Candidate,Specialized Hospital,Internal review note: check RIG stock`;

const SAMPLE_ERROR_FACILITIES_CSV = `id,dghs_code,localized_name,locality,address,lat,lng,public_phone,identity_source,internal_notes
dhaka-err-01,001105,কেন্দ্র ক (বৈধ সারি),শাহবাগ ও নিউমার্কেট,"সড়ক-১, ঢাকা",23.738,90.395,01000-000011,DGHS Registry,OK
dhaka-err-01,001106,ডুপ্লিকেট আইডি কেন্দ্র,মিরপুর,"সড়ক-২, ঢাকা",23.806,90.368,01000-000012,DGHS Registry,Duplicate ID test
dhaka-err-03,001107,অবৈধ স্থানাঙ্ক ও সূত্রহীন কেন্দ্র,উত্তরা,"সেক্টর-৭, ঢাকা",120.5,not-a-lng,01000-000013,,Bad coords + missing source`;

const SAMPLE_VALID_SERVICES_CSV = `id,facility_id,service_type,evidence_source,verification_date,review_due_date,documented_hours,stock_status,stock_updated_at,stock_expires_at,stock_source
srv-cand-01,dhaka-cand-01,ASSESSMENT,DGHS Verification Form #201,2026-11-15,2027-02-15,২৪ ঘণ্টা জরুরি বিভাগ,,,,
srv-cand-02,dhaka-cand-01,VACCINE,DGHS Verification Form #202,2026-11-15,2027-02-15,সকাল ৮টা – দুপুর ২টা,IN_STOCK,2026-11-20,2026-11-27,Facility Pharmacy Register
srv-cand-03,dhaka-cand-02,IMMUNOGLOBULIN,DGHS Verification Form #203,2026-11-16,2027-02-16,সকাল ৯টা – বিকাল ৩টা,LOW_STOCK,2026-11-20,2026-11-25,Cold Chain Log`;

const SAMPLE_ERROR_SERVICES_CSV = `id,facility_id,service_type,evidence_source,verification_date,review_due_date,documented_hours,stock_status,stock_updated_at,stock_expires_at,stock_source
srv-err-01,dhaka-cand-01,VACCINE,DGHS Log #1,2026-11-15,2027-02-15,8am-2pm,,,,
srv-err-02,dhaka-cand-01,VACCINE,DGHS Log #2,2026-11-16,2027-02-16,8am-2pm,,,,
srv-err-03,dhaka-cand-01,ASSESSMENT,,2026-11-20,2026-10-01,24h,IN_STOCK,2026-11-20,2026-11-15,`;

export const DirectoryAdminView: React.FC<DirectoryAdminViewProps> = ({
  activeSnapshot,
  contentPack,
  onPublishPrivateSnapshot,
  onResetToDemo,
  onBackHome,
}) => {
  const [facilityCsv, setFacilityCsv] = useState(SAMPLE_VALID_FACILITIES_CSV);
  const [serviceCsv, setServiceCsv] = useState(SAMPLE_VALID_SERVICES_CSV);
  const [inspection, setInspection] = useState<CsvInspectionResult | null>(null);
  const [facilityResult, setFacilityResult] =
    useState<FacilityCsvImportResult | null>(null);
  const [serviceResult, setServiceResult] =
    useState<ServiceCsvImportResult | null>(null);

  const [privateFacilities, setPrivateFacilities] = useState<
    PrivateFacilityRecord[]
  >([]);
  const [privateServices, setPrivateServices] = useState<ServiceRecord[]>([]);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);

  const releaseCheck = validateReleaseReadiness(
    activeSnapshot,
    contentPack,
    DEMO_REFERENCE_DATE,
  );

  const handleInspectAndImportFacilities = () => {
    const inspected = inspectCsvHeaders(facilityCsv, [
      'id',
      'dghs_code',
      'localized_name',
      'locality',
      'address',
      'lat',
      'lng',
      'identity_source',
    ]);
    setInspection(inspected);
    const res = importFacilitiesFromCsv(facilityCsv);
    setFacilityResult(res);
    setPrivateFacilities(res.validCandidates);
    setPublishNotice(null);
  };

  const handleImportServices = () => {
    const knownIds = new Set(privateFacilities.map((f) => f.id));
    const res = importServicesFromCsv(serviceCsv, knownIds);
    setServiceResult(res);
    setPrivateServices(res.validServices);
    setPublishNotice(null);
  };

  const handleApproveAllAndPublish = () => {
    if (privateFacilities.length === 0) {
      setPublishNotice('প্রথমে বৈধ চিকিৎসাকেন্দ্র প্রার্থী CSV আমদানি করুন।');
      return;
    }
    const approvedFacilities = privateFacilities.map((f) => ({
      ...f,
      publicationState: 'PUBLISHED' as const,
    }));
    const approvedServices = privateServices.map((s) => ({
      ...s,
      publicationState: 'PUBLISHED' as const,
    }));
    const snapshot = buildPublicSnapshot({
      version: `dhaka-reviewed-${DEMO_REFERENCE_DATE}`,
      coverageDescription:
        'পর্যালোচিত ঢাকা ডিরেক্টরি (ব্যক্তিগত আমদানি থেকে অনুমোদিত জনসাধারণের স্ন্যাপশট)',
      generatedDate: DEMO_REFERENCE_DATE,
      contentDate: DEMO_REFERENCE_DATE,
      isDemoSnapshot: false,
      approvedContactInfo: DEMO_APPROVED_CONTACTS,
      privateFacilities: approvedFacilities,
      privateServices: approvedServices,
    });
    onPublishPrivateSnapshot(snapshot);
    setPublishNotice(
      `পাবলিক স্ন্যাপশট তৈরি হয়েছে (${snapshot.facilities.length}টি কেন্দ্র, ${snapshot.services.length}টি সেবা; অভ্যন্তরীণ নোট ও খসড়া বাদ দেওয়া হয়েছে)।`,
    );
  };

  return (
    <div className="space-y-6" data-testid="directory-admin-view">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>হোমে ফিরুন</span>
        </button>

        {!activeSnapshot.isDemoSnapshot && (
          <button
            type="button"
            onClick={onResetToDemo}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold"
          >
            ডেমো ডিরেক্টরিতে ফিরে যান
          </button>
        )}
      </div>

      {/* Live Release Validation Gate */}
      <section
        aria-label="লাইভ প্রকাশ যাচাই"
        data-testid="release-gate-box"
        className={`rounded-3xl border p-5 sm:p-6 space-y-3 ${
          releaseCheck.ready
            ? 'border-teal-300 bg-teal-50/60'
            : 'border-red-300 bg-red-50/50'
        }`}
      >
        <div className="flex items-center gap-2 font-extrabold text-base sm:text-lg text-slate-900">
          <ShieldAlert className="w-5 h-5 text-red-700 shrink-0" aria-hidden="true" />
          <span>
            লাইভ রিলিজ গেট যাচাই:{' '}
            {releaseCheck.ready
              ? 'প্রকাশের জন্য প্রস্তুত'
              : 'প্রকাশ বন্ধ রাখা হয়েছে (সতর্কতা পাওয়া গেছে)'}
          </span>
        </div>

        {!releaseCheck.ready && (
          <ul className="space-y-1.5 text-xs sm:text-sm text-red-950 list-disc pl-5">
            {releaseCheck.blockingReasons.map((reason, idx) => (
              <li key={idx}>{reason}</li>
            ))}
          </ul>
        )}
      </section>

      {/* Step 1: Private Facility Identity Candidate Import */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="space-y-1">
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
            ১. ঢাকা চিকিৎসাকেন্দ্র CSV আমদানি (শুধু পরিচয় প্রার্থী — DRAFT)
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            ম্যাপিংয়ের আগে হেডার পরীক্ষা করা হয়। হাসপাতালের ধরন, বেড বা জিওকোডিং থেকে কোনো সেবা অনুমান করা হয় না।
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFacilityCsv(SAMPLE_VALID_FACILITIES_CSV)}
            className="min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold"
          >
            বৈধ নমুনা CSV লোড করুন
          </button>
          <button
            type="button"
            onClick={() => setFacilityCsv(SAMPLE_ERROR_FACILITIES_CSV)}
            data-testid="load-error-facility-csv-btn"
            className="min-h-[44px] px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-950"
          >
            ত্রুটিযুক্ত নমুনা CSV লোড করুন
          </button>
        </div>

        <textarea
          value={facilityCsv}
          onChange={(e) => setFacilityCsv(e.target.value)}
          rows={5}
          aria-label="চিকিৎসাকেন্দ্র CSV ডেটা"
          className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs text-slate-900"
        />

        <button
          type="button"
          onClick={handleInspectAndImportFacilities}
          data-testid="run-facility-import-btn"
          className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold inline-flex items-center gap-2"
        >
          <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>হেডার পরীক্ষা ও পরিচয় প্রার্থী আমদানি করুন</span>
        </button>

        {inspection && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
            <p className="font-bold text-slate-900">
              শনাক্তকৃত হেডার: {inspection.headers.join(', ')}
            </p>
            <p className="text-slate-600">
              অনুপস্থিত আবশ্যিক কলাম:{' '}
              {inspection.detectedColumns.missingSuggested.length === 0
                ? 'নেই (সব আবশ্যিক কলাম পাওয়া গেছে)'
                : inspection.detectedColumns.missingSuggested.join(', ')}
            </p>
          </div>
        )}

        {facilityResult && (
          <div className="space-y-2 text-xs sm:text-sm" data-testid="facility-import-summary">
            <p className="font-bold text-teal-900">
              বৈধ পরিচয় প্রার্থী (DRAFT): {facilityResult.validCandidates.length}টি
            </p>
            {facilityResult.errors.length > 0 && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-3 space-y-1 text-red-950">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>সারি-ভিত্তিক ত্রুটি ({facilityResult.errors.length}টি):</span>
                </p>
                <ul className="list-disc pl-5 space-y-0.5 text-xs">
                  {facilityResult.errors.map((err, i) => (
                    <li key={i}>{err.message}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Step 2: Service Evidence Import */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-extrabold text-slate-900">
            ২. আলাদা সেবার প্রমাণ CSV আমদানি ও তারিখ যাচাই
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            ডুপ্লিকেট সেবা রেকর্ড, প্রমাণ সূত্রহীন সারি বা অসামঞ্জস্যপূর্ণ তারিখ স্বয়ংক্রিয়ভাবে বাতিল হয়।
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setServiceCsv(SAMPLE_VALID_SERVICES_CSV)}
            className="min-h-[44px] px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold"
          >
            বৈধ সেবা নমুনা লোড করুন
          </button>
          <button
            type="button"
            onClick={() => setServiceCsv(SAMPLE_ERROR_SERVICES_CSV)}
            className="min-h-[44px] px-3 py-1.5 rounded-xl border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-950"
          >
            ত্রুটিযুক্ত সেবা নমুনা লোড করুন
          </button>
        </div>

        <textarea
          value={serviceCsv}
          onChange={(e) => setServiceCsv(e.target.value)}
          rows={5}
          aria-label="সেবা প্রমাণ CSV ডেটা"
          className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs text-slate-900"
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleImportServices}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-teal-700 bg-teal-50 hover:bg-teal-100 text-teal-900 text-sm font-bold inline-flex items-center gap-2"
          >
            <FileCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>সেবা প্রমাণ যাচাই করুন</span>
          </button>

          <button
            type="button"
            onClick={handleApproveAllAndPublish}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>অনুমোদন ও পাবলিক-অনলি স্ন্যাপশট তৈরি করুন</span>
          </button>
        </div>

        {serviceResult && (
          <div className="space-y-2 text-xs sm:text-sm">
            <p className="font-bold text-teal-900">
              বৈধ সেবা রেকর্ড: {serviceResult.validServices.length}টি
            </p>
            {serviceResult.errors.length > 0 && (
              <div className="rounded-xl border border-red-300 bg-red-50 p-3 space-y-1 text-red-950">
                <p className="font-bold">সেবা ত্রুটি ({serviceResult.errors.length}টি):</p>
                <ul className="list-disc pl-5 space-y-0.5 text-xs">
                  {serviceResult.errors.map((err, i) => (
                    <li key={i}>{err.message}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {publishNotice && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-teal-300 bg-teal-50 p-3 text-xs sm:text-sm text-teal-950"
          >
            {publishNotice}
          </div>
        )}
      </section>
    </div>
  );
};
