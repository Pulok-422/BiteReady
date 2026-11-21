import type { Language } from '../i18n/translations.ts';
import type {
  DirectoryFacilityRecord,
  ModerationReportRecord,
} from './verifiedDirectory.ts';

export type ModerationReason = ModerationReportRecord['reason'];

export const MODERATION_REASONS: readonly ModerationReason[] = [
  'CLOSED',
  'REDIRECTED',
  'UNREACHABLE_PHONE',
  'INCORRECT_ENTRANCE',
  'STOCK_MISMATCH',
  'OTHER',
] as const;

export interface OfficialDirectionsResult {
  url: string;
  usedEntrancePin: boolean;
  destinationLat: number;
  destinationLng: number;
}

/**
 * Builds an official Google Maps Directions URL (`api=1`).
 * Never appends user GPS or starting pin coordinates so patient location stays private.
 * Prefers verified patient entrance coordinates when available.
 */
export function buildOfficialFacilityDirectionsUrl(
  facility: Pick<
    DirectoryFacilityRecord,
    'generalLat' | 'generalLng' | 'arrivalDetails'
  >,
): OfficialDirectionsResult {
  const hasVerifiedEntrance =
    typeof facility.arrivalDetails.entranceLat === 'number' &&
    Number.isFinite(facility.arrivalDetails.entranceLat) &&
    typeof facility.arrivalDetails.entranceLng === 'number' &&
    Number.isFinite(facility.arrivalDetails.entranceLng);

  const destinationLat = hasVerifiedEntrance
    ? (facility.arrivalDetails.entranceLat as number)
    : facility.generalLat;
  const destinationLng = hasVerifiedEntrance
    ? (facility.arrivalDetails.entranceLng as number)
    : facility.generalLng;

  const params = new URLSearchParams({
    api: '1',
    destination: `${destinationLat},${destinationLng}`,
  });

  return {
    url: `https://www.google.com/maps/dir/?${params.toString()}`,
    usedEntrancePin: hasVerifiedEntrance,
    destinationLat,
    destinationLng,
  };
}

/**
 * Generates a private facility share URL containing only tab, district, and facility ID.
 * Explicitly excludes user GPS, area selection, dropped pin, or clinical notes.
 */
export function buildPrivateFacilityShareUrl(
  baseOriginAndPath: string,
  facility: Pick<DirectoryFacilityRecord, 'id' | 'district'>,
): string {
  const cleanBase = baseOriginAndPath.split('?')[0].split('#')[0];
  const params = new URLSearchParams();
  params.set('tab', 'care');
  const dist = facility.district.toLowerCase();
  if (dist === 'dhaka' || dist === 'chattogram') {
    params.set('district', dist);
  }
  params.set('facility', facility.id);
  return `${cleanBase}?${params.toString()}`;
}

export function buildPrivateFacilityShareText(
  facility: Pick<
    DirectoryFacilityRecord,
    'id' | 'name' | 'address' | 'district' | 'publicPhone' | 'clinicPhone' | 'arrivalDetails'
  >,
  language: Language,
  shareUrl: string,
): { title: string; text: string; url: string } {
  const phone = facility.clinicPhone || facility.publicPhone;
  const counterLine = facility.arrivalDetails.clinicCounterName
    ? language === 'bn'
      ? `\nকাউন্টার: ${facility.arrivalDetails.clinicCounterName}`
      : `\nCounter: ${facility.arrivalDetails.clinicCounterName}`
    : '';
  const title = facility.name[language];
  const text =
    language === 'bn'
      ? `${facility.name.bn}\n${facility.address.bn}\nফোন: ${phone}${counterLine}\nযাচাইকৃত তথ্য (BiteReady): ${shareUrl}`
      : `${facility.name.en}\n${facility.address.en}\nPhone: ${phone}${counterLine}\nVerified details (BiteReady): ${shareUrl}`;

  return { title, text, url: shareUrl };
}

export interface ValidatedModerationSubmission {
  ok: boolean;
  error?: string;
  facilityId: string;
  reason: ModerationReason;
  note: string;
}

export function validatePublicModerationPayload(input: {
  facilityId: string;
  reason: unknown;
  note: string;
}): ValidatedModerationSubmission {
  const cleanId = input.facilityId.trim();
  if (!/^[a-zA-Z0-9_-]{2,128}$/.test(cleanId)) {
    return {
      ok: false,
      error: 'Invalid facility identifier.',
      facilityId: cleanId,
      reason: 'OTHER',
      note: '',
    };
  }

  const reason = MODERATION_REASONS.includes(input.reason as ModerationReason)
    ? (input.reason as ModerationReason)
    : 'OTHER';

  const cleanNote = input.note.replace(/\s+/g, ' ').trim().slice(0, 400);

  return {
    ok: true,
    facilityId: cleanId,
    reason,
    note: cleanNote,
  };
}

export function isGoogleMapsQuotaError(error: unknown): boolean {
  const msg =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'object' && error !== null
        ? JSON.stringify(error)
        : String(error ?? '');
  return /OverQuotaMapError|QuotaExceededError|OVER_QUERY_LIMIT|RESOURCE_EXHAUSTED|\b429\b/i.test(
    msg,
  );
}
