/** Prompts and output validation for the server-side AI checks. Browser code imports types only. */

const CATEGORIES = ['I', 'II', 'III', 'UNKNOWN'] as const;
const URGENCIES = ['LOW', 'MODERATE', 'HIGH', 'EMERGENCY'] as const;
const CONFIDENCES = ['HIGH', 'MEDIUM', 'LOW'] as const;
const URGENCY_LEVELS = ['SEEK_EMERGENCY', 'SEEK_CARE_TODAY', 'MONITOR', 'NORMAL'] as const;

export const MAX_AI_TEXT_LENGTH = 500;

export interface TriageResult {
  category: (typeof CATEGORIES)[number];
  urgency: (typeof URGENCIES)[number];
  summaryEn: string;
  summaryBn: string;
  nextStepEn: string;
  nextStepBn: string;
  seekCareNow: boolean;
  rigIndicated: boolean;
  confidence: (typeof CONFIDENCES)[number];
}

export interface SymptomResult {
  urgencyLevel: (typeof URGENCY_LEVELS)[number];
  summaryEn: string;
  summaryBn: string;
  actionEn: string;
  actionBn: string;
  rabiesRiskFlag: boolean;
}

export function buildTriagePrompt(description: string): string {
  return `You are a rabies post-exposure prophylaxis (PEP) triage assistant trained on WHO guidelines.

A person in Bangladesh has described an animal exposure. Classify it and advise.

WHO bite categories:
- Category I: touching/feeding animals, licks on intact skin → no PEP needed
- Category II: nibbling of uncovered skin, minor scratches without bleeding → PEP needed (vaccine only)
- Category III: single or multiple transdermal bites/scratches, contamination of mucous membrane, bat contact → PEP + RIG needed immediately

User's description: "${description}"

Respond ONLY with valid JSON. No markdown, no explanation:
{
  "category": "I" | "II" | "III" | "UNKNOWN",
  "urgency": "LOW" | "MODERATE" | "HIGH" | "EMERGENCY",
  "summaryEn": "1-sentence assessment in English",
  "summaryBn": "1-sentence assessment in Bangla",
  "nextStepEn": "What to do right now, in English (1-2 sentences)",
  "nextStepBn": "এখনই কী করবেন, বাংলায় (১-২ বাক্য)",
  "seekCareNow": true | false,
  "rigIndicated": true | false,
  "confidence": "HIGH" | "MEDIUM" | "LOW"
}

If the description is too vague to classify, use UNKNOWN and LOW confidence.
Never discourage seeking care — when in doubt, recommend assessment.`;
}

export function buildSymptomPrompt(symptoms: string, daysSinceBite: unknown): string {
  const days = Number(daysSinceBite);
  const daysText =
    daysSinceBite !== '' && Number.isInteger(days) && days >= 0 && days <= 365
      ? String(days)
      : 'unknown';
  return `You are a rabies PEP follow-up assistant. A person in Bangladesh received animal bite treatment.

Days since bite/exposure: ${daysText}
Current symptoms they describe: "${symptoms}"

Rabies symptoms to watch for: hydrophobia (fear of water), aerophobia (fear of air/wind), fever, headache, itching/pain at wound site, confusion, agitation, paralysis, difficulty swallowing. Incubation is typically 1-3 months but can be faster for head/neck bites.

Assess urgency:
- SEEK_EMERGENCY: any neurological symptoms (hydrophobia, aerophobia, paralysis, confusion, agitation) → rabies onset possible, seek emergency care
- SEEK_CARE_TODAY: fever, headache, wound site symptoms, missed PEP dose
- MONITOR: mild general symptoms, no concerning signs
- NORMAL: no symptoms or only minor unrelated issues

Respond ONLY with valid JSON:
{
  "urgencyLevel": "SEEK_EMERGENCY" | "SEEK_CARE_TODAY" | "MONITOR" | "NORMAL",
  "summaryEn": "1-sentence assessment",
  "summaryBn": "1-sentence assessment in Bangla",
  "actionEn": "What to do right now (1-2 sentences)",
  "actionBn": "এখনই কী করবেন (১-২ বাক্য)",
  "rabiesRiskFlag": true | false
}`;
}

function parseObject(raw: string, textKeys: string[], flagKeys: string[]): Record<string, unknown> {
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```\s*$/, '');
  const data = JSON.parse(cleaned) as Record<string, unknown>;
  if (
    !textKeys.every((key) => typeof data?.[key] === 'string') ||
    !flagKeys.every((key) => typeof data?.[key] === 'boolean')
  ) {
    throw new Error('Unexpected AI response shape');
  }
  return data;
}

function assertOneOf(value: unknown, allowed: readonly string[]) {
  if (!allowed.includes(value as string)) throw new Error('Unexpected AI response value');
}

/** Throws on anything malformed: a medical answer is shown whole or not at all. */
export function parseTriageResult(raw: string): TriageResult {
  const data = parseObject(
    raw,
    ['summaryEn', 'summaryBn', 'nextStepEn', 'nextStepBn'],
    ['seekCareNow', 'rigIndicated'],
  );
  assertOneOf(data.category, CATEGORIES);
  assertOneOf(data.urgency, URGENCIES);
  assertOneOf(data.confidence, CONFIDENCES);
  return data as unknown as TriageResult;
}

export function parseSymptomResult(raw: string): SymptomResult {
  const data = parseObject(
    raw,
    ['summaryEn', 'summaryBn', 'actionEn', 'actionBn'],
    ['rabiesRiskFlag'],
  );
  assertOneOf(data.urgencyLevel, URGENCY_LEVELS);
  return data as unknown as SymptomResult;
}
