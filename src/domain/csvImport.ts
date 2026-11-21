import type {
  CsvInspectionResult,
  CsvRowError,
  FacilityCsvImportResult,
  PrivateFacilityRecord,
  ServiceCsvImportResult,
  ServiceRecord,
  ServiceType,
  StockStatus,
} from './types';

export interface FacilityColumnMapping {
  id: string;
  dghsCode: string;
  localizedName: string;
  locality: string;
  address: string;
  lat: string;
  lng: string;
  publicPhone: string;
  identitySource: string;
  internalNotes?: string;
}

export interface ServiceColumnMapping {
  id: string;
  facilityId: string;
  serviceType: string;
  evidenceSource: string;
  verificationDate: string;
  reviewDueDate: string;
  documentedHours: string;
  stockStatus?: string;
  stockUpdatedAt?: string;
  stockExpiresAt?: string;
  stockSource?: string;
}

export const DEFAULT_FACILITY_MAPPING: FacilityColumnMapping = {
  id: 'id',
  dghsCode: 'dghs_code',
  localizedName: 'localized_name',
  locality: 'locality',
  address: 'address',
  lat: 'lat',
  lng: 'lng',
  publicPhone: 'public_phone',
  identitySource: 'identity_source',
  internalNotes: 'internal_notes',
};

export const DEFAULT_SERVICE_MAPPING: ServiceColumnMapping = {
  id: 'id',
  facilityId: 'facility_id',
  serviceType: 'service_type',
  evidenceSource: 'evidence_source',
  verificationDate: 'verification_date',
  reviewDueDate: 'review_due_date',
  documentedHours: 'documented_hours',
  stockStatus: 'stock_status',
  stockUpdatedAt: 'stock_updated_at',
  stockExpiresAt: 'stock_expires_at',
  stockSource: 'stock_source',
};

export function parseCsvRows(csvText: string): {
  headers: string[];
  rows: Record<string, string>[];
} {
  const cleanText = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleanText) {
    return { headers: [], rows: [] };
  }

  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell.trim());
        matrix.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        matrix.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) {
    matrix.push(row);
  }

  if (matrix.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = matrix[0];
  const rows = matrix.slice(1).map((cols) => {
    const record: Record<string, string> = {};
    headers.forEach((h, idx) => {
      record[h] = (cols[idx] ?? '').trim();
    });
    return record;
  });

  return { headers, rows };
}

export function inspectCsvHeaders(
  csvText: string,
  expectedColumns: string[],
): CsvInspectionResult {
  const { headers, rows } = parseCsvRows(csvText);
  const headerSet = new Set(headers);
  const requiredFound = expectedColumns.filter((col) => headerSet.has(col));
  const missingSuggested = expectedColumns.filter((col) => !headerSet.has(col));
  return {
    headers,
    sampleRows: rows.slice(0, 3),
    detectedColumns: {
      requiredFound,
      missingSuggested,
    },
  };
}

function isValidIsoDate(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    return false;
  }
  const d = new Date(`${val}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) {
    return false;
  }
  return d.toISOString().slice(0, 10) === val;
}

export function importFacilitiesFromCsv(
  csvText: string,
  mapping: FacilityColumnMapping = DEFAULT_FACILITY_MAPPING,
): FacilityCsvImportResult {
  const { headers, rows } = parseCsvRows(csvText);
  const errors: CsvRowError[] = [];
  const warnings: CsvRowError[] = [];
  const validCandidates: PrivateFacilityRecord[] = [];
  const seenIds = new Set<string>();
  const seenDghsCodes = new Set<string>();

  if (headers.length === 0) {
    errors.push({
      rowNumber: 1,
      field: 'header',
      message: 'CSV ফাইলটি খালি বা হেডার সারি পাওয়া যায়নি।',
    });
    return { validCandidates, errors, warnings };
  }

  rows.forEach((raw, idx) => {
    const rowNumber = idx + 2;
    const id = (raw[mapping.id] ?? '').trim();
    const dghsCode = (raw[mapping.dghsCode] ?? '').trim();
    const localizedName = (raw[mapping.localizedName] ?? '').trim();
    const locality = (raw[mapping.locality] ?? '').trim();
    const address = (raw[mapping.address] ?? '').trim();
    const latStr = (raw[mapping.lat] ?? '').trim();
    const lngStr = (raw[mapping.lng] ?? '').trim();
    const publicPhone = (raw[mapping.publicPhone] ?? '').trim();
    const identitySource = (raw[mapping.identitySource] ?? '').trim();
    const internalNotes = mapping.internalNotes
      ? (raw[mapping.internalNotes] ?? '').trim()
      : '';

    let rowHasError = false;

    if (!id) {
      errors.push({
        rowNumber,
        field: mapping.id,
        message: `সারি ${rowNumber}: স্থায়ী আইডি (${mapping.id}) খালি রাখা যাবে না।`,
      });
      rowHasError = true;
    } else if (seenIds.has(id)) {
      errors.push({
        rowNumber,
        field: mapping.id,
        message: `সারি ${rowNumber}: ডুপ্লিকেট আইডি "${id}" — প্রতিটি কেন্দ্রের আইডি অনন্য হতে হবে।`,
      });
      rowHasError = true;
    }

    if (!dghsCode) {
      errors.push({
        rowNumber,
        field: mapping.dghsCode,
        message: `সারি ${rowNumber}: DGHS কোড (${mapping.dghsCode}) টেক্সট হিসেবে আবশ্যক।`,
      });
      rowHasError = true;
    } else if (seenDghsCodes.has(dghsCode)) {
      warnings.push({
        rowNumber,
        field: mapping.dghsCode,
        message: `সারি ${rowNumber}: ডুপ্লিকেট DGHS কোড "${dghsCode}" পাওয়া গেছে।`,
      });
    }

    if (!localizedName) {
      errors.push({
        rowNumber,
        field: mapping.localizedName,
        message: `সারি ${rowNumber}: কেন্দ্রের নাম (${mapping.localizedName}) আবশ্যক।`,
      });
      rowHasError = true;
    }

    if (!locality || !address) {
      errors.push({
        rowNumber,
        field: 'address',
        message: `সারি ${rowNumber}: প্রশাসনিক এলাকা এবং ঠিকানা আবশ্যক।`,
      });
      rowHasError = true;
    }

    if (!identitySource) {
      errors.push({
        rowNumber,
        field: mapping.identitySource,
        message: `সারি ${rowNumber}: পরিচয় প্রমাণ সূত্র (${mapping.identitySource}) অনুপস্থিত।`,
      });
      rowHasError = true;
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
      errors.push({
        rowNumber,
        field: 'coordinates',
        message: `সারি ${rowNumber}: অবৈধ WGS84 স্থানাঙ্ক (lat="${latStr}", lng="${lngStr}")।`,
      });
      rowHasError = true;
    } else if (lat < 20.5 || lat > 26.7 || lng < 88.0 || lng > 92.7) {
      warnings.push({
        rowNumber,
        field: 'coordinates',
        message: `সারি ${rowNumber}: স্থানাঙ্ক (${lat}, ${lng}) বাংলাদেশের সাধারণ ভৌগোলিক সীমার বাইরে।`,
      });
    }

    if (id) seenIds.add(id);
    if (dghsCode) seenDghsCodes.add(dghsCode);

    if (!rowHasError) {
      // Strictly imported as identity candidate ONLY (DRAFT), never inferring services
      validCandidates.push({
        id,
        dghsCode,
        localizedName,
        locality,
        address,
        coordinates: { lat, lng },
        publicPhone: publicPhone || 'অজানা',
        identitySource,
        publicationState: 'DRAFT',
        isDemo: false,
        internalNotes: internalNotes || undefined,
      });
    }
  });

  return { validCandidates, errors, warnings };
}

const VALID_SERVICE_TYPES: ServiceType[] = [
  'ASSESSMENT',
  'VACCINE',
  'IMMUNOGLOBULIN',
];
const VALID_STOCK_STATUSES: StockStatus[] = [
  'IN_STOCK',
  'LOW_STOCK',
  'OUT_OF_STOCK',
  'UNKNOWN',
];

export function importServicesFromCsv(
  csvText: string,
  knownFacilityIds: Set<string>,
  mapping: ServiceColumnMapping = DEFAULT_SERVICE_MAPPING,
): ServiceCsvImportResult {
  const { headers, rows } = parseCsvRows(csvText);
  const errors: CsvRowError[] = [];
  const validServices: ServiceRecord[] = [];
  const seenServiceIds = new Set<string>();
  const seenFacilityServicePairs = new Set<string>();

  if (headers.length === 0) {
    errors.push({
      rowNumber: 1,
      field: 'header',
      message: 'সেবা CSV ফাইলটি খালি বা হেডার সারি পাওয়া যায়নি।',
    });
    return { validServices, errors };
  }

  rows.forEach((raw, idx) => {
    const rowNumber = idx + 2;
    const id = (raw[mapping.id] ?? '').trim();
    const facilityId = (raw[mapping.facilityId] ?? '').trim();
    const serviceTypeRaw = (raw[mapping.serviceType] ?? '').trim().toUpperCase();
    const evidenceSource = (raw[mapping.evidenceSource] ?? '').trim();
    const verificationDate = (raw[mapping.verificationDate] ?? '').trim();
    const reviewDueDate = (raw[mapping.reviewDueDate] ?? '').trim();
    const documentedHours = (raw[mapping.documentedHours] ?? '').trim() || 'UNKNOWN';

    const stockStatusRaw = mapping.stockStatus
      ? (raw[mapping.stockStatus] ?? '').trim().toUpperCase()
      : '';
    const stockUpdatedAt = mapping.stockUpdatedAt
      ? (raw[mapping.stockUpdatedAt] ?? '').trim()
      : '';
    const stockExpiresAt = mapping.stockExpiresAt
      ? (raw[mapping.stockExpiresAt] ?? '').trim()
      : '';
    const stockSource = mapping.stockSource
      ? (raw[mapping.stockSource] ?? '').trim()
      : '';

    let rowHasError = false;

    if (!id) {
      errors.push({
        rowNumber,
        field: mapping.id,
        message: `সারি ${rowNumber}: সেবা আইডি (${mapping.id}) আবশ্যক।`,
      });
      rowHasError = true;
    } else if (seenServiceIds.has(id)) {
      errors.push({
        rowNumber,
        field: mapping.id,
        message: `সারি ${rowNumber}: ডুপ্লিকেট সেবা আইডি "${id}"।`,
      });
      rowHasError = true;
    }

    if (!facilityId || !knownFacilityIds.has(facilityId)) {
      errors.push({
        rowNumber,
        field: mapping.facilityId,
        message: `সারি ${rowNumber}: অজানা বা অনুপস্থিত facility_id "${facilityId}"।`,
      });
      rowHasError = true;
    }

    if (!VALID_SERVICE_TYPES.includes(serviceTypeRaw as ServiceType)) {
      errors.push({
        rowNumber,
        field: mapping.serviceType,
        message: `সারি ${rowNumber}: অবৈধ সেবার ধরন "${serviceTypeRaw}" (সমর্থিত: ASSESSMENT, VACCINE, IMMUNOGLOBULIN)।`,
      });
      rowHasError = true;
    } else if (facilityId) {
      const pairKey = `${facilityId}::${serviceTypeRaw}`;
      if (seenFacilityServicePairs.has(pairKey)) {
        errors.push({
          rowNumber,
          field: mapping.serviceType,
          message: `সারি ${rowNumber}: কেন্দ্র "${facilityId}"-এর জন্য "${serviceTypeRaw}" সেবা রেকর্ডটি ডুপ্লিকেট।`,
        });
        rowHasError = true;
      }
      seenFacilityServicePairs.add(pairKey);
    }

    if (!evidenceSource) {
      errors.push({
        rowNumber,
        field: mapping.evidenceSource,
        message: `সারি ${rowNumber}: সেবার প্রমাণ সূত্র (${mapping.evidenceSource}) অনুপস্থিত।`,
      });
      rowHasError = true;
    }

    if (!isValidIsoDate(verificationDate)) {
      errors.push({
        rowNumber,
        field: mapping.verificationDate,
        message: `সারি ${rowNumber}: অবৈধ যাচাই তারিখ "${verificationDate}" (YYYY-MM-DD প্রয়োজন)।`,
      });
      rowHasError = true;
    }

    if (!isValidIsoDate(reviewDueDate)) {
      errors.push({
        rowNumber,
        field: mapping.reviewDueDate,
        message: `সারি ${rowNumber}: অবৈধ পুনরায় যাচাই তারিখ "${reviewDueDate}" (YYYY-MM-DD প্রয়োজন)।`,
      });
      rowHasError = true;
    }

    if (
      isValidIsoDate(verificationDate) &&
      isValidIsoDate(reviewDueDate) &&
      reviewDueDate < verificationDate
    ) {
      errors.push({
        rowNumber,
        field: mapping.reviewDueDate,
        message: `সারি ${rowNumber}: অসামঞ্জস্যপূর্ণ তারিখ — পুনরায় যাচাই তারিখ (${reviewDueDate}) যাচাই তারিখের (${verificationDate}) আগে হতে পারে না।`,
      });
      rowHasError = true;
    }

    let stockEvidence: ServiceRecord['stockEvidence'];
    if (stockStatusRaw || stockUpdatedAt || stockExpiresAt) {
      if (!VALID_STOCK_STATUSES.includes(stockStatusRaw as StockStatus)) {
        errors.push({
          rowNumber,
          field: mapping.stockStatus ?? 'stock_status',
          message: `সারি ${rowNumber}: অবৈধ মজুত অবস্থা "${stockStatusRaw}"।`,
        });
        rowHasError = true;
      } else if (stockStatusRaw !== 'UNKNOWN') {
        if (!isValidIsoDate(stockUpdatedAt) || !isValidIsoDate(stockExpiresAt)) {
          errors.push({
            rowNumber,
            field: 'stock_dates',
            message: `সারি ${rowNumber}: মজুত তথ্যের জন্য বৈধ stock_updated_at এবং stock_expires_at (YYYY-MM-DD) আবশ্যক।`,
          });
          rowHasError = true;
        } else if (stockExpiresAt < stockUpdatedAt) {
          errors.push({
            rowNumber,
            field: 'stock_expires_at',
            message: `সারি ${rowNumber}: মজুত মেয়াদোত্তীর্ণ তারিখ (${stockExpiresAt}) হালনাগাদের তারিখের (${stockUpdatedAt}) আগে হতে পারে না।`,
          });
          rowHasError = true;
        } else if (!stockSource) {
          errors.push({
            rowNumber,
            field: 'stock_source',
            message: `সারি ${rowNumber}: মজুত দাবির জন্য stock_source অনুপস্থিত।`,
          });
          rowHasError = true;
        } else {
          stockEvidence = {
            status: stockStatusRaw as StockStatus,
            updatedAt: stockUpdatedAt,
            expiresAt: stockExpiresAt,
            source: stockSource,
          };
        }
      }
    }

    if (id) seenServiceIds.add(id);

    if (!rowHasError) {
      validServices.push({
        id,
        facilityId,
        serviceType: serviceTypeRaw as ServiceType,
        evidenceSource,
        verificationDate,
        reviewDueDate,
        documentedHours,
        stockEvidence,
        publicationState: 'DRAFT',
      });
    }
  });

  return { validServices, errors };
}
