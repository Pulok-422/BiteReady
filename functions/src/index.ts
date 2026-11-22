/**
 * BiteReady Cloud Functions
 *
 * Functions:
 * 1. shortageMonitor   – daily cron: Gemini + Search grounding → shortage signals → shortages_queue
 * 2. recordPageView    – callable: increment daily page-view counters
 * 3. recordInstall     – callable: track PWA installs
 * 4. fetchWHODeaths    – monthly cron: WHO GHO API → rabies deaths by year → liveStats/whoDeaths
 * 5. fetchOWIDRegional – weekly cron: Our World in Data CSV → regional comparison → liveStats/owid
 * 6. fetchNewsArticles – daily cron: Gemini + Search → structured news articles → news_feed collection
 *
 * Deploy:  firebase deploy --only functions
 * Secrets: firebase functions:secrets:set GEMINI_API_KEY
 */

import * as admin from 'firebase-admin';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { GoogleGenAI } from '@google/genai';
import { FieldValue } from 'firebase-admin/firestore';

admin.initializeApp();
const db = admin.firestore();

const GEMINI_API_KEY = defineSecret('GEMINI_API_KEY');

// ─────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────

interface ShortageSignal {
  district: string;
  division: string;
  facility: string;
  shortage_type: 'VACCINE' | 'RIG' | 'BOTH' | 'UNCLEAR';
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  source_url: string;
  source_title: string;
  source_date: string; // YYYY-MM-DD or empty
  summary_en: string;
  summary_bn: string;
  is_shortage: boolean; // false = resolved / restocked
}

interface GeminiExtractionResult {
  signals: ShortageSignal[];
  search_date: string;
  articles_reviewed: number;
}

// ─────────────────────────────────────────────────────────────
// 1. SHORTAGE MONITOR — runs daily at 06:00 BDT (00:00 UTC)
// ─────────────────────────────────────────────────────────────

export const shortageMonitor = onSchedule(
  {
    schedule: '0 0 * * *', // 00:00 UTC = 06:00 BDT
    timeZone: 'UTC',
    secrets: [GEMINI_API_KEY],
    region: 'asia-south1',
    memory: '512MiB',
    timeoutSeconds: 300,
  },
  async () => {
    console.log('[shortageMonitor] Starting daily shortage scan…');

    const apiKey = GEMINI_API_KEY.value();
    if (!apiKey) {
      console.error('[shortageMonitor] GEMINI_API_KEY not set. Skipping.');
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    const today = new Date().toISOString().slice(0, 10);

    // Prompt: structured JSON extraction with Google Search grounding
    const prompt = `
You are a public-health data analyst. Search for recent Bangladesh news articles
(last 48 hours) about rabies vaccine or RIG (Rabies Immunoglobulin) shortages
at hospitals and clinics in Bangladesh.

Search queries to use:
- "Bangladesh rabies vaccine shortage" in English
- "জলাতঙ্ক টিকা সংকট বাংলাদেশ" in Bangla
- "rabies vaccine hospital Bangladesh 2026"
- "RIG shortage Bangladesh hospital"
- "জলাতঙ্ক ইমিউনোগ্লোবুলিন সংকট"

For each shortage signal found, extract the structured data below.
Only include genuine shortage reports — ignore opinion pieces unless they cite
a specific facility with no vaccine.

Return ONLY valid JSON, no markdown, no explanation:
{
  "signals": [
    {
      "district": "district name in English",
      "division": "division name in English",
      "facility": "hospital or clinic name",
      "shortage_type": "VACCINE" | "RIG" | "BOTH" | "UNCLEAR",
      "confidence": "HIGH" | "MEDIUM" | "LOW",
      "source_url": "full URL of the article",
      "source_title": "article headline",
      "source_date": "YYYY-MM-DD or empty string",
      "summary_en": "1-2 sentence summary in English",
      "summary_bn": "1-2 sentence summary in Bangla",
      "is_shortage": true
    }
  ],
  "search_date": "${today}",
  "articles_reviewed": <number of articles checked>
}

If no signals found, return { "signals": [], "search_date": "${today}", "articles_reviewed": 0 }
`.trim();

    let result: GeminiExtractionResult;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          tools: [{ googleSearch: {} }],
          temperature: 0.1, // low temperature for factual extraction
        },
      });

      const raw = response.text?.trim() ?? '';
      console.log('[shortageMonitor] Raw Gemini response length:', raw.length);

      // Strip any accidental markdown code fences
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      result = JSON.parse(cleaned) as GeminiExtractionResult;
    } catch (err) {
      console.error('[shortageMonitor] Gemini call or JSON parse failed:', err);
      // Write error to monitor log
      await db.collection('monitorRuns').add({
        date: today,
        status: 'ERROR',
        error: String(err),
        createdAt: FieldValue.serverTimestamp(),
      });
      return;
    }

    const { signals, articles_reviewed } = result;
    console.log(
      `[shortageMonitor] Found ${signals.length} signal(s) from ${articles_reviewed} articles.`,
    );

    // Write each signal to shortages_queue
    const batch = db.batch();
    for (const signal of signals) {
      // Dedup: skip if same facility+district was already queued in last 72 hrs
      const existing = await db
        .collection('shortages_queue')
        .where('district', '==', signal.district)
        .where('facility', '==', signal.facility)
        .where('status', 'in', ['pending', 'confirmed'])
        .where('detectedAt', '>=', new Date(Date.now() - 72 * 60 * 60 * 1000))
        .limit(1)
        .get();

      if (!existing.empty) {
        console.log(
          `[shortageMonitor] Dedup: skipping ${signal.facility} (${signal.district}) — already queued.`,
        );
        continue;
      }

      const docRef = db.collection('shortages_queue').doc();
      batch.set(docRef, {
        ...signal,
        status: 'pending', // pending → confirmed | dismissed
        detectedAt: FieldValue.serverTimestamp(),
        detectedDate: today,
        reviewedAt: null,
        reviewedByEmail: null,
        source: 'gemini-search-grounding',
      });
    }
    await batch.commit();

    // Write run record for the admin dashboard
    await db.collection('monitorRuns').add({
      date: today,
      status: 'OK',
      signalsFound: signals.length,
      articlesReviewed: articles_reviewed,
      createdAt: FieldValue.serverTimestamp(),
    });

    console.log('[shortageMonitor] Done.');
  },
);

// ─────────────────────────────────────────────────────────────
// 2. RECORD PAGE VIEW — called from the PWA on each tab switch
// ─────────────────────────────────────────────────────────────

export const recordPageView = onCall(
  { region: 'asia-south1', enforceAppCheck: false },
  async (request) => {
    const { screen, language } = request.data as {
      screen: string;
      language: string;
    };

    if (!screen || typeof screen !== 'string') {
      throw new HttpsError('invalid-argument', 'screen is required');
    }

    const today = new Date().toISOString().slice(0, 10);
    const docRef = db.doc(`appMetrics/daily/dates/${today}`);

    await docRef.set(
      {
        date: today,
        totalViews: FieldValue.increment(1),
        [`screens.${screen}`]: FieldValue.increment(1),
        [`lang.${language ?? 'unknown'}`]: FieldValue.increment(1),
        lastUpdated: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    return { ok: true };
  },
);

// ─────────────────────────────────────────────────────────────
// 3. RECORD PWA INSTALL
// ─────────────────────────────────────────────────────────────

export const recordInstall = onCall(
  { region: 'asia-south1', enforceAppCheck: false },
  async (request) => {
    const { platform } = request.data as { platform?: string };
    const today = new Date().toISOString().slice(0, 10);
    const docRef = db.doc(`appMetrics/daily/dates/${today}`);

    await docRef.set(
      {
        date: today,
        installs: FieldValue.increment(1),
        [`installPlatforms.${platform ?? 'unknown'}`]: FieldValue.increment(1),
        lastUpdated: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    return { ok: true };
  },
);

// ─────────────────────────────────────────────────────────────
// 4. WHO GHO DEATHS FETCHER — runs monthly on 1st at 02:00 UTC
//    WHO GHO REST API: indicator NTD_RAB2 (reported rabies deaths)
//    Writes to: liveStats/whoDeaths  { updatedAt, source, years: [{year, deaths, note}] }
// ─────────────────────────────────────────────────────────────

interface WHOGHOValue {
  TimeDim: number;
  NumericValue: number | null;
  Low?: number | null;
  High?: number | null;
}

interface WHOGHOResponse {
  value: WHOGHOValue[];
}

export const fetchWHODeaths = onSchedule(
  {
    schedule: '0 2 1 * *',  // 1st of every month at 02:00 UTC
    timeZone: 'UTC',
    region: 'asia-south1',
    memory: '256MiB',
    timeoutSeconds: 120,
  },
  async () => {
    console.log('[fetchWHODeaths] Fetching WHO GHO rabies deaths for Bangladesh…');

    // WHO GHO Open Data API — no auth required
    // NTD_RAB2 = "Number of reported human rabies deaths"
    const url =
      'https://ghoapi.azurewebsites.net/api/NTD_RAB2' +
      "?$filter=SpatialDim eq 'BGD'" +
      '&$orderby=TimeDim asc' +
      '&$select=TimeDim,NumericValue,Low,High';

    let raw: WHOGHOResponse;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
      if (!res.ok) throw new Error(`WHO GHO HTTP ${res.status}`);
      raw = (await res.json()) as WHOGHOResponse;
    } catch (err) {
      console.error('[fetchWHODeaths] Fetch failed:', err);
      await db.doc('monitorRuns/whoDeaths').set(
        { status: 'ERROR', error: String(err), updatedAt: FieldValue.serverTimestamp() },
        { merge: true },
      );
      return;
    }

    if (!Array.isArray(raw.value) || raw.value.length === 0) {
      console.warn('[fetchWHODeaths] Empty response from WHO GHO.');
      return;
    }

    // Filter to 2010-present (MDV era), exclude nulls
    const years = raw.value
      .filter((v) => v.TimeDim >= 2010 && v.NumericValue !== null)
      .map((v) => ({
        year: v.TimeDim,
        deaths: Math.round(v.NumericValue!),
        low: v.Low != null ? Math.round(v.Low) : null,
        high: v.High != null ? Math.round(v.High) : null,
        source: 'WHO GHO NTD_RAB2',
      }))
      .sort((a, b) => a.year - b.year);

    // Also include IDH/Prothom Alo figures for years where WHO hasn't published yet
    // These supplement (not replace) the WHO data for recent years
    const IDH_SUPPLEMENT: Record<number, { deaths: number; note: string }> = {
      2023: { deaths: 42,  note: 'IDH Dhaka (Prothom Alo 2026-04-21)' },
      2024: { deaths: 58,  note: 'IDH Dhaka — MDV halted (Prothom Alo 2026-04-21)' },
      2025: { deaths: 59,  note: 'IDH Dhaka (Prothom Alo 2026-04-21)' },
      2026: { deaths: 25,  note: 'IDH Dhaka partial — 25 by mid-May 2026 (Daily Star)' },
    };

    const whoYears = new Set(years.map((y) => y.year));
    const supplemented = [...years];
    for (const [yearStr, val] of Object.entries(IDH_SUPPLEMENT)) {
      const year = Number(yearStr);
      if (!whoYears.has(year)) {
        supplemented.push({
          year,
          deaths: val.deaths,
          low: null,
          high: null,
          source: val.note,
        });
      }
    }
    supplemented.sort((a, b) => a.year - b.year);

    await db.doc('liveStats/whoDeaths').set({
      updatedAt: FieldValue.serverTimestamp(),
      fetchedDate: new Date().toISOString().slice(0, 10),
      sourceUrl: 'https://ghoapi.azurewebsites.net/api/NTD_RAB2?$filter=SpatialDim eq \'BGD\'',
      countryCode: 'BGD',
      indicator: 'NTD_RAB2',
      years: supplemented,
    });

    console.log(`[fetchWHODeaths] Saved ${supplemented.length} year records to liveStats/whoDeaths.`);
  },
);

// ─────────────────────────────────────────────────────────────
// 5. OWID REGIONAL FETCHER — runs weekly on Sunday at 03:00 UTC
//    Our World in Data CSV: global reported rabies deaths
//    Writes to: liveStats/owid  { updatedAt, countries: [{country, year, deaths, population_m}] }
// ─────────────────────────────────────────────────────────────

export const fetchOWIDRegional = onSchedule(
  {
    schedule: '0 3 * * 0',  // Sunday at 03:00 UTC
    timeZone: 'UTC',
    region: 'asia-south1',
    memory: '256MiB',
    timeoutSeconds: 120,
  },
  async () => {
    console.log('[fetchOWIDRegional] Fetching OWID rabies deaths CSV…');

    // Our World in Data — Grapher data export (no auth required)
    const csvUrl =
      'https://ourworldindata.org/grapher/reported-rabies-deaths.csv?tab=chart&country=BGD~IND~MMR~PHL~LKA~NPL';

    let csvText: string;
    try {
      const res = await fetch(csvUrl, {
        signal: AbortSignal.timeout(30_000),
        headers: { 'User-Agent': 'BiteReady-DataPipeline/1.0 (public health app; contact hasibulahmedpulok@gmail.com)' },
      });
      if (!res.ok) throw new Error(`OWID HTTP ${res.status}`);
      csvText = await res.text();
    } catch (err) {
      console.error('[fetchOWIDRegional] Fetch failed:', err);
      await db.doc('monitorRuns/owid').set(
        { status: 'ERROR', error: String(err), updatedAt: FieldValue.serverTimestamp() },
        { merge: true },
      );
      return;
    }

    // Parse CSV: Entity, Code, Year, Reported deaths from rabies
    const TARGET_COUNTRIES: Record<string, { name: string; population_m: number }> = {
      'Bangladesh':  { name: 'Bangladesh',  population_m: 173  },
      'India':       { name: 'India',       population_m: 1428 },
      'Myanmar':     { name: 'Myanmar',     population_m: 54   },
      'Philippines': { name: 'Philippines', population_m: 115  },
      'Sri Lanka':   { name: 'Sri Lanka',   population_m: 22   },
      'Nepal':       { name: 'Nepal',       population_m: 30   },
    };

    const lines = csvText.split('\n').filter((l) => l.trim());
    if (lines.length < 2) {
      console.warn('[fetchOWIDRegional] CSV too short — possibly blocked or changed format.');
      return;
    }

    // Track latest year per country
    const latest: Record<string, { year: number; deaths: number; population_m: number }> = {};
    // Also track full history per country
    const history: Record<string, { year: number; deaths: number }[]> = {};

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',');
      if (cols.length < 4) continue;
      const entity = cols[0].trim().replace(/^"|"$/g, '');
      const year = parseInt(cols[2].trim(), 10);
      const deaths = parseFloat(cols[3].trim());

      if (!TARGET_COUNTRIES[entity] || isNaN(year) || isNaN(deaths)) continue;

      const info = TARGET_COUNTRIES[entity];
      if (!latest[entity] || year > latest[entity].year) {
        latest[entity] = { year, deaths: Math.round(deaths), population_m: info.population_m };
      }
      if (!history[entity]) history[entity] = [];
      history[entity].push({ year, deaths: Math.round(deaths) });
    }

    const countries = Object.entries(latest).map(([country, data]) => ({
      country,
      year: data.year,
      deaths: data.deaths,
      population_m: data.population_m,
      perMillion: Math.round((data.deaths / data.population_m) * 10) / 10,
      history: (history[country] ?? []).sort((a, b) => a.year - b.year),
    }));

    if (countries.length === 0) {
      console.warn('[fetchOWIDRegional] No matching country data found in CSV.');
      return;
    }

    await db.doc('liveStats/owid').set({
      updatedAt: FieldValue.serverTimestamp(),
      fetchedDate: new Date().toISOString().slice(0, 10),
      sourceUrl: csvUrl,
      countries,
    });

    console.log(`[fetchOWIDRegional] Saved ${countries.length} countries to liveStats/owid.`);
  },
);

// ─────────────────────────────────────────────────────────────
// 6. NEWS ARTICLE FETCHER — runs daily at 01:00 UTC (07:00 BDT)
//    Gemini + Google Search grounding → structured news articles
//    Writes to: news_feed/{id}  — public read, keeps last 60 days
// ─────────────────────────────────────────────────────────────

interface LiveNewsArticle {
  titleEn: string;
  titleBn: string;
  source: string;
  date: string;
  url: string;
  summaryEn: string;
  summaryBn: string;
  tag: 'shortage' | 'deaths' | 'policy' | 'science' | 'alert';
  detectedAt: admin.firestore.FieldValue;
  status: 'live' | 'flagged';
}

interface NewsExtractionResult {
  articles: Omit<LiveNewsArticle, 'detectedAt' | 'status'>[];
  search_date: string;
  articles_reviewed: number;
}

export const fetchNewsArticles = onSchedule(
  {
    schedule: '0 1 * * *',  // 01:00 UTC = 07:00 BDT daily
    timeZone: 'UTC',
    secrets: [GEMINI_API_KEY],
    region: 'asia-south1',
    memory: '512MiB',
    timeoutSeconds: 300,
  },
  async () => {
    console.log('[fetchNewsArticles] Starting daily news extraction…');

    const apiKey = GEMINI_API_KEY.value();
    if (!apiKey) {
      console.error('[fetchNewsArticles] GEMINI_API_KEY not set. Skipping.');
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    const today = new Date().toISOString().slice(0, 10);
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      .toISOString().slice(0, 10);

    const prompt = `
You are a public-health journalist. Search for recent news articles (last 7 days, since ${cutoff})
about rabies in Bangladesh. Include: vaccine shortages, deaths, policy updates, dog vaccination,
jackal/bat attacks, hospital situations, government responses, and scientific findings.

Search queries:
- "Bangladesh rabies 2026" (English)
- "জলাতঙ্ক বাংলাদেশ ২০২৬" (Bangla)
- "rabies vaccine Bangladesh hospital" (English)
- "Bangladesh dog bite rabies death" (English)
- "জলাতঙ্ক টিকা হাসপাতাল বাংলাদেশ" (Bangla)
- "rabies jackal bat Bangladesh" (English)

For each article found, return a structured entry. Only include articles with a real URL.
Translate titles and summaries if the original is in Bangla.

Tags: shortage (vaccine/RIG unavailable), deaths (reported fatalities), policy (government action/programme),
science (research/study/data), alert (animal attack surge, jackal/bat/unusual).

Return ONLY valid JSON — no markdown, no explanation:
{
  "articles": [
    {
      "titleEn": "English headline",
      "titleBn": "বাংলা শিরোনাম (translate if needed)",
      "source": "Publication name e.g. Prothom Alo",
      "date": "YYYY-MM-DD",
      "url": "full article URL",
      "summaryEn": "2-3 sentence factual summary in English with key numbers",
      "summaryBn": "2-3 বাক্যে বাংলায় সারসংক্ষেপ",
      "tag": "shortage|deaths|policy|science|alert"
    }
  ],
  "search_date": "${today}",
  "articles_reviewed": <number>
}

If no articles found: { "articles": [], "search_date": "${today}", "articles_reviewed": 0 }
`.trim();

    let result: NewsExtractionResult;
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          tools: [{ googleSearch: {} }],
          temperature: 0.1,
        },
      });

      const raw = response.text?.trim() ?? '';
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      result = JSON.parse(cleaned) as NewsExtractionResult;
    } catch (err) {
      console.error('[fetchNewsArticles] Gemini call or parse failed:', err);
      await db.collection('monitorRuns').add({
        type: 'news',
        date: today,
        status: 'ERROR',
        error: String(err),
        createdAt: FieldValue.serverTimestamp(),
      });
      return;
    }

    const { articles, articles_reviewed } = result;
    console.log(`[fetchNewsArticles] Extracted ${articles.length} articles from ${articles_reviewed} reviewed.`);

    // Write each article — dedup by URL
    let saved = 0;
    for (const article of articles) {
      if (!article.url || !article.titleEn) continue;

      // Check URL dedup
      const existing = await db
        .collection('news_feed')
        .where('url', '==', article.url)
        .limit(1)
        .get();

      if (!existing.empty) {
        console.log(`[fetchNewsArticles] Dedup: skipping ${article.url}`);
        continue;
      }

      await db.collection('news_feed').add({
        ...article,
        detectedAt: FieldValue.serverTimestamp(),
        detectedDate: today,
        status: 'live', // show immediately; admin can flag later
      } as LiveNewsArticle);
      saved++;
    }

    // Prune articles older than 60 days
    const pruneDate = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000)
      .toISOString().slice(0, 10);
    const old = await db
      .collection('news_feed')
      .where('detectedDate', '<', pruneDate)
      .limit(50)
      .get();
    const pruneBatch = db.batch();
    old.docs.forEach((d) => pruneBatch.delete(d.ref));
    if (!old.empty) await pruneBatch.commit();

    // Log run
    await db.collection('monitorRuns').add({
      type: 'news',
      date: today,
      status: 'OK',
      articlesFound: articles.length,
      articlesSaved: saved,
      articlesReviewed: articles_reviewed,
      createdAt: FieldValue.serverTimestamp(),
    });

    console.log(`[fetchNewsArticles] Done. Saved ${saved}, pruned ${old.size} old articles.`);
  },
);
