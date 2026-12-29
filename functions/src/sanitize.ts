/** Gemini output is built from arbitrary web pages, so nothing in it is trusted before it is stored. */

const SHORTAGE_TYPES = ['VACCINE', 'RIG', 'BOTH', 'UNCLEAR'] as const;
const CONFIDENCES = ['HIGH', 'MEDIUM', 'LOW'] as const;
const NEWS_TAGS = ['shortage', 'deaths', 'policy', 'science', 'alert'] as const;

export interface ShortageSignal {
  district: string;
  division: string;
  facility: string;
  shortage_type: (typeof SHORTAGE_TYPES)[number];
  confidence: (typeof CONFIDENCES)[number];
  source_url: string;
  source_title: string;
  source_date: string; // YYYY-MM-DD or empty
  summary_en: string;
  summary_bn: string;
  is_shortage: boolean; // false = resolved / restocked
}

export interface NewsArticleFields {
  titleEn: string;
  titleBn: string;
  source: string;
  date: string;
  url: string;
  summaryEn: string;
  summaryBn: string;
  tag: (typeof NEWS_TAGS)[number];
}

type Raw = Record<string, unknown>;

const text = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

const isoDate = (value: unknown): string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
    ? value
    : '';

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function webUrl(value: unknown): string {
  try {
    const url = new URL(text(value, 2048));
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

const objects = (value: unknown): Raw[] =>
  Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') : [];

export function cleanSignals(raw: unknown): ShortageSignal[] {
  return objects(raw)
    .map((s) => ({
      district: text(s.district, 64),
      division: text(s.division, 64),
      facility: text(s.facility, 200),
      shortage_type: oneOf(s.shortage_type, SHORTAGE_TYPES, 'UNCLEAR'),
      confidence: oneOf(s.confidence, CONFIDENCES, 'LOW'),
      source_url: webUrl(s.source_url),
      source_title: text(s.source_title, 300),
      source_date: isoDate(s.source_date),
      summary_en: text(s.summary_en, 1000),
      summary_bn: text(s.summary_bn, 1000),
      is_shortage: s.is_shortage === true,
    }))
    .filter((s) => s.district && s.facility && s.source_url);
}

export function cleanArticles(raw: unknown, today: string): NewsArticleFields[] {
  return objects(raw)
    .map((a) => ({
      titleEn: text(a.titleEn, 300),
      titleBn: text(a.titleBn, 300),
      source: text(a.source, 100) || 'News',
      date: isoDate(a.date) || today,
      url: webUrl(a.url),
      summaryEn: text(a.summaryEn, 1000),
      summaryBn: text(a.summaryBn, 1000),
      tag: oneOf(a.tag, NEWS_TAGS, 'policy'),
    }))
    .filter((a) => a.url && a.titleEn);
}
