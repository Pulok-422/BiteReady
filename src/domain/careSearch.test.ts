import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  haversineDistanceKm,
  SEARCH_AREA_OPTIONS,
  searchPublishedCare,
} from './careSearch.ts';
import {
  buildSeedFacilitiesFromSource,
  type RawSourceFacilityJson,
} from './verifiedDirectory.ts';

// The three original pilot facilities; expectations below are written against them.
const RAW_FACILITIES = (
  JSON.parse(
    fs.readFileSync(new URL('./facilities.json', import.meta.url), 'utf8'),
  ) as RawSourceFacilityJson[]
).slice(0, 3);

const SEEDED = buildSeedFacilitiesFromSource(RAW_FACILITIES);

test('REGRESSION: searching from Dhaka never shows BITID Chattogram as nearby or automatic backup', () => {
  // Test all three Dhaka starting methods: GPS, area chooser, and dropped pin
  const shahbaghGps = { lat: 23.7389, lng: 90.3958 };

  const gpsRes = searchPublishedCare({
    facilities: SEEDED,
    originMode: 'gps',
    originCoords: shahbaghGps,
    districtFilter: 'all',
    radiusKm: 50,
  });

  assert.equal(gpsRes.hasActiveOrigin, true);
  assert.equal(gpsRes.nearbyResults.length, 1);
  assert.equal(gpsRes.primaryFacility?.facility.id, 'fac-dghs-66');
  assert.equal(gpsRes.backupFacility, null);
  assert.equal(
    gpsRes.nearbyResults.some((r) => r.facility.id === 'fac-dghs-2245'),
    false,
  );
  assert.equal(gpsRes.outsideRadiusCount, 2);

  // Choose area: Mirpur 10, Dhaka
  const areaRes = searchPublishedCare({
    facilities: SEEDED,
    originMode: 'area',
    originCoords: null,
    areaId: 'dhaka-mirpur',
    districtFilter: 'all',
    radiusKm: 25,
  });
  assert.equal(areaRes.primaryFacility?.facility.id, 'fac-dghs-66');
  assert.equal(areaRes.backupFacility, null);
  assert.equal(
    areaRes.nearbyResults.some((r) => r.facility.district === 'chattogram'),
    false,
  );

  // Drop pin for someone else in Jatrabari, Dhaka
  const pinRes = searchPublishedCare({
    facilities: SEEDED,
    originMode: 'pin',
    originCoords: { lat: 23.7104, lng: 90.4349 },
    districtFilter: 'all',
    radiusKm: 50,
  });
  assert.equal(pinRes.primaryFacility?.facility.id, 'fac-dghs-66');
  assert.equal(pinRes.backupFacility, null);
});

test('searching from or near BITID returns BITID as primary and Chattogram 250 Bed as genuine local backup', () => {
  const nearBitid = { lat: 22.393, lng: 91.759 };
  const res = searchPublishedCare({
    facilities: SEEDED,
    originMode: 'gps',
    originCoords: nearBitid,
    districtFilter: 'all',
    radiusKm: 25,
  });

  assert.equal(res.nearbyResults.length, 2);
  assert.equal(res.primaryFacility?.facility.id, 'fac-dghs-2245');
  assert.equal(res.backupFacility?.facility.id, 'fac-dghs-748');
  assert.equal(res.outsideRadiusCount, 1); // Dhaka IDH outside radius
  assert.equal(res.primaryFacility?.distanceKind, 'STRAIGHT_LINE');
});

test('searchPublishedCare uses road metrics only when provided and keeps unpublished drafts excluded', () => {
  const withDraft = [
    ...SEEDED,
    {
      ...SEEDED[0],
      id: 'fac-dhaka-draft',
      publicationState: 'DRAFT' as const,
      generalLat: 23.739,
      generalLng: 90.396,
    },
  ];

  const shahbagh = SEARCH_AREA_OPTIONS.find((a) => a.id === 'dhaka-shahbagh')!;
  const res = searchPublishedCare({
    facilities: withDraft,
    originMode: 'area',
    originCoords: null,
    areaId: shahbagh.id,
    districtFilter: 'all',
    radiusKm: 25,
    roadMetricsByFacilityId: {
      'fac-dghs-66': { durationMinutes: 22, distanceKm: 6.4 },
    },
  });

  assert.equal(res.nearbyResults.length, 1);
  assert.equal(res.primaryFacility?.distanceKind, 'ROAD');
  assert.equal(res.primaryFacility?.roadDurationMinutes, 22);
  assert.equal(res.primaryFacility?.distanceKm, 6.4);
  assert.ok(
    haversineDistanceKm(shahbagh.coords, {
      lat: SEEDED[1].generalLat,
      lng: SEEDED[1].generalLng,
    }) > 190,
  );
});
