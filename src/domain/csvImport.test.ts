import test from 'node:test';
import assert from 'node:assert/strict';
import {
  importFacilitiesFromCsv,
  importServicesFromCsv,
  inspectCsvHeaders,
} from './csvImport.ts';

test('inspectCsvHeaders detects headers without mutating or inferring services', () => {
  const csv = [
    'id,dghs_code,localized_name,locality,address,lat,lng,public_phone,identity_source,hospital_type,beds',
    'f1,001234,ঢাকা নমুনা হাসপাতাল,শাহবাগ,সড়ক-১,23.738,90.395,01700000000,DGHS Registry,Medical College,500',
  ].join('\n');

  const inspection = inspectCsvHeaders(csv, [
    'id',
    'dghs_code',
    'localized_name',
    'locality',
    'address',
    'lat',
    'lng',
    'identity_source',
  ]);

  assert.ok(inspection.headers.includes('hospital_type'));
  assert.equal(inspection.detectedColumns.missingSuggested.length, 0);

  const imported = importFacilitiesFromCsv(csv);
  assert.equal(imported.errors.length, 0);
  assert.equal(imported.validCandidates.length, 1);
  // Preserves leading zeros in dghsCode as text and starts as DRAFT identity candidate only
  assert.equal(imported.validCandidates[0].dghsCode, '001234');
  assert.equal(imported.validCandidates[0].publicationState, 'DRAFT');
  assert.equal('services' in imported.validCandidates[0], false);
});

test('importFacilitiesFromCsv emits human-readable errors for duplicate IDs, invalid coordinates, and missing identity_source', () => {
  const badCsv = [
    'id,dghs_code,localized_name,locality,address,lat,lng,public_phone,identity_source',
    'f1,001,কেন্দ্র ১,মিরপুর,ঠিকানা ১,23.81,90.36,01711,DGHS',
    'f1,002,ডুপ্লিকেট কেন্দ্র,মিরপুর,ঠিকানা ২,23.82,90.37,01712,DGHS',
    'f3,003,ভুল স্থানাঙ্ক কেন্দ্র,উত্তরা,ঠিকানা ৩,99.5,abc,01713,',
  ].join('\n');

  const res = importFacilitiesFromCsv(badCsv);
  assert.equal(res.validCandidates.length, 1);
  assert.ok(res.errors.some((e) => e.rowNumber === 3 && e.message.includes('ডুপ্লিকেট')));
  assert.ok(res.errors.some((e) => e.rowNumber === 4 && e.field === 'coordinates'));
  assert.ok(res.errors.some((e) => e.rowNumber === 4 && e.field === 'identity_source'));
});

test('importServicesFromCsv rejects duplicate service records, missing evidence, and inconsistent dates', () => {
  const knownIds = new Set(['f1']);
  const serviceCsv = [
    'id,facility_id,service_type,evidence_source,verification_date,review_due_date,documented_hours,stock_status,stock_updated_at,stock_expires_at,stock_source',
    's1,f1,VACCINE,DGHS Log 1,2026-11-01,2027-02-01,8am-4pm,IN_STOCK,2026-11-10,2026-11-20,Pharmacy',
    's2,f1,VACCINE,DGHS Log 2,2026-11-02,2027-02-02,8am-4pm,,,,',
    's3,f1,ASSESSMENT,,2026-11-10,2026-10-01,24h,,,,',
    's4,f1,IMMUNOGLOBULIN,DGHS Log 3,2026-11-01,2027-02-01,9am-2pm,IN_STOCK,2026-11-15,2026-11-10,ColdChain',
  ].join('\n');

  const res = importServicesFromCsv(serviceCsv, knownIds);
  assert.equal(res.validServices.length, 1);
  // s2: duplicate (f1, VACCINE)
  assert.ok(res.errors.some((e) => e.rowNumber === 3 && e.message.includes('ডুপ্লিকেট')));
  // s3: missing evidence_source & review_due_date < verification_date
  assert.ok(res.errors.some((e) => e.rowNumber === 4 && e.field === 'evidence_source'));
  assert.ok(res.errors.some((e) => e.rowNumber === 4 && e.field === 'review_due_date'));
  // s4: stock_expires_at < stock_updated_at
  assert.ok(res.errors.some((e) => e.rowNumber === 5 && e.field === 'stock_expires_at'));
});
