import type { OfflinePackPayload, OfflinePackStatus } from './types';

export const OFFLINE_PACK_STORAGE_KEY = 'biteready_active_offline_pack_v1';
export const OFFLINE_AUDIO_CACHE_NAME = 'biteready-offline-audio-v1';

export interface PackValidationResult {
  valid: boolean;
  reason?: string;
}

export function validateOfflinePackCandidate(
  candidate: unknown,
): PackValidationResult {
  if (!candidate || typeof candidate !== 'object') {
    return { valid: false, reason: 'প্যাকের গঠন সঠিক নয় (অবজেক্ট পাওয়া যায়নি)।' };
  }

  const p = candidate as Partial<OfflinePackPayload>;

  if (!p.version || typeof p.version !== 'string') {
    return { valid: false, reason: 'প্যাকের সংস্করণ (version) অনুপস্থিত।' };
  }

  if (!p.generatedDate || !/^\d{4}-\d{2}-\d{2}/.test(p.generatedDate)) {
    return { valid: false, reason: 'প্যাক তৈরির তারিখ সঠিক নয়।' };
  }

  if (!p.snapshot || !Array.isArray(p.snapshot.facilities) || !Array.isArray(p.snapshot.services)) {
    return { valid: false, reason: 'ডিরেক্টরি স্ন্যাপশট অসম্পূর্ণ বা ক্ষতিগ্রস্ত।' };
  }

  if (p.snapshot.facilities.length === 0) {
    return { valid: false, reason: 'ডিরেক্টরি স্ন্যাপশটে কোনো চিকিৎসাকেন্দ্র নেই।' };
  }

  const hasInvalidFacility = p.snapshot.facilities.some(
    (f) => !f.id || !f.localizedName || typeof f.dghsCode !== 'string',
  );
  if (hasInvalidFacility) {
    return { valid: false, reason: 'একটি বা একাধিক চিকিৎসাকেন্দ্রের তথ্য অসম্পূর্ণ।' };
  }

  if (
    !p.reviewedContent ||
    !p.reviewedContent.actionCardTitleBn ||
    !Array.isArray(p.reviewedContent.actionSteps) ||
    p.reviewedContent.actionSteps.length === 0
  ) {
    return { valid: false, reason: 'অনুমোদিত করণীয় কার্ডের তথ্য অসম্পূর্ণ।' };
  }

  if (p.audioUrl && !p.audioVerified) {
    return {
      valid: false,
      reason: 'অফলাইন অডিও ফাইলটি যাচাই করা যায়নি; প্যাক সক্রিয় করা হয়নি।',
    };
  }

  return { valid: true };
}

export function applyPackRefreshResult(
  currentStatus: OfflinePackStatus,
  candidateResult:
    | { ok: true; payload: OfflinePackPayload; savedAtIso: string }
    | { ok: false; errorBn: string },
): OfflinePackStatus {
  if (!candidateResult.ok) {
    // Keep the previous complete pack intact after a failed refresh!
    return {
      ...currentStatus,
      lastErrorBn: candidateResult.errorBn,
      lastSuccessBn: null,
    };
  }

  const validation = validateOfflinePackCandidate(candidateResult.payload);
  if (!validation.valid) {
    return {
      ...currentStatus,
      lastErrorBn:
        validation.reason ??
        'নতুন অফলাইন প্যাক যাচাইয়ে ব্যর্থ হয়েছে; আগের সম্পূর্ণ প্যাকটি অপরিবর্তিত রাখা হয়েছে।',
      lastSuccessBn: null,
    };
  }

  return {
    hasActivePack: true,
    activePack: candidateResult.payload,
    savedAtIso: candidateResult.savedAtIso,
    lastErrorBn: null,
    lastSuccessBn: `অফলাইন প্যাক সফলভাবে সংরক্ষিত ও যাচাইকৃত হয়েছে (সংস্করণ: ${candidateResult.payload.version})।`,
  };
}

export function formatSnapshotAgeBn(
  generatedDateIso: string,
  nowDate: Date = new Date(),
): string {
  const parsed = new Date(generatedDateIso);
  if (Number.isNaN(parsed.getTime())) {
    return 'তারিখ অজানা';
  }
  const diffMs = nowDate.getTime() - parsed.getTime();
  if (diffMs < 0) {
    return `স্ন্যাপশটের তারিখ: ${generatedDateIso.slice(0, 10)}`;
  }
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 1) {
    return '১ ঘণ্টারও কম আগে হালনাগাদ';
  }
  if (hours < 24) {
    return `${hours} ঘণ্টা আগে হালনাগাদ`;
  }
  const days = Math.floor(hours / 24);
  return `${days} দিন আগে হালনাগাদ (${generatedDateIso.slice(0, 10)})`;
}
