/**
 * BiteReady Cloud Functions
 *
 * Functions:
 * 1. shortageMonitor   – runs daily, uses Gemini + Google Search grounding
 *                        to detect rabies vaccine shortages in Bangladesh news,
 *                        writes signals to Firestore `shortages_queue` collection.
 * 2. recordPageView    – callable from the client to increment daily page-view
 *                        counters in `appMetrics/daily/{date}`.
 * 3. recordInstall     – callable from the client's PWA `beforeinstallprompt`
 *                        event to track PWA installs.
 *
 * Deploy:  cd functions && npm run deploy
 * Env var: Set GEMINI_API_KEY via:
 *   firebase functions:secrets:set GEMINI_API_KEY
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
