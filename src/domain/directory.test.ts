import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPublicSnapshot,
  calculateHaversineKm,
  getEffectiveStockStatus,
  isServiceExpired,
  queryFacilities,
  validateReleaseReadiness,
} from './directory.ts';
import {
  createDemoSnapshot,
  DEMO_APPROVED_CONTACTS,
  DEMO_PRIVATE_FACILITIES,
  DEMO_PRIVATE_SERVICES,
  DEMO_REFERENCE_DATE,
  DEMO_REVIEWED_CONTENT,
  DEMO_SHAHBAGH_CENTER,
} from './testFixtures.ts';

test('buildPublicSnapshot excludes DRAFT facilities/services and strips internalNotes', () => {
  const snapshot = buildPublicSnapshot({
    version: 'test-v1',
    coverageDescription: 'Dhaka Test',
    generatedDate: DEMO_REFERENCE_DATE,
    contentDate: DEMO_REFERENCE_DATE,
    isDemoSnapshot: true,
    approvedContactInfo: DEMO_APPROVED_CONTACTS,
    privateFacilities: DEMO_PRIVATE_FACILITIES,
    privateServices: DEMO_PRIVATE_SERVICES,
  });

  assert.equal(
    snapshot.facilities.some((f) => f.id === 'demo-fac-draft-10'),
    false,
  );
  assert.equal(
    snapshot.services.some((s) => s.id === 'srv-10-draft'),
    false,
  );
  for (const fac of snapshot.facilities) {
    assert.equal('internalNotes' in fac, false);
  }
  // Preserves DGHS code as string with leading zeros
  assert.equal(snapshot.facilities[0].dghsCode, '001041');
});

test('service expiry and stock expiry behave strictly and never infer stock from capability', () => {
  const snapshot = createDemoSnapshot();
  // fac-02 vaccine has expired stock evidence (2026-11-12 < 2026-11-21)
  const fac02Vax = snapshot.services.find((s) => s.id === 'srv-02-vax')!;
  assert.equal(isServiceExpired(fac02Vax, DEMO_REFERENCE_DATE), false);
  const stockCheck = getEffectiveStockStatus(fac02Vax, DEMO_REFERENCE_DATE);
  assert.equal(stockCheck.status, 'UNKNOWN');
  assert.equal(stockCheck.stockExpired, true);

  // fac-04 vaccine has no stockEvidence -> defaults to UNKNOWN
  const fac04Vax = snapshot.services.find((s) => s.id === 'srv-04-vax')!;
  assert.equal(
    getEffectiveStockStatus(fac04Vax, DEMO_REFERENCE_DATE).status,
    'UNKNOWN',
  );

  // fac-05 has reviewDueDate 2026-09-01 < 2026-11-21 -> expired
  const fac05Vax = snapshot.services.find((s) => s.id === 'srv-05-vax')!;
  assert.equal(isServiceExpired(fac05Vax, DEMO_REFERENCE_DATE), true);
});

test('queryFacilities filters by service BEFORE sorting by straight-line distance and keeps expired services in reconfirmation list', () => {
  const snapshot = createDemoSnapshot();
  const res = queryFacilities(snapshot, {
    serviceFilter: 'VACCINE',
    radiusKm: 10,
    userCoordinates: DEMO_SHAHBAGH_CENTER,
    manualLocality: 'সব এলাকা (ঢাকা)',
    helpingAnotherArea: false,
    referenceDate: DEMO_REFERENCE_DATE,
    page: 1,
    pageSize: 10,
  });

  assert.equal(res.mode, 'DISTANCE');
  // fac-03 is assessment-only so must NOT appear in VACCINE results
  assert.equal(
    res.verifiedItems.some((i) => i.facility.id === 'demo-fac-03'),
    false,
  );
  // fac-05 is expired so must NOT appear in verifiedItems, MUST appear in reconfirmationItems
  assert.equal(
    res.verifiedItems.some((i) => i.facility.id === 'demo-fac-05'),
    false,
  );
  assert.equal(
    res.reconfirmationItems.some((i) => i.facility.id === 'demo-fac-05'),
    true,
  );
  // fac-07 (Uttara ~14.4km) & fac-08 (Savar ~18.7km) & fac-09 (Gazipur ~29.1km) outside 10km
  assert.equal(
    res.verifiedItems.some((i) => i.facility.id === 'demo-fac-07'),
    false,
  );

  // Distances are monotonically increasing
  for (let i = 1; i < res.verifiedItems.length; i++) {
    assert.ok(
      (res.verifiedItems[i].distanceKm ?? 0) >=
        (res.verifiedItems[i - 1].distanceKm ?? 0),
    );
  }
});

test('queryFacilities pagination exposes every eligible result deterministically', () => {
  const snapshot = createDemoSnapshot();
  const page1 = queryFacilities(snapshot, {
    serviceFilter: 'ALL',
    radiusKm: 25,
    userCoordinates: DEMO_SHAHBAGH_CENTER,
    manualLocality: 'সব এলাকা (ঢাকা)',
    helpingAnotherArea: false,
    referenceDate: DEMO_REFERENCE_DATE,
    page: 1,
    pageSize: 3,
  });
  const page2 = queryFacilities(snapshot, {
    serviceFilter: 'ALL',
    radiusKm: 25,
    userCoordinates: DEMO_SHAHBAGH_CENTER,
    manualLocality: 'সব এলাকা (ঢাকা)',
    helpingAnotherArea: false,
    referenceDate: DEMO_REFERENCE_DATE,
    page: 2,
    pageSize: 3,
  });
  const page3 = queryFacilities(snapshot, {
    serviceFilter: 'ALL',
    radiusKm: 25,
    userCoordinates: DEMO_SHAHBAGH_CENTER,
    manualLocality: 'সব এলাকা (ঢাকা)',
    helpingAnotherArea: false,
    referenceDate: DEMO_REFERENCE_DATE,
    page: 3,
    pageSize: 3,
  });

  const combinedIds = [
    ...page1.verifiedItems,
    ...page2.verifiedItems,
    ...page3.verifiedItems,
  ].map((item) => item.facility.id);

  assert.equal(page1.totalVerifiedCount, combinedIds.length);
  assert.equal(new Set(combinedIds).size, combinedIds.length);
});

test('manual locality with no starting coordinates groups by locality with null distanceKm (no invented distances)', () => {
  const snapshot = createDemoSnapshot();
  const res = queryFacilities(snapshot, {
    serviceFilter: 'ALL',
    radiusKm: 10,
    userCoordinates: null,
    manualLocality: 'সব এলাকা (ঢাকা)',
    helpingAnotherArea: true,
    referenceDate: DEMO_REFERENCE_DATE,
    page: 1,
    pageSize: 20,
  });

  assert.equal(res.mode, 'LOCALITY_GROUPED');
  assert.ok(res.localityGroups.length > 1);
  for (const item of res.verifiedItems) {
    assert.equal(item.distanceKm, null);
  }
});

test('stable tie-breaker sorts equal distances deterministically by localizedName then id', () => {
  const snapshot = createDemoSnapshot();
  snapshot.facilities = [
    { ...snapshot.facilities[0], id: 'fac-b', localizedName: 'বি কেন্দ্র', coordinates: { lat: 23.74, lng: 90.40 } },
    { ...snapshot.facilities[0], id: 'fac-a', localizedName: 'অ কেন্দ্র', coordinates: { lat: 23.74, lng: 90.40 } },
  ];
  snapshot.services = [
    { ...snapshot.services[0], id: 's-b', facilityId: 'fac-b' },
    { ...snapshot.services[0], id: 's-a', facilityId: 'fac-a' },
  ];

  const res = queryFacilities(snapshot, {
    serviceFilter: 'ASSESSMENT',
    radiusKm: 10,
    userCoordinates: { lat: 23.74, lng: 90.40 },
    manualLocality: 'সব এলাকা (ঢাকা)',
    helpingAnotherArea: false,
    referenceDate: DEMO_REFERENCE_DATE,
    page: 1,
    pageSize: 10,
  });

  assert.equal(calculateHaversineKm({ lat: 23.74, lng: 90.40 }, { lat: 23.74, lng: 90.40 }), 0);
  assert.deepEqual(
    res.verifiedItems.map((i) => i.facility.id),
    ['fac-a', 'fac-b'],
  );
});

test('validateReleaseReadiness blocks demo snapshot, draft content, unverified contacts, and expired services', () => {
  const demoSnapshot = createDemoSnapshot();
  const result = validateReleaseReadiness(
    demoSnapshot,
    DEMO_REVIEWED_CONTENT,
    DEMO_REFERENCE_DATE,
  );
  assert.equal(result.ready, false);
  assert.ok(result.blockingReasons.length >= 4);

  // Clean live candidate should pass
  const cleanSnapshot = {
    ...demoSnapshot,
    isDemoSnapshot: false,
    approvedContactInfo: { ...DEMO_APPROVED_CONTACTS, verifiedForLiveRelease: true },
    facilities: demoSnapshot.facilities
      .filter((f) => f.id === 'demo-fac-01')
      .map((f) => ({ ...f, isDemo: false })),
    services: demoSnapshot.services.filter((s) => s.facilityId === 'demo-fac-01'),
  };
  const cleanContent = {
    ...DEMO_REVIEWED_CONTENT,
    isDemo: false,
    approvalStatus: 'APPROVED' as const,
    audioIsDemoPlaceholder: false,
  };
  const passResult = validateReleaseReadiness(
    cleanSnapshot,
    cleanContent,
    DEMO_REFERENCE_DATE,
  );
  assert.equal(passResult.ready, true);
  assert.equal(passResult.blockingReasons.length, 0);
});
