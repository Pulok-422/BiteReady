import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOfficialFacilityDirectionsUrl,
  buildPrivateFacilityShareText,
  buildPrivateFacilityShareUrl,
  isGoogleMapsQuotaError,
  validatePublicModerationPayload,
} from './navigationUtils.ts';
import { createEmptyArrivalDetails } from './verifiedDirectory.ts';

test('directions URL prefers verified patient entrance when present', () => {
  const res = buildOfficialFacilityDirectionsUrl({
    generalLat: 23.77858,
    generalLng: 90.40622,
    arrivalDetails: {
      ...createEmptyArrivalDetails(),
      entranceLat: 23.77891,
      entranceLng: 90.40645,
      entranceSource: 'On-site gate verification',
    },
  });

  assert.equal(res.usedEntrancePin, true);
  assert.equal(res.destinationLat, 23.77891);
  assert.equal(res.destinationLng, 90.40645);
  assert.ok(res.url.startsWith('https://www.google.com/maps/dir/?'));
  assert.ok(res.url.includes('api=1'));
  assert.ok(res.url.includes('23.77891'));
  assert.ok(!res.url.includes('origin='));
});

test('directions URL falls back cleanly to general coordinates when entrance is unverified', () => {
  const res = buildOfficialFacilityDirectionsUrl({
    generalLat: 22.392,
    generalLng: 91.758,
    arrivalDetails: createEmptyArrivalDetails(),
  });

  assert.equal(res.usedEntrancePin, false);
  assert.equal(res.destinationLat, 22.392);
  assert.equal(res.destinationLng, 91.758);
  assert.ok(res.url.includes('22.392'));
});

test('private facility share URL strips user coordinates and keeps only tab, district, and facility', () => {
  const url = buildPrivateFacilityShareUrl(
    'https://biteready.example/?lat=23.75&lng=90.39&area=mohakhali',
    { id: 'fac-dghs-66', district: 'dhaka' },
  );

  assert.equal(
    url,
    'https://biteready.example/?tab=care&district=dhaka&facility=fac-dghs-66',
  );
  assert.ok(!url.includes('23.75'));
  assert.ok(!url.includes('90.39'));
  assert.ok(!url.includes('area='));
});

test('private facility share text highlights bilingual phone and verified URL without origin location', () => {
  const payload = buildPrivateFacilityShareText(
    {
      id: 'fac-dghs-66',
      name: {
        bn: 'ঢাকা সংক্রামক ব্যাধি হাসপাতাল',
        en: 'Dhaka Infectious Disease Hospital',
      },
      address: {
        bn: 'মহাখালী, বনানী, ঢাকা ১২১২',
        en: 'Mohakhali, Banani, Dhaka 1212',
      },
      district: 'dhaka',
      publicPhone: '+8801711366227',
      clinicPhone: '',
      arrivalDetails: {
        ...createEmptyArrivalDetails(),
        clinicCounterName: 'Rabies OPD Ground Floor',
      },
    },
    'bn',
    'https://biteready.example/?tab=care&district=dhaka&facility=fac-dghs-66',
  );

  assert.ok(payload.text.includes('+8801711366227'));
  assert.ok(payload.text.includes('Rabies OPD Ground Floor'));
});

test('moderation report validator caps notes at 400 chars and enforces valid facility IDs', () => {
  const invalid = validatePublicModerationPayload({
    facilityId: 'bad id!',
    reason: 'CLOSED',
    note: 'Closed',
  });
  assert.equal(invalid.ok, false);

  const longNote = 'x'.repeat(550);
  const valid = validatePublicModerationPayload({
    facilityId: 'fac-dghs-66',
    reason: 'REDIRECTED',
    note: `  ${longNote}  `,
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.reason, 'REDIRECTED');
  assert.equal(valid.note.length, 400);
});

test('quota detector matches quota errors only and ignores empty route results', () => {
  assert.equal(isGoogleMapsQuotaError(new Error('RESOURCE_EXHAUSTED')), true);
  assert.equal(isGoogleMapsQuotaError(new Error('OverQuotaMapError')), true);
  assert.equal(isGoogleMapsQuotaError(new Error('ZERO_RESULTS')), false);
  assert.equal(isGoogleMapsQuotaError(new Error('Network offline')), false);
});
