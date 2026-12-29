export type StaffRole = 'editor' | 'publisher' | 'admin';

export type DirectoryPublicationState = 'DRAFT' | 'IN_REVIEW' | 'PUBLISHED';

export type FacilityServiceKey = 'assessment' | 'vaccination' | 'rig';

export type CapabilityStatus = 'DOCUMENTED' | 'NOT_PROVIDED' | 'UNKNOWN';

export type AvailabilityStatus =
  | 'AVAILABLE'
  | 'LIMITED'
  | 'UNAVAILABLE'
  | 'UNKNOWN';

export type EffectiveAvailabilityDisplay =
  | 'AVAILABLE'
  | 'LIMITED'
  | 'CONFIRMED_UNAVAILABLE'
  | 'CALL_TO_CONFIRM';

export interface BilingualText {
  bn: string;
  en: string;
}

export interface CapabilityClaim {
  status: CapabilityStatus;
  evidenceSource: string;
  reviewer: string;
  verifiedAt: string; // YYYY-MM-DD
  reviewDueDate: string; // YYYY-MM-DD
  notes: string;
}

export interface ServiceAvailabilityItem {
  status: AvailabilityStatus;
  source: string;
  checkedAt: string; // YYYY-MM-DD
  expiresAt: string; // YYYY-MM-DD
  hoursText: string;
}

export interface FacilityArrivalDetails {
  entranceLat: number | null;
  entranceLng: number | null;
  entranceSource: string;
  entranceCheckedAt: string;
  clinicCounterName: string;
  landmark: string;
  afterHoursInstructions: string;
}

export interface DirectoryFacilityRecord {
  id: string;
  dghsCode: string;
  name: BilingualText;
  locality: BilingualText;
  address: BilingualText;
  district: string;
  upazila: string;
  generalLat: number;
  generalLng: number;
  publicPhone: string;
  clinicPhone: string;
  registryUrl: string;
  capabilities: Record<FacilityServiceKey, CapabilityClaim>;
  availability: Record<FacilityServiceKey, ServiceAvailabilityItem>;
  arrivalDetails: FacilityArrivalDetails;
  publicationState: DirectoryPublicationState;
  version: number;
  updatedAt: string;
  updatedByUid: string;
  updatedByEmail: string;
  publishedAt?: string;
  publishedByEmail?: string;
}

export interface RawSourceFacilityJson {
  name: BilingualText;
  address: BilingualText;
  service: BilingualText;
  lat: number;
  lng: number;
  phone: string;
  identitySource: string;
  serviceSource: string;
  sourcesCheckedOn: string;
  district: string;
  stockAlert?: boolean;
  stockAlertNote?: BilingualText | null;
}

export interface ModerationReportRecord {
  id: string;
  facilityId: string;
  reason:
    | 'CLOSED'
    | 'REDIRECTED'
    | 'UNREACHABLE_PHONE'
    | 'INCORRECT_ENTRANCE'
    | 'STOCK_MISMATCH'
    | 'OTHER';
  note: string;
  status: 'OPEN' | 'VERIFIED_NO_CHANGE' | 'CORRECTED' | 'CLOSED';
  resolutionNote?: string;
  createdAt: string;
  closedAt?: string;
  closedByUid?: string;
}

export type AuditActionType =
  | 'SAVE_DRAFT'
  | 'SUBMIT_REVIEW'
  | 'PUBLISH'
  | 'PUBLISH_FAILED'
  | 'IMPORT_PREVIEW'
  | 'ROLE_CHANGE'
  | 'SEED';

export interface WorkflowAuditEntry {
  id: string;
  facilityId: string;
  action: AuditActionType;
  actorUid: string;
  actorEmail: string;
  actorRole: StaffRole;
  summary: string;
  timestamp: string;
}

export interface RecheckQueueItem {
  facilityId: string;
  facilityName: BilingualText;
  district: string;
  soleAreaOption: boolean;
  priorityScore: number;
  reasons: string[];
  overdueServices: FacilityServiceKey[];
  unconfirmedAvailability: FacilityServiceKey[];
}

export type ImportIssueSeverity = 'ERROR' | 'WARNING';

export interface ImportIssue {
  rowNumber: number;
  code:
    | 'MISSING_ID'
    | 'DUPLICATE_ID'
    | 'MISSING_DGHS_CODE'
    | 'DUPLICATE_DGHS_CODE'
    | 'AMBIGUOUS_NAME_MATCH'
    | 'INVALID_COORDINATES'
    | 'OUTSIDE_BANGLADESH'
    | 'MISSING_REGISTRY_EVIDENCE'
    | 'MISSING_REQUIRED_TEXT';
  severity: ImportIssueSeverity;
  message: string;
}

export interface DirectoryImportPreviewResult {
  totalRows: number;
  validCandidates: DirectoryFacilityRecord[];
  issues: ImportIssue[];
  blockingErrorCount: number;
  warningCount: number;
}

export interface PublishAttemptResult {
  ok: boolean;
  errorCode?: 'UNAUTHORIZED_ROLE' | 'UNAUTHORIZED_PUBLISH' | 'VALIDATION_FAILED';
  errors: string[];
  record?: DirectoryFacilityRecord;
  publishedPreserved: boolean;
}

export function createEmptyCapabilityClaim(): CapabilityClaim {
  return {
    status: 'UNKNOWN',
    evidenceSource: '',
    reviewer: '',
    verifiedAt: '',
    reviewDueDate: '',
    notes: '',
  };
}

export function createEmptyAvailabilityItem(): ServiceAvailabilityItem {
  return {
    status: 'UNKNOWN',
    source: '',
    checkedAt: '',
    expiresAt: '',
    hoursText: '',
  };
}

export function createEmptyArrivalDetails(): FacilityArrivalDetails {
  return {
    entranceLat: null,
    entranceLng: null,
    entranceSource: '',
    entranceCheckedAt: '',
    clinicCounterName: '',
    landmark: '',
    afterHoursInstructions: '',
  };
}

export function isIsoDateString(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const parsed = new Date(`${val}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === val;
}

export function extractDghsFacilityCode(registryUrl: string, fallback: string): string {
  const match = registryUrl.match(/\/facilities\/([^/?#]+)/);
  return match?.[1] ? match[1].trim() : fallback;
}

export function evaluateAvailabilityStatus(
  item: ServiceAvailabilityItem,
  referenceDate: string,
): {
  effectiveStatus: EffectiveAvailabilityDisplay;
  isExpired: boolean;
  reason: 'CONFIRMED' | 'EXPIRED' | 'UNKNOWN' | 'CONFIRMED_STOCKOUT';
} {
  if (item.status === 'UNKNOWN') {
    return {
      effectiveStatus: 'CALL_TO_CONFIRM',
      isExpired: false,
      reason: 'UNKNOWN',
    };
  }

  const refDay = referenceDate.slice(0, 10);
  const expDay = item.expiresAt.slice(0, 10);
  if (!expDay || !isIsoDateString(expDay) || expDay < refDay) {
    return {
      effectiveStatus: 'CALL_TO_CONFIRM',
      isExpired: true,
      reason: 'EXPIRED',
    };
  }

  if (item.status === 'UNAVAILABLE') {
    return {
      effectiveStatus: 'CONFIRMED_UNAVAILABLE',
      isExpired: false,
      reason: 'CONFIRMED_STOCKOUT',
    };
  }

  if (item.status === 'LIMITED') {
    return {
      effectiveStatus: 'LIMITED',
      isExpired: false,
      reason: 'CONFIRMED',
    };
  }

  return {
    effectiveStatus: 'AVAILABLE',
    isExpired: false,
    reason: 'CONFIRMED',
  };
}

export function validatePublishReadinessForRecord(
  record: DirectoryFacilityRecord,
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!/^[a-zA-Z0-9_-]{2,128}$/.test(record.id)) {
    errors.push('Facility ID must be 2–128 URL-safe characters.');
  }
  if (!record.dghsCode.trim()) {
    errors.push('DGHS facility code is required.');
  }
  if (!record.name.bn.trim() || !record.name.en.trim()) {
    errors.push('Both Bangla and English facility names are required.');
  }
  if (!record.address.bn.trim() || !record.address.en.trim()) {
    errors.push('Both Bangla and English addresses are required.');
  }
  if (!record.district.trim()) {
    errors.push('District is required.');
  }
  if (
    !Number.isFinite(record.generalLat) ||
    !Number.isFinite(record.generalLng) ||
    record.generalLat < -90 ||
    record.generalLat > 90 ||
    record.generalLng < -180 ||
    record.generalLng > 180
  ) {
    errors.push('Valid WGS84 general facility coordinates are required.');
  }
  if (!record.publicPhone.trim() || record.publicPhone.trim().length < 3) {
    errors.push('Verified public phone number is required.');
  }
  if (!/^https?:\/\/\S+$/.test(record.registryUrl.trim())) {
    errors.push('Facility identity registry URL (http or https) is required.');
  }

  const serviceKeys: FacilityServiceKey[] = ['assessment', 'vaccination', 'rig'];
  for (const key of serviceKeys) {
    const claim = record.capabilities[key];
    if (claim.status === 'DOCUMENTED' || claim.status === 'NOT_PROVIDED') {
      if (!claim.evidenceSource.trim()) {
        errors.push(`Service "${key}" requires an evidence source before publishing.`);
      }
      if (!claim.reviewer.trim()) {
        errors.push(`Service "${key}" requires a named reviewer before publishing.`);
      }
      if (!isIsoDateString(claim.verifiedAt)) {
        errors.push(`Service "${key}" requires a valid verification date (YYYY-MM-DD).`);
      }
      if (!isIsoDateString(claim.reviewDueDate)) {
        errors.push(`Service "${key}" requires a valid review due date (YYYY-MM-DD).`);
      } else if (
        isIsoDateString(claim.verifiedAt) &&
        claim.reviewDueDate < claim.verifiedAt
      ) {
        errors.push(
          `Service "${key}" review due date cannot be earlier than verification date.`,
        );
      }
    }
  }

  const hasAtLeastOneDocumented = serviceKeys.some(
    (key) => record.capabilities[key].status === 'DOCUMENTED',
  );
  if (!hasAtLeastOneDocumented) {
    errors.push(
      'At least one documented service claim with evidence is required to publish to the public care finder.',
    );
  }

  if (
    (record.arrivalDetails.entranceLat !== null &&
      record.arrivalDetails.entranceLng === null) ||
    (record.arrivalDetails.entranceLat === null &&
      record.arrivalDetails.entranceLng !== null)
  ) {
    errors.push('Patient entrance coordinates must include both latitude and longitude.');
  }
  if (
    record.arrivalDetails.entranceLat !== null &&
    record.arrivalDetails.entranceLng !== null
  ) {
    if (
      !Number.isFinite(record.arrivalDetails.entranceLat) ||
      !Number.isFinite(record.arrivalDetails.entranceLng) ||
      record.arrivalDetails.entranceLat < -90 ||
      record.arrivalDetails.entranceLat > 90 ||
      record.arrivalDetails.entranceLng < -180 ||
      record.arrivalDetails.entranceLng > 180
    ) {
      errors.push('Patient entrance coordinates are invalid.');
    }
    if (!record.arrivalDetails.entranceSource.trim()) {
      errors.push('Verified patient entrance requires a verification source.');
    }
  }

  return { valid: errors.length === 0, errors };
}

export function sanitizeRecordForFirestore(
  record: DirectoryFacilityRecord,
): DirectoryFacilityRecord {
  const clip = (val: string, max: number) => val.trim().slice(0, max);
  const cleanClaim = (claim: CapabilityClaim): CapabilityClaim => ({
    status: claim.status,
    evidenceSource: clip(claim.evidenceSource, 512),
    reviewer: clip(claim.reviewer, 128),
    verifiedAt: clip(claim.verifiedAt, 32),
    reviewDueDate: clip(claim.reviewDueDate, 32),
    notes: clip(claim.notes, 400),
  });
  const cleanAvailability = (
    item: ServiceAvailabilityItem,
  ): ServiceAvailabilityItem => ({
    status: item.status,
    source: clip(item.source, 400),
    checkedAt: clip(item.checkedAt, 32),
    expiresAt: clip(item.expiresAt, 32),
    hoursText: clip(item.hoursText, 120),
  });

  return {
    ...record,
    id: clip(record.id, 128),
    dghsCode: clip(record.dghsCode, 32),
    name: {
      bn: clip(record.name.bn, 200),
      en: clip(record.name.en, 200),
    },
    locality: {
      bn: clip(record.locality.bn, 200),
      en: clip(record.locality.en, 200),
    },
    address: {
      bn: clip(record.address.bn, 300),
      en: clip(record.address.en, 300),
    },
    district: clip(record.district.toLowerCase(), 64),
    upazila: clip(record.upazila, 64),
    publicPhone: clip(record.publicPhone, 32),
    clinicPhone: clip(record.clinicPhone, 32),
    registryUrl: clip(record.registryUrl, 512),
    capabilities: {
      assessment: cleanClaim(record.capabilities.assessment),
      vaccination: cleanClaim(record.capabilities.vaccination),
      rig: cleanClaim(record.capabilities.rig),
    },
    availability: {
      assessment: cleanAvailability(record.availability.assessment),
      vaccination: cleanAvailability(record.availability.vaccination),
      rig: cleanAvailability(record.availability.rig),
    },
    arrivalDetails: {
      entranceLat: record.arrivalDetails.entranceLat,
      entranceLng: record.arrivalDetails.entranceLng,
      entranceSource: clip(record.arrivalDetails.entranceSource, 400),
      entranceCheckedAt: clip(record.arrivalDetails.entranceCheckedAt, 32),
      clinicCounterName: clip(record.arrivalDetails.clinicCounterName, 200),
      landmark: clip(record.arrivalDetails.landmark, 200),
      afterHoursInstructions: clip(
        record.arrivalDetails.afterHoursInstructions,
        300,
      ),
    },
    updatedByUid: clip(record.updatedByUid, 128),
    updatedByEmail: clip(record.updatedByEmail, 256),
  };
}

export function buildSeedFacilitiesFromSource(
  rawFacilities: RawSourceFacilityJson[],
  actorUid = 'system-seed',
  actorEmail = 'seed@biteready.local',
): DirectoryFacilityRecord[] {
  return rawFacilities.map((raw, idx) => {
    const dghsCode = extractDghsFacilityCode(raw.identitySource, `seed-${idx + 1}`);
    const id = `fac-dghs-${dghsCode}`;
    const addressPartsEn = raw.address.en.split(',').map((s) => s.trim());
    const addressPartsBn = raw.address.bn.split(',').map((s) => s.trim());
    const localityEn = addressPartsEn[0] ?? raw.address.en;
    const localityBn = addressPartsBn[0] ?? raw.address.bn;
    const isShortageReportOnly = raw.serviceSource.includes('shortage');
    const hasStockAlert = raw.stockAlert === true;

    const vaccinationClaim: CapabilityClaim = {
      status: 'DOCUMENTED',
      evidenceSource: raw.serviceSource,
      reviewer: 'BiteReady evidence baseline (pending clinical sign-off)',
      verifiedAt: raw.sourcesCheckedOn,
      reviewDueDate: '2027-02-21',
      notes: raw.service.en,
    };

    const assessmentClaim: CapabilityClaim = isShortageReportOnly
      ? createEmptyCapabilityClaim()
      : {
          status: 'DOCUMENTED',
          evidenceSource: raw.serviceSource,
          reviewer: 'BiteReady evidence baseline (pending clinical sign-off)',
          verifiedAt: raw.sourcesCheckedOn,
          reviewDueDate: '2027-02-21',
          notes:
            'Identified as a rabies prevention/referral centre in the cited DGHS/research source.',
        };

    return sanitizeRecordForFirestore({
      id,
      dghsCode,
      name: raw.name,
      locality: { bn: localityBn, en: localityEn },
      address: raw.address,
      district: raw.district.toLowerCase(),
      upazila: addressPartsEn[1] ?? '',
      generalLat: raw.lat,
      generalLng: raw.lng,
      publicPhone: raw.phone,
      clinicPhone: '', // Explicitly unknown until verified
      registryUrl: raw.identitySource,
      capabilities: {
        assessment: assessmentClaim,
        vaccination: vaccinationClaim,
        rig: createEmptyCapabilityClaim(), // Strictly UNKNOWN unless separately evidenced
      },
      availability: {
        assessment: createEmptyAvailabilityItem(),
        vaccination: hasStockAlert ? {
          status: 'UNAVAILABLE' as AvailabilityStatus,
          source: raw.serviceSource,
          checkedAt: raw.sourcesCheckedOn,
          expiresAt: '2027-06-01',
          hoursText: raw.stockAlertNote?.en ?? 'Stock shortage reported — call before travelling',
        } : createEmptyAvailabilityItem(),
        rig: createEmptyAvailabilityItem(),
      },
      arrivalDetails: createEmptyArrivalDetails(),
      publicationState: 'PUBLISHED',
      version: 1,
      updatedAt: `${raw.sourcesCheckedOn}T00:00:00Z`,
      updatedByUid: actorUid,
      updatedByEmail: actorEmail,
      publishedAt: `${raw.sourcesCheckedOn}T00:00:00Z`,
      publishedByEmail: actorEmail,
    });
  });
}

export class InMemoryDirectoryWorkflowStore {
  public drafts = new Map<string, DirectoryFacilityRecord>();
  public published = new Map<string, DirectoryFacilityRecord>();
  public auditLogs: WorkflowAuditEntry[] = [];
  private roles = new Map<string, StaffRole>();

  constructor(
    initialRoles: Array<{ uid: string; role: StaffRole }> = [],
    initialPublished: DirectoryFacilityRecord[] = [],
  ) {
    for (const r of initialRoles) {
      this.roles.set(r.uid, r.role);
    }
    for (const rec of initialPublished) {
      const cloned = structuredClone(rec);
      this.drafts.set(rec.id, cloned);
      if (rec.publicationState === 'PUBLISHED') {
        this.published.set(rec.id, structuredClone(cloned));
      }
    }
  }

  public getRole(uid: string): StaffRole | null {
    return this.roles.get(uid) ?? null;
  }

  public saveDraft(
    actor: { uid: string; email: string },
    draft: DirectoryFacilityRecord,
    submitForReview = false,
    nowIso = '2026-11-21T12:00:00Z',
  ): PublishAttemptResult {
    const role = this.getRole(actor.uid);
    if (!role) {
      return {
        ok: false,
        errorCode: 'UNAUTHORIZED_ROLE',
        errors: ['User has no authorized staff role.'],
        publishedPreserved: true,
      };
    }

    const nextState: DirectoryPublicationState = submitForReview
      ? 'IN_REVIEW'
      : 'DRAFT';
    const existingDraft = this.drafts.get(draft.id);
    const saved = sanitizeRecordForFirestore({
      ...draft,
      publicationState: nextState,
      version: (existingDraft?.version ?? 0) + 1,
      updatedAt: nowIso,
      updatedByUid: actor.uid,
      updatedByEmail: actor.email,
    });
    this.drafts.set(saved.id, saved);
    this.auditLogs.push({
      id: `audit-${this.auditLogs.length + 1}`,
      facilityId: saved.id,
      action: submitForReview ? 'SUBMIT_REVIEW' : 'SAVE_DRAFT',
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: role,
      summary: `${submitForReview ? 'Submitted for review' : 'Saved draft'} v${saved.version}`,
      timestamp: nowIso,
    });

    return {
      ok: true,
      errors: [],
      record: saved,
      publishedPreserved: true,
    };
  }

  public publishFacility(
    actor: { uid: string; email: string },
    facilityId: string,
    nowIso = '2026-11-21T12:00:00Z',
  ): PublishAttemptResult {
    const role = this.getRole(actor.uid);
    if (!role) {
      return {
        ok: false,
        errorCode: 'UNAUTHORIZED_ROLE',
        errors: ['User has no authorized staff role.'],
        publishedPreserved: true,
      };
    }

    if (role !== 'publisher' && role !== 'admin') {
      this.auditLogs.push({
        id: `audit-${this.auditLogs.length + 1}`,
        facilityId,
        action: 'PUBLISH_FAILED',
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: role,
        summary: 'Blocked publish attempt by editor role',
        timestamp: nowIso,
      });
      return {
        ok: false,
        errorCode: 'UNAUTHORIZED_PUBLISH',
        errors: ['Only publisher or admin roles can publish facility records.'],
        publishedPreserved: true,
      };
    }

    const candidate = this.drafts.get(facilityId);
    if (!candidate) {
      this.auditLogs.push({
        id: `audit-${this.auditLogs.length + 1}`,
        facilityId,
        action: 'PUBLISH_FAILED',
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: role,
        summary: 'Publish failed: draft record not found',
        timestamp: nowIso,
      });
      return {
        ok: false,
        errorCode: 'VALIDATION_FAILED',
        errors: ['Draft record not found.'],
        publishedPreserved: true,
      };
    }

    const validation = validatePublishReadinessForRecord(candidate);
    if (!validation.valid) {
      this.auditLogs.push({
        id: `audit-${this.auditLogs.length + 1}`,
        facilityId,
        action: 'PUBLISH_FAILED',
        actorUid: actor.uid,
        actorEmail: actor.email,
        actorRole: role,
        summary: `Publish blocked: ${validation.errors[0]}`,
        timestamp: nowIso,
      });
      return {
        ok: false,
        errorCode: 'VALIDATION_FAILED',
        errors: validation.errors,
        publishedPreserved: true,
      };
    }

    const publishedRecord = sanitizeRecordForFirestore({
      ...candidate,
      publicationState: 'PUBLISHED',
      version: candidate.version + 1,
      updatedAt: nowIso,
      updatedByUid: actor.uid,
      updatedByEmail: actor.email,
      publishedAt: nowIso,
      publishedByEmail: actor.email,
    });
    this.drafts.set(facilityId, structuredClone(publishedRecord));
    this.published.set(facilityId, structuredClone(publishedRecord));
    this.auditLogs.push({
      id: `audit-${this.auditLogs.length + 1}`,
      facilityId,
      action: 'PUBLISH',
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: role,
      summary: `Published v${publishedRecord.version}`,
      timestamp: nowIso,
    });

    return {
      ok: true,
      errors: [],
      record: publishedRecord,
      publishedPreserved: false,
    };
  }
}

function normalizeNameForMatch(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]+/g, ' ').trim();
}

function parseSimpleCsv(csvText: string): Array<Record<string, string>> {
  const clean = csvText.replace(/^\uFEFF/, '').trim();
  if (!clean) return [];
  const lines: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      lines.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      lines.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) lines.push(row);

  if (lines.length < 2) return [];
  const headers = lines[0].map((h) => h.trim());
  return lines.slice(1).map((cols) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = (cols[idx] ?? '').trim();
    });
    return obj;
  });
}

export function previewDirectoryImport(
  csvText: string,
  existingRecords: DirectoryFacilityRecord[],
  actor: { uid: string; email: string } = {
    uid: 'preview',
    email: 'preview@biteready.local',
  },
  nowIso = '2026-11-21T00:00:00Z',
): DirectoryImportPreviewResult {
  const rows = parseSimpleCsv(csvText);
  const issues: ImportIssue[] = [];
  const validCandidates: DirectoryFacilityRecord[] = [];

  const existingIds = new Set(existingRecords.map((r) => r.id));
  const existingDghs = new Map(existingRecords.map((r) => [r.dghsCode, r.id]));
  const existingNames = existingRecords.map((r) => ({
    id: r.id,
    district: r.district.toLowerCase(),
    en: normalizeNameForMatch(r.name.en),
    bn: normalizeNameForMatch(r.name.bn),
  }));

  const seenCsvIds = new Set<string>();
  const seenCsvDghs = new Set<string>();

  rows.forEach((raw, idx) => {
    const rowNumber = idx + 2;
    const id = raw.id || '';
    const dghsCode = raw.dghs_code || raw.dghsCode || '';
    const nameEn = raw.name_en || raw.nameEn || raw.localized_name || '';
    const nameBn = raw.name_bn || raw.nameBn || raw.localized_name || '';
    const addressEn = raw.address_en || raw.addressEn || raw.address || '';
    const addressBn = raw.address_bn || raw.addressBn || raw.address || '';
    const localityEn = raw.locality_en || raw.locality || '';
    const localityBn = raw.locality_bn || raw.locality || '';
    const district = (raw.district || '').toLowerCase();
    const upazila = raw.upazila || '';
    const publicPhone = raw.public_phone || raw.publicPhone || '';
    const registryUrl =
      raw.registry_url || raw.registryUrl || raw.identity_source || '';
    const latStr = raw.lat || raw.generalLat || '';
    const lngStr = raw.lng || raw.generalLng || '';

    let hasBlocking = false;

    if (!id || !/^[a-zA-Z0-9_-]{2,128}$/.test(id)) {
      issues.push({
        rowNumber,
        code: 'MISSING_ID',
        severity: 'ERROR',
        message: `Row ${rowNumber}: Missing or invalid facility id "${id}".`,
      });
      hasBlocking = true;
    } else if (seenCsvIds.has(id) || existingIds.has(id)) {
      issues.push({
        rowNumber,
        code: 'DUPLICATE_ID',
        severity: 'ERROR',
        message: `Row ${rowNumber}: Duplicate facility id "${id}".`,
      });
      hasBlocking = true;
    }

    if (!dghsCode) {
      issues.push({
        rowNumber,
        code: 'MISSING_DGHS_CODE',
        severity: 'ERROR',
        message: `Row ${rowNumber}: Missing DGHS facility code.`,
      });
      hasBlocking = true;
    } else if (seenCsvDghs.has(dghsCode) || existingDghs.has(dghsCode)) {
      issues.push({
        rowNumber,
        code: 'DUPLICATE_DGHS_CODE',
        severity: 'WARNING',
        message: `Row ${rowNumber}: Duplicate DGHS code "${dghsCode}" matches ${existingDghs.get(dghsCode) ?? 'an earlier CSV row'}.`,
      });
    }

    if (!nameEn || !nameBn || !addressEn || !addressBn || !district || !publicPhone) {
      issues.push({
        rowNumber,
        code: 'MISSING_REQUIRED_TEXT',
        severity: 'ERROR',
        message: `Row ${rowNumber}: Requires bilingual name/address, district, and public phone.`,
      });
      hasBlocking = true;
    }

    if (!/^https?:\/\/\S+$/.test(registryUrl)) {
      issues.push({
        rowNumber,
        code: 'MISSING_REGISTRY_EVIDENCE',
        severity: 'ERROR',
        message: `Row ${rowNumber}: Missing facility registry or identity evidence URL.`,
      });
      hasBlocking = true;
    }

    const lat = Number(latStr);
    const lng = Number(lngStr);
    if (
      !latStr ||
      !lngStr ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      issues.push({
        rowNumber,
        code: 'INVALID_COORDINATES',
        severity: 'ERROR',
        message: `Row ${rowNumber}: Invalid coordinates (${latStr}, ${lngStr}).`,
      });
      hasBlocking = true;
    } else if (lat < 20.5 || lat > 26.7 || lng < 88.0 || lng > 92.7) {
      issues.push({
        rowNumber,
        code: 'OUTSIDE_BANGLADESH',
        severity: 'WARNING',
        message: `Row ${rowNumber}: Coordinates (${lat}, ${lng}) fall outside Bangladesh bounds.`,
      });
    }

    // Ambiguous name match detection within same district
    const normEn = normalizeNameForMatch(nameEn);
    const normBn = normalizeNameForMatch(nameBn);
    const matched = existingNames.find(
      (ex) =>
        ex.district === district &&
        ((normEn.length > 4 && (ex.en.includes(normEn) || normEn.includes(ex.en))) ||
          (normBn.length > 3 && (ex.bn.includes(normBn) || normBn.includes(ex.bn)))),
    );
    if (matched) {
      issues.push({
        rowNumber,
        code: 'AMBIGUOUS_NAME_MATCH',
        severity: 'WARNING',
        message: `Row ${rowNumber}: Name resembles existing facility "${matched.id}" in ${district}. Confirm before creating duplicate record.`,
      });
    }

    if (id) seenCsvIds.add(id);
    if (dghsCode) seenCsvDghs.add(dghsCode);

    if (!hasBlocking) {
      // Identity candidate ONLY: capabilities & availability stay UNKNOWN, never auto-published
      validCandidates.push(
        sanitizeRecordForFirestore({
          id,
          dghsCode,
          name: { bn: nameBn, en: nameEn },
          locality: { bn: localityBn, en: localityEn },
          address: { bn: addressBn, en: addressEn },
          district,
          upazila,
          generalLat: lat,
          generalLng: lng,
          publicPhone,
          clinicPhone: '',
          registryUrl,
          capabilities: {
            assessment: createEmptyCapabilityClaim(),
            vaccination: createEmptyCapabilityClaim(),
            rig: createEmptyCapabilityClaim(),
          },
          availability: {
            assessment: createEmptyAvailabilityItem(),
            vaccination: createEmptyAvailabilityItem(),
            rig: createEmptyAvailabilityItem(),
          },
          arrivalDetails: createEmptyArrivalDetails(),
          publicationState: 'DRAFT',
          version: 1,
          updatedAt: nowIso,
          updatedByUid: actor.uid,
          updatedByEmail: actor.email,
        }),
      );
    }
  });

  return {
    totalRows: rows.length,
    validCandidates,
    issues,
    blockingErrorCount: issues.filter((i) => i.severity === 'ERROR').length,
    warningCount: issues.filter((i) => i.severity === 'WARNING').length,
  };
}

export function buildRecheckQueue(
  records: DirectoryFacilityRecord[],
  referenceDate: string,
): RecheckQueueItem[] {
  const refDay = referenceDate.slice(0, 10);
  const districtCounts = new Map<string, number>();
  for (const r of records) {
    const d = r.district.toLowerCase();
    districtCounts.set(d, (districtCounts.get(d) ?? 0) + 1);
  }

  const serviceKeys: FacilityServiceKey[] = ['assessment', 'vaccination', 'rig'];

  return records
    .map((r) => {
      const districtKey = r.district.toLowerCase();
      const soleAreaOption = (districtCounts.get(districtKey) ?? 0) <= 1;
      const overdueServices: FacilityServiceKey[] = [];
      const unconfirmedAvailability: FacilityServiceKey[] = [];
      const reasons: string[] = [];

      for (const key of serviceKeys) {
        const claim = r.capabilities[key];
        if (
          claim.status === 'DOCUMENTED' &&
          (!claim.reviewDueDate || claim.reviewDueDate.slice(0, 10) < refDay)
        ) {
          overdueServices.push(key);
        }
        const avail = evaluateAvailabilityStatus(r.availability[key], refDay);
        if (
          claim.status === 'DOCUMENTED' &&
          avail.effectiveStatus === 'CALL_TO_CONFIRM'
        ) {
          unconfirmedAvailability.push(key);
        }
      }

      if (soleAreaOption) {
        reasons.push(`Sole listed option for ${r.district}`);
      }
      if (overdueServices.length > 0) {
        reasons.push(`Overdue capability review: ${overdueServices.join(', ')}`);
      }
      if (unconfirmedAvailability.length > 0) {
        reasons.push(
          `Unconfirmed live availability: ${unconfirmedAvailability.join(', ')}`,
        );
      }
      if (!r.clinicPhone.trim()) {
        reasons.push('Direct clinic phone missing');
      }
      if (
        r.arrivalDetails.entranceLat === null ||
        r.arrivalDetails.entranceLng === null
      ) {
        reasons.push('Patient entrance pin unverified');
      }

      const priorityScore =
        (soleAreaOption ? 100 : 0) +
        overdueServices.length * 25 +
        unconfirmedAvailability.length * 10 +
        (r.arrivalDetails.entranceLat === null ? 5 : 0);

      return {
        facilityId: r.id,
        facilityName: r.name,
        district: r.district,
        soleAreaOption,
        priorityScore,
        reasons,
        overdueServices,
        unconfirmedAvailability,
      };
    })
    .filter((item) => item.reasons.length > 0)
    .sort((a, b) => b.priorityScore - a.priorityScore || a.facilityId.localeCompare(b.facilityId));
}
