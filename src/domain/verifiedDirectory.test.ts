import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  buildRecheckQueue,
  buildSeedFacilitiesFromSource,
  evaluateAvailabilityStatus,
  InMemoryDirectoryWorkflowStore,
  previewDirectoryImport,
  type RawSourceFacilityJson,
  validatePublishReadinessForRecord,
} from './verifiedDirectory.ts';

// The three original pilot facilities; expectations below are written against them.
const RAW_FACILITIES = (
  JSON.parse(
    fs.readFileSync(new URL('./facilities.json', import.meta.url), 'utf8'),
  ) as RawSourceFacilityJson[]
).slice(0, 3);

test('buildSeedFacilitiesFromSource preserves real registry codes and keeps unverified fields strictly UNKNOWN', () => {
  const seeded = buildSeedFacilitiesFromSource(RAW_FACILITIES);
  assert.equal(seeded.length, 3);

  const dhakaIdh = seeded.find((f) => f.district === 'dhaka')!;
  assert.equal(dhakaIdh.dghsCode, '66');
  assert.equal(dhakaIdh.capabilities.vaccination.status, 'DOCUMENTED');
  assert.equal(dhakaIdh.capabilities.rig.status, 'UNKNOWN');
  assert.equal(dhakaIdh.availability.vaccination.status, 'UNKNOWN');
  assert.equal(dhakaIdh.clinicPhone, '');
  assert.equal(dhakaIdh.arrivalDetails.entranceLat, null);
  assert.equal(dhakaIdh.arrivalDetails.entranceLng, null);
});

test('evaluateAvailabilityStatus distinguishes expired/unknown (CALL_TO_CONFIRM) from confirmed stockout (CONFIRMED_UNAVAILABLE)', () => {
  const unknown = evaluateAvailabilityStatus(
    { status: 'UNKNOWN', source: '', checkedAt: '', expiresAt: '', hoursText: '' },
    '2026-11-21',
  );
  assert.equal(unknown.effectiveStatus, 'CALL_TO_CONFIRM');

  const expiredAvailable = evaluateAvailabilityStatus(
    {
      status: 'AVAILABLE',
      source: 'Duty desk',
      checkedAt: '2026-11-10',
      expiresAt: '2026-11-18',
      hoursText: '8am-2pm',
    },
    '2026-11-21',
  );
  assert.equal(expiredAvailable.effectiveStatus, 'CALL_TO_CONFIRM');
  assert.equal(expiredAvailable.isExpired, true);

  const confirmedOut = evaluateAvailabilityStatus(
    {
      status: 'UNAVAILABLE',
      source: 'Pharmacy desk',
      checkedAt: '2026-11-21',
      expiresAt: '2026-11-24',
      hoursText: '8am-2pm',
    },
    '2026-11-21',
  );
  assert.equal(confirmedOut.effectiveStatus, 'CONFIRMED_UNAVAILABLE');
  assert.equal(confirmedOut.reason, 'CONFIRMED_STOCKOUT');
});

test('unauthorized user or editor cannot publish; failed publish logs audit entry and preserves existing published version', () => {
  const seeded = buildSeedFacilitiesFromSource(RAW_FACILITIES);
  const store = new InMemoryDirectoryWorkflowStore(
    [
      { uid: 'editor-1', role: 'editor' },
      { uid: 'pub-1', role: 'publisher' },
    ],
    seeded,
  );

  // 1. Unregistered user blocked from saving drafts
  const noRoleResult = store.saveDraft(
    { uid: 'outsider-1', email: 'outsider@example.com' },
    seeded[0],
  );
  assert.equal(noRoleResult.ok, false);
  assert.equal(noRoleResult.errorCode, 'UNAUTHORIZED_ROLE');

  // 2. Editor saves a modified draft (changes stay isolated from public published store)
  const originalPublishedPhone = store.published.get('fac-dghs-66')!.publicPhone;
  const editedDraft = structuredClone(seeded[0]);
  editedDraft.publicPhone = '+8801700000099';
  const draftRes = store.saveDraft(
    { uid: 'editor-1', email: 'editor@biteready.bd' },
    editedDraft,
    true,
  );
  assert.equal(draftRes.ok, true);
  assert.equal(store.published.get('fac-dghs-66')!.publicPhone, originalPublishedPhone);

  // 3. Editor cannot publish -> PUBLISH_FAILED audit entry, published version untouched
  const editorPublishRes = store.publishFacility(
    { uid: 'editor-1', email: 'editor@biteready.bd' },
    'fac-dghs-66',
  );
  assert.equal(editorPublishRes.ok, false);
  assert.equal(editorPublishRes.errorCode, 'UNAUTHORIZED_PUBLISH');
  assert.equal(store.published.get('fac-dghs-66')!.publicPhone, originalPublishedPhone);

  // 4. Publisher attempting to publish invalid/unverified documented RIG claim fails & keeps previous published doc
  const invalidDraft = structuredClone(editedDraft);
  invalidDraft.capabilities.rig = {
    status: 'DOCUMENTED',
    evidenceSource: '',
    reviewer: '',
    verifiedAt: '',
    reviewDueDate: '',
    notes: '',
  };
  store.saveDraft({ uid: 'pub-1', email: 'pub@biteready.bd' }, invalidDraft);
  const badPubRes = store.publishFacility(
    { uid: 'pub-1', email: 'pub@biteready.bd' },
    'fac-dghs-66',
  );
  assert.equal(badPubRes.ok, false);
  assert.equal(badPubRes.errorCode, 'VALIDATION_FAILED');
  assert.equal(store.published.get('fac-dghs-66')!.publicPhone, originalPublishedPhone);
  assert.ok(store.auditLogs.some((a) => a.action === 'PUBLISH_FAILED'));

  // 5. Fix evidence and publish succeeds -> updates published store
  invalidDraft.capabilities.rig = {
    status: 'DOCUMENTED',
    evidenceSource: 'https://dghs.gov.bd/rig-note',
    reviewer: 'Dr. Reviewer',
    verifiedAt: '2026-11-21',
    reviewDueDate: '2027-02-21',
    notes: 'Confirmed by circular',
  };
  store.saveDraft({ uid: 'pub-1', email: 'pub@biteready.bd' }, invalidDraft);
  const goodPubRes = store.publishFacility(
    { uid: 'pub-1', email: 'pub@biteready.bd' },
    'fac-dghs-66',
  );
  assert.equal(goodPubRes.ok, true);
  assert.equal(store.published.get('fac-dghs-66')!.publicPhone, '+8801700000099');
  assert.equal(store.published.get('fac-dghs-66')!.capabilities.rig.status, 'DOCUMENTED');
});

test('validatePublishReadinessForRecord rejects undocumented claims with missing reviewer/timestamps or unmatched entrance coords', () => {
  const seeded = buildSeedFacilitiesFromSource(RAW_FACILITIES);
  const invalid = structuredClone(seeded[0]);
  invalid.arrivalDetails.entranceLat = 23.7785;
  invalid.arrivalDetails.entranceLng = null;

  const res = validatePublishReadinessForRecord(invalid);
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.includes('entrance coordinates')));
});

test('previewDirectoryImport flags duplicate DGHS codes, ambiguous matches, invalid coords, and missing registry evidence without inferring services', () => {
  const existing = buildSeedFacilitiesFromSource(RAW_FACILITIES);
  const csv = [
    'id,dghs_code,name_en,name_bn,locality_en,locality_bn,address_en,address_bn,district,upazila,lat,lng,public_phone,registry_url',
    // Valid new Dhaka candidate
    'fac-dghs-9001,009001,Dhaka Medical College Hospital,ঢাকা মেডিকেল কলেজ হাসপাতাল,Ramna,রমনা,Secretariat Rd,সচিবালয় রোড,dhaka,Ramna,23.7258,90.3976,+880255165001,https://hris.mohfw.gov.bd/public/facility-registry/facilities/9001',
    // Duplicate DGHS code (66), ambiguous name in dhaka, missing registry
    'fac-new-dup,66,Infectious Disease Hospital,সংক্রামক ব্যাধি হাসপাতাল,Mohakhali,মহাখালী,Mohakhali Dhaka,মহাখালী ঢাকা,dhaka,Banani,23.77,90.40,+8801711000000,',
    // Invalid coordinates
    'fac-bad-coords,7777,Savar UHC,সাভার উপজেলা স্বাস্থ্য কমপ্লেক্স,Savar,সাভার,Savar Dhaka,সাভার ঢাকা,dhaka,Savar,999,abc,+8801711222333,https://hris.mohfw.gov.bd/facilities/7777',
  ].join('\n');

  const preview = previewDirectoryImport(csv, existing);
  assert.equal(preview.totalRows, 3);
  assert.equal(preview.validCandidates.length, 1);
  assert.equal(preview.validCandidates[0].dghsCode, '009001');
  assert.equal(preview.validCandidates[0].publicationState, 'DRAFT');
  assert.equal(preview.validCandidates[0].capabilities.vaccination.status, 'UNKNOWN');

  assert.ok(preview.issues.some((i) => i.rowNumber === 3 && i.code === 'DUPLICATE_DGHS_CODE'));
  assert.ok(preview.issues.some((i) => i.rowNumber === 3 && i.code === 'AMBIGUOUS_NAME_MATCH'));
  assert.ok(preview.issues.some((i) => i.rowNumber === 3 && i.code === 'MISSING_REGISTRY_EVIDENCE'));
  assert.ok(preview.issues.some((i) => i.rowNumber === 4 && i.code === 'INVALID_COORDINATES'));
});

test('buildRecheckQueue prioritizes sole district/area options above multi-facility district records', () => {
  const seeded = buildSeedFacilitiesFromSource(RAW_FACILITIES);
  // Seeded has 1 Dhaka facility (sole option in dhaka) and 2 Chattogram facilities
  const queue = buildRecheckQueue(seeded, '2026-11-21');
  assert.equal(queue[0].facilityId, 'fac-dghs-66');
  assert.equal(queue[0].soleAreaOption, true);
  assert.ok(queue[0].priorityScore > queue[1].priorityScore);
});
