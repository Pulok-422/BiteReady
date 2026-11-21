import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyMockVoiceUtterance,
  getVoiceProposalInfo,
  validateVoiceIntent,
} from './voiceIntent.ts';
import {
  applyPackRefreshResult,
  validateOfflinePackCandidate,
} from './offlinePack.ts';
import {
  createDemoSnapshot,
  DEMO_REFERENCE_DATE,
  DEMO_REVIEWED_CONTENT,
} from './testFixtures.ts';
import type { OfflinePackPayload, OfflinePackStatus } from './types.ts';

test('validateVoiceIntent restricts outputs strictly to the 4 allowed enum values', () => {
  assert.equal(validateVoiceIntent('OPEN_BITE_CARD'), 'OPEN_BITE_CARD');
  assert.equal(validateVoiceIntent(' find_care '), 'FIND_CARE');
  assert.equal(validateVoiceIntent('OPEN_PRACTICE'), 'OPEN_PRACTICE');
  assert.equal(validateVoiceIntent('TAKE_VACCINE_NOW'), 'UNKNOWN');
  assert.equal(validateVoiceIntent(null), 'UNKNOWN');
});

test('mock voice harness handles scratch-without-bite, Bangla-English switching, noisy input, and unrelated speech', () => {
  // "কামড়ায়নি, আঁচড় দিয়েছে" -> must propose Bite/Scratch Action Card
  assert.equal(
    classifyMockVoiceUtterance('কুকুর কামড়ায়নি, আঁচড় দিয়েছে').intent,
    'OPEN_BITE_CARD',
  );
  // Bangla-English switching
  assert.equal(
    classifyMockVoiceUtterance('Dhaka তে nearest hospital কোথায়?').intent,
    'FIND_CARE',
  );
  // Noisy & unrelated input -> UNKNOWN
  assert.equal(
    classifyMockVoiceUtterance('*** কোলাহল ***').intent,
    'UNKNOWN',
  );
  assert.equal(
    classifyMockVoiceUtterance('আজকের আবহাওয়া কেমন?').intent,
    'UNKNOWN',
  );

  const proposal = getVoiceProposalInfo('OPEN_BITE_CARD');
  assert.ok(proposal.screenTitleBn.includes('করণীয়'));
});

test('offline pack validation rejects corrupt candidates and preserves previous complete pack after failed refresh', () => {
  const validPayload: OfflinePackPayload = {
    version: 'v1',
    generatedDate: DEMO_REFERENCE_DATE,
    contentDate: DEMO_REFERENCE_DATE,
    snapshot: createDemoSnapshot(),
    reviewedContent: DEMO_REVIEWED_CONTENT,
    audioUrl: '/audio/bite-action-bn.wav',
    audioVerified: true,
  };

  assert.equal(validateOfflinePackCandidate(validPayload).valid, true);

  const initial: OfflinePackStatus = {
    hasActivePack: false,
    activePack: null,
    savedAtIso: null,
    lastErrorBn: null,
    lastSuccessBn: null,
  };

  const saved = applyPackRefreshResult(initial, {
    ok: true,
    payload: validPayload,
    savedAtIso: '2026-11-21T10:00:00Z',
  });
  assert.equal(saved.hasActivePack, true);
  assert.equal(saved.activePack?.version, 'v1');
  assert.ok(saved.lastSuccessBn);

  // Now simulate a failed refresh (network error or corrupt candidate)
  const afterNetworkFail = applyPackRefreshResult(saved, {
    ok: false,
    errorBn: 'নেটওয়ার্ক ত্রুটি — আগের সম্পূর্ণ অফলাইন প্যাকটি রাখা হয়েছে।',
  });
  assert.equal(afterNetworkFail.hasActivePack, true);
  assert.equal(afterNetworkFail.activePack?.version, 'v1');
  assert.ok(afterNetworkFail.lastErrorBn);

  // Simulate corrupt candidate pack (empty facilities)
  const corruptCandidate: OfflinePackPayload = {
    ...validPayload,
    version: 'v2-corrupt',
    snapshot: { ...validPayload.snapshot, facilities: [] },
  };
  const afterCorrupt = applyPackRefreshResult(saved, {
    ok: true,
    payload: corruptCandidate,
    savedAtIso: '2026-11-21T11:00:00Z',
  });
  assert.equal(afterCorrupt.hasActivePack, true);
  assert.equal(afterCorrupt.activePack?.version, 'v1');
  assert.ok(afterCorrupt.lastErrorBn?.includes('চিকিৎসাকেন্দ্র নেই'));
});
