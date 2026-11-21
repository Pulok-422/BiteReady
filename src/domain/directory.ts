import type {
  ApprovedContactInfo,
  Coordinates,
  DirectoryQuery,
  DirectoryQueryOutput,
  EvaluatedServiceItem,
  Facility,
  FacilitySearchResult,
  PrivateFacilityRecord,
  ReleaseValidationResult,
  ReviewedContentPack,
  ServiceRecord,
  StockStatus,
  DirectorySnapshot,
} from './types';

export function calculateHaversineKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return R * c;
}

export function isServiceExpired(
  service: Pick<ServiceRecord, 'reviewDueDate'>,
  referenceDate: string,
): boolean {
  if (!service.reviewDueDate || !referenceDate) {
    return true;
  }
  return service.reviewDueDate < referenceDate;
}

export function isStockExpired(
  service: Pick<ServiceRecord, 'stockEvidence'>,
  referenceDate: string,
): boolean {
  if (!service.stockEvidence) {
    return false;
  }
  if (!service.stockEvidence.expiresAt) {
    return true;
  }
  const expiresDay = service.stockEvidence.expiresAt.slice(0, 10);
  const refDay = referenceDate.slice(0, 10);
  return expiresDay < refDay;
}

export function getEffectiveStockStatus(
  service: Pick<ServiceRecord, 'stockEvidence'>,
  referenceDate: string,
): { status: StockStatus; stockExpired: boolean } {
  if (!service.stockEvidence) {
    return { status: 'UNKNOWN', stockExpired: false };
  }
  if (isStockExpired(service, referenceDate)) {
    return { status: 'UNKNOWN', stockExpired: true };
  }
  return { status: service.stockEvidence.status, stockExpired: false };
}

export function evaluateServiceRecord(
  record: ServiceRecord,
  referenceDate: string,
): EvaluatedServiceItem {
  const expired = isServiceExpired(record, referenceDate);
  const stock = getEffectiveStockStatus(record, referenceDate);
  return {
    record: {
      ...record,
      documentedHours: record.documentedHours?.trim() || 'UNKNOWN',
    },
    isExpired: expired,
    effectiveStockStatus: stock.status,
    stockExpired: stock.stockExpired,
  };
}

export function buildPublicSnapshot(params: {
  version: string;
  coverageDescription: string;
  generatedDate: string;
  contentDate: string;
  isDemoSnapshot: boolean;
  approvedContactInfo: ApprovedContactInfo;
  privateFacilities: PrivateFacilityRecord[];
  privateServices: ServiceRecord[];
}): DirectorySnapshot {
  const publishedFacilities: Facility[] = params.privateFacilities
    .filter((f) => f.publicationState === 'PUBLISHED')
    .map(({ internalNotes: _internalNotes, ...publicFields }) => ({
      ...publicFields,
      dghsCode: String(publicFields.dghsCode),
    }));

  const publishedFacilityIds = new Set(publishedFacilities.map((f) => f.id));

  const publishedServices: ServiceRecord[] = params.privateServices.filter(
    (s) =>
      s.publicationState === 'PUBLISHED' && publishedFacilityIds.has(s.facilityId),
  );

  return {
    version: params.version,
    coverageDescription: params.coverageDescription,
    generatedDate: params.generatedDate,
    contentDate: params.contentDate,
    isDemoSnapshot: params.isDemoSnapshot,
    approvedContactInfo: params.approvedContactInfo,
    facilities: publishedFacilities,
    services: publishedServices,
  };
}

function stableTieBreak(a: FacilitySearchResult, b: FacilitySearchResult): number {
  const nameCmp = a.facility.localizedName.localeCompare(
    b.facility.localizedName,
    'bn',
  );
  if (nameCmp !== 0) {
    return nameCmp;
  }
  return a.facility.id.localeCompare(b.facility.id);
}

export function queryFacilities(
  snapshot: DirectorySnapshot,
  query: DirectoryQuery,
): DirectoryQueryOutput {
  const servicesByFacility = new Map<string, EvaluatedServiceItem[]>();
  for (const s of snapshot.services) {
    if (s.publicationState !== 'PUBLISHED') {
      continue;
    }
    const evaluated = evaluateServiceRecord(s, query.referenceDate);
    const list = servicesByFacility.get(s.facilityId) ?? [];
    list.push(evaluated);
    servicesByFacility.set(s.facilityId, list);
  }

  const allLocalitiesFilter =
    !query.manualLocality || query.manualLocality === 'সব এলাকা (ঢাকা)';

  const eligibleVerified: FacilitySearchResult[] = [];
  const reconfirmationItems: FacilitySearchResult[] = [];

  for (const facility of snapshot.facilities) {
    if (facility.publicationState !== 'PUBLISHED') {
      continue;
    }

    const facilityServices = servicesByFacility.get(facility.id) ?? [];

    // 1. Filter by service BEFORE computing/sorting by distance
    const matchingAll = facilityServices.filter((item) =>
      query.serviceFilter === 'ALL'
        ? true
        : item.record.serviceType === query.serviceFilter,
    );

    if (matchingAll.length === 0) {
      continue;
    }

    const activeMatching = matchingAll.filter((item) => !item.isExpired);
    const expiredMatching = matchingAll.filter((item) => item.isExpired);

    // Distance calculation strictly requires valid userCoordinates
    const distanceKm = query.userCoordinates
      ? calculateHaversineKm(query.userCoordinates, facility.coordinates)
      : null;

    if (distanceKm !== null && distanceKm > query.radiusKm) {
      continue;
    }

    if (!query.userCoordinates && !allLocalitiesFilter) {
      if (facility.locality !== query.manualLocality) {
        continue;
      }
    }

    if (activeMatching.length > 0) {
      eligibleVerified.push({
        facility,
        distanceKm,
        matchingServices: activeMatching,
        allPublishedServices: facilityServices,
      });
    } else if (expiredMatching.length > 0) {
      // Stale/expired service stays out of verified count and enters Reconfirmation list
      reconfirmationItems.push({
        facility,
        distanceKm,
        matchingServices: expiredMatching,
        allPublishedServices: facilityServices,
      });
    }
  }

  const mode = query.userCoordinates ? 'DISTANCE' : 'LOCALITY_GROUPED';

  if (mode === 'DISTANCE') {
    eligibleVerified.sort((a, b) => {
      const distA = a.distanceKm ?? Number.POSITIVE_INFINITY;
      const distB = b.distanceKm ?? Number.POSITIVE_INFINITY;
      if (Math.abs(distA - distB) > 1e-9) {
        return distA - distB;
      }
      return stableTieBreak(a, b);
    });
    reconfirmationItems.sort((a, b) => {
      const distA = a.distanceKm ?? Number.POSITIVE_INFINITY;
      const distB = b.distanceKm ?? Number.POSITIVE_INFINITY;
      if (Math.abs(distA - distB) > 1e-9) {
        return distA - distB;
      }
      return stableTieBreak(a, b);
    });
  } else {
    eligibleVerified.sort((a, b) => {
      const locCmp = a.facility.locality.localeCompare(b.facility.locality, 'bn');
      if (locCmp !== 0) {
        return locCmp;
      }
      return stableTieBreak(a, b);
    });
    reconfirmationItems.sort((a, b) => {
      const locCmp = a.facility.locality.localeCompare(b.facility.locality, 'bn');
      if (locCmp !== 0) {
        return locCmp;
      }
      return stableTieBreak(a, b);
    });
  }

  const pageSize = Math.max(1, query.pageSize);
  const totalVerifiedCount = eligibleVerified.length;
  const totalPages = Math.max(1, Math.ceil(totalVerifiedCount / pageSize));
  const currentPage = Math.min(Math.max(1, query.page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const pagedItems = eligibleVerified.slice(startIndex, startIndex + pageSize);

  const groupMap = new Map<string, FacilitySearchResult[]>();
  for (const item of pagedItems) {
    const arr = groupMap.get(item.facility.locality) ?? [];
    arr.push(item);
    groupMap.set(item.facility.locality, arr);
  }
  const localityGroups = Array.from(groupMap.entries()).map(
    ([locality, items]) => ({
      locality,
      items,
    }),
  );

  return {
    mode,
    verifiedItems: pagedItems,
    totalVerifiedCount,
    totalPages,
    currentPage,
    reconfirmationItems,
    localityGroups,
  };
}

export function validateReleaseReadiness(
  snapshot: DirectorySnapshot,
  contentPack: ReviewedContentPack,
  referenceDate: string,
): ReleaseValidationResult {
  const blockingReasons: string[] = [];

  if (snapshot.isDemoSnapshot) {
    blockingReasons.push(
      'স্ন্যাপশটটি ডেমো হিসেবে চিহ্নিত (isDemoSnapshot: true) — লাইভ প্রকাশের আগে বাস্তব অনুমোদিত স্ন্যাপশট তৈরি করুন।',
    );
  }

  if (contentPack.isDemo || contentPack.approvalStatus !== 'APPROVED') {
    blockingReasons.push(
      'ক্লিনিক্যাল নির্দেশনা ও পাঠ্য এখনও ডেমো বা খসড়া অবস্থায় আছে (approvalStatus === "APPROVED" প্রয়োজন)।',
    );
  }

  if (contentPack.audioIsDemoPlaceholder) {
    blockingReasons.push(
      'অডিও নির্দেশনাটি এখনও ডেমো প্লেসহোল্ডার — লাইভ প্রকাশের আগে অনুমোদিত বাংলা অডিও যুক্ত করুন।',
    );
  }

  if (!snapshot.approvedContactInfo.verifiedForLiveRelease) {
    blockingReasons.push(
      'জরুরি সেবা ও স্বাস্থ্য পরামর্শ যোগাযোগ নম্বরগুলো লাইভ প্রকাশের জন্য যাচাইকৃত নয়।',
    );
  }

  const demoFacilities = snapshot.facilities.filter((f) => f.isDemo);
  if (demoFacilities.length > 0) {
    blockingReasons.push(
      `${demoFacilities.length}টি ডেমো চিকিৎসাকেন্দ্র স্ন্যাপশটে রয়ে গেছে (isDemo: true)।`,
    );
  }

  const unpublishedFacilities = snapshot.facilities.filter(
    (f) => f.publicationState !== 'PUBLISHED',
  );
  if (unpublishedFacilities.length > 0) {
    blockingReasons.push(
      `${unpublishedFacilities.length}টি অপ্রকাশিত (DRAFT/REVIEWED) চিকিৎসাকেন্দ্র পাওয়া গেছে।`,
    );
  }

  const missingIdentity = snapshot.facilities.filter(
    (f) => !f.identitySource.trim() || !f.dghsCode.trim(),
  );
  if (missingIdentity.length > 0) {
    blockingReasons.push(
      `${missingIdentity.length}টি কেন্দ্রের পরিচয় সূত্র (identitySource) বা DGHS কোড অনুপস্থিত।`,
    );
  }

  const unpublishedServices = snapshot.services.filter(
    (s) => s.publicationState !== 'PUBLISHED',
  );
  if (unpublishedServices.length > 0) {
    blockingReasons.push(
      `${unpublishedServices.length}টি অপ্রকাশিত সেবা রেকর্ড পাওয়া গেছে।`,
    );
  }

  const unsupportedServices = snapshot.services.filter(
    (s) => !s.evidenceSource.trim() || !s.verificationDate || !s.reviewDueDate,
  );
  if (unsupportedServices.length > 0) {
    blockingReasons.push(
      `${unsupportedServices.length}টি সেবা রেকর্ডে প্রমাণ সূত্র বা যাচাই তারিখ অনুপস্থিত।`,
    );
  }

  const expiredServices = snapshot.services.filter((s) =>
    isServiceExpired(s, referenceDate),
  );
  if (expiredServices.length > 0) {
    blockingReasons.push(
      `${expiredServices.length}টি সেবা রেকর্ডের যাচাই মেয়াদ উত্তীর্ণ হয়েছে — লাইভ প্রকাশের আগে পুনরায় যাচাই করুন।`,
    );
  }

  return {
    ready: blockingReasons.length === 0,
    blockingReasons,
  };
}
