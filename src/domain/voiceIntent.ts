import type { VoiceIntent } from './types';

export const ALLOWED_VOICE_INTENTS: readonly VoiceIntent[] = [
  'OPEN_BITE_CARD',
  'FIND_CARE',
  'OPEN_PRACTICE',
  'UNKNOWN',
] as const;

export function validateVoiceIntent(raw: unknown): VoiceIntent {
  if (typeof raw !== 'string') {
    return 'UNKNOWN';
  }
  const normalized = raw.trim().toUpperCase();
  if ((ALLOWED_VOICE_INTENTS as readonly string[]).includes(normalized)) {
    return normalized as VoiceIntent;
  }
  return 'UNKNOWN';
}

export interface VoiceProposalInfo {
  intent: VoiceIntent;
  screenTitleBn: string;
  explanationBn: string;
  confirmLabelBn: string;
}

export function getVoiceProposalInfo(intent: VoiceIntent): VoiceProposalInfo {
  switch (intent) {
    case 'OPEN_BITE_CARD':
      return {
        intent,
        screenTitleBn: 'তাৎক্ষণিক করণীয় কার্ড (কামড় বা আঁচড়)',
        explanationBn:
          'মনে হচ্ছে আপনি কুকুরের কামড় বা আঁচড়ের পর জরুরি করণীয় জানতে চাইছেন। নিশ্চিত করলে অনুমোদিত বাংলা করণীয় কার্ড খোলা হবে।',
        confirmLabelBn: 'হ্যাঁ, করণীয় কার্ড খুলুন',
      };
    case 'FIND_CARE':
      return {
        intent,
        screenTitleBn: 'কাছের চিকিৎসাকেন্দ্র খুঁজুন',
        explanationBn:
          'মনে হচ্ছে আপনি কাছের হাসপাতাল বা চিকিৎসাকেন্দ্র খুঁজতে চাইছেন। নিশ্চিত করলে ডিরেক্টরি স্ক্রিন খোলা হবে।',
        confirmLabelBn: 'হ্যাঁ, চিকিৎসাকেন্দ্র দেখুন',
      };
    case 'OPEN_PRACTICE':
      return {
        intent,
        screenTitleBn: 'আগে থেকে অনুশীলন ও প্রতিরোধ পাঠ',
        explanationBn:
          'মনে হচ্ছে আপনি প্রতিরোধমূলক পাঠ বা অনুশীলন প্রশ্ন দেখতে চাইছেন। নিশ্চিত করলে অনুশীলন স্ক্রিন খোলা হবে।',
        confirmLabelBn: 'হ্যাঁ, অনুশীলন খুলুন',
      };
    case 'UNKNOWN':
    default:
      return {
        intent: 'UNKNOWN',
        screenTitleBn: 'নির্দেশনা স্পষ্ট নয়',
        explanationBn:
          'আপনার কথাটি স্পষ্টভাবে বোঝা যায়নি বা এটি অ্যাপের স্ক্রিন নেভিগেশনের সাথে মেলেনি। আপনি নিচের বাটন থেকে সরাসরি স্ক্রিন বেছে নিতে পারেন।',
        confirmLabelBn: 'ঠিক আছে',
      };
  }
}

/**
 * EXPLICITLY MARKED MOCK DEMO INTENT CLASSIFIER
 * Used only in the clearly labelled "ডেমো ভয়েস সিমুলেশন" test harness when
 * evaluating voice edge cases without live microphone/API access.
 */
export function classifyMockVoiceUtterance(utterance: string): {
  intent: VoiceIntent;
  isMockDemo: true;
  simulatedMistakeNoteBn?: string;
} {
  const text = utterance.toLowerCase().trim();
  if (!text || text.includes('কোলাহল') || text.includes('noise') || text.includes('***')) {
    return { intent: 'UNKNOWN', isMockDemo: true };
  }

  // Scratch without bite MUST still route to the bite/scratch action card
  if (
    text.includes('আঁচড়') ||
    text.includes('scratch') ||
    text.includes('কামড়') ||
    text.includes('bite') ||
    text.includes('ধোব') ||
    text.includes('পানি') ||
    text.includes('সাবান')
  ) {
    return { intent: 'OPEN_BITE_CARD', isMockDemo: true };
  }

  if (
    text.includes('হাসপাতাল') ||
    text.includes('কেন্দ্র') ||
    text.includes('টিকা') ||
    text.includes('hospital') ||
    text.includes('clinic') ||
    text.includes('vaccine') ||
    text.includes('কোথায়')
  ) {
    return { intent: 'FIND_CARE', isMockDemo: true };
  }

  if (
    text.includes('অনুশীলন') ||
    text.includes('শিখতে') ||
    text.includes('প্রতিরোধ') ||
    text.includes('practice') ||
    text.includes('quiz')
  ) {
    return { intent: 'OPEN_PRACTICE', isMockDemo: true };
  }

  return { intent: 'UNKNOWN', isMockDemo: true };
}
