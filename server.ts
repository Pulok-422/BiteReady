import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  buildSymptomPrompt,
  buildTriagePrompt,
  MAX_AI_TEXT_LENGTH,
  parseSymptomResult,
  parseTriageResult,
} from './src/domain/aiTriage.ts';
import { validateVoiceIntent } from './src/domain/voiceIntent.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_AUDIO_BASE64_LENGTH = 1_400_000; // ~1 MB binary limit
const MAX_DURATION_MS = 10_500; // 10 seconds (+500ms tolerance)
const REQUEST_TIMEOUT_MS = 8_000;
const AI_CHECK_TIMEOUT_MS = 15_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 15;
const RATE_LIMIT_MAX_TRACKED_IPS = 10_000;

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/mpeg',
]);

// Sliding-window in-memory rate limiter per IP (metadata only, no audio/transcripts stored)
const rateLimiterBuckets = new Map<string, number[]>();

function isRateLimited(ipKey: string, nowMs: number): boolean {
  if (rateLimiterBuckets.size > RATE_LIMIT_MAX_TRACKED_IPS) {
    for (const [ip, hits] of rateLimiterBuckets) {
      if (nowMs - hits[hits.length - 1] >= RATE_LIMIT_WINDOW_MS) rateLimiterBuckets.delete(ip);
    }
  }
  const existing = rateLimiterBuckets.get(ipKey) ?? [];
  const recent = existing.filter((ts) => nowMs - ts < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimiterBuckets.set(ipKey, recent);
    return true;
  }
  recent.push(nowMs);
  rateLimiterBuckets.set(ipKey, recent);
  return false;
}

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && process.env.GEMINI_VOICE_MODEL?.trim());
}

function normalizeMimeType(rawMime: unknown): string | null {
  if (typeof rawMime !== 'string') return null;
  const baseMime = rawMime.split(';')[0].trim().toLowerCase();
  return ALLOWED_AUDIO_MIMES.has(baseMime) ? baseMime : null;
}

async function createApp() {
  const app = express();
  // Exactly one reverse proxy: req.ip is the address it saw, not a client-supplied header.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Never log audio payloads or transcripts
  app.use(express.json({ limit: '1500kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  app.get('/api/public-config', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawMapsKey = (
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      ''
    ).trim();
    const mapsApiKey =
      rawMapsKey && rawMapsKey !== 'MY_GOOGLE_MAPS_API_KEY' ? rawMapsKey : '';
    res.json({ mapsApiKey });
  });

  app.get('/api/voice-status', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      configured: isGeminiConfigured(),
      maxDurationSeconds: 10,
    });
  });

  app.post('/api/voice-intent', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');

    if (isRateLimited(req.ip || 'unknown', Date.now())) {
      res.status(429).json({
        intent: 'UNKNOWN',
        errorBn: 'অল্প সময়ে অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন অথবা স্ক্রিনের বাটন ব্যবহার করুন।',
      });
      return;
    }

    if (!isGeminiConfigured()) {
      res.status(503).json({
        intent: 'UNKNOWN',
        unavailable: true,
        errorBn: 'ভয়েস নেভিগেশন API কনফিগার করা নেই। আপনি নিচের বাটন ব্যবহার করতে পারেন।',
      });
      return;
    }

    const body = req.body as {
      audioBase64?: unknown;
      mimeType?: unknown;
      durationMs?: unknown;
    } | null;

    if (!body || typeof body !== 'object') {
      res.status(400).json({
        intent: 'UNKNOWN',
        errorBn: 'অডিও অনুরোধটি সঠিক নয়।',
      });
      return;
    }

    const mimeType = normalizeMimeType(body.mimeType);
    if (!mimeType) {
      res.status(400).json({
        intent: 'UNKNOWN',
        errorBn: 'সমর্থিত অডিও ফরম্যাট নয়।',
      });
      return;
    }

    if (
      typeof body.audioBase64 !== 'string' ||
      body.audioBase64.length === 0 ||
      body.audioBase64.length > MAX_AUDIO_BASE64_LENGTH
    ) {
      res.status(413).json({
        intent: 'UNKNOWN',
        errorBn: 'অডিও ফাইল খুব বড় বা খালি। সর্বোচ্চ ১০ সেকেন্ডের ছোট ভয়েস দিন।',
      });
      return;
    }

    if (
      typeof body.durationMs === 'number' &&
      (body.durationMs <= 0 || body.durationMs > MAX_DURATION_MS)
    ) {
      res.status(400).json({
        intent: 'UNKNOWN',
        errorBn: 'ভয়েস রেকর্ডিং ১০ সেকেন্ডের মধ্যে সীমাবদ্ধ।',
      });
      return;
    }

    // Strip any optional data URI prefix safely
    const cleanBase64 = body.audioBase64.includes(',')
      ? body.audioBase64.split(',')[1]
      : body.audioBase64;

    if (!/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
      res.status(400).json({
        intent: 'UNKNOWN',
        errorBn: 'অডিও ডেটা সঠিক বেস৬৪ ফরম্যাটে নেই।',
      });
      return;
    }

    const modelName = process.env.GEMINI_VOICE_MODEL!.trim();

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = [
        'You are a strict UI screen router for BiteReady, a bilingual Bangla and English dog-bite and dog-scratch preparedness app in Bangladesh.',
        'Listen to the short Bangla/English audio clip and classify ONLY which screen the user wants to open.',
        'Allowed intents:',
        '- OPEN_BITE_CARD: User mentions a dog bite, dog scratch ("আঁচড়", "কামড়", "কামড়ায়নি আঁচড় দিয়েছে"), wound washing, or what to do immediately.',
        '- FIND_CARE: User asks for nearby clinic, hospital, vaccine center, doctor, or care directory.',
        '- OPEN_PRACTICE: User wants to practice, learn prevention, or take the preparedness quiz.',
        '- UNKNOWN: Audio is noisy, unclear, silent, unrelated, or ambiguous.',
        'NEVER output medical advice, diagnosis, severity, or free-form text. Return ONLY JSON with field "intent" from the 4 allowed values.',
      ].join(' ');

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('VOICE_TIMEOUT')), REQUEST_TIMEOUT_MS);
      });

      const geminiPromise = ai.models.generateContent({
        model: modelName,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
            {
              text: 'Classify the navigation intent strictly into OPEN_BITE_CARD, FIND_CARE, OPEN_PRACTICE, or UNKNOWN.',
            },
          ],
        },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              intent: {
                type: Type.STRING,
                description:
                  'Strictly one of: OPEN_BITE_CARD, FIND_CARE, OPEN_PRACTICE, UNKNOWN',
              },
            },
            required: ['intent'],
          },
        },
      });

      const response = await Promise.race([geminiPromise, timeoutPromise]);
      const rawText = (response.text ?? '{}').trim();
      let parsedIntent: unknown = 'UNKNOWN';
      try {
        const parsedJson = JSON.parse(rawText) as { intent?: unknown };
        parsedIntent = parsedJson.intent;
      } catch {
        parsedIntent = 'UNKNOWN';
      }

      const validatedIntent = validateVoiceIntent(parsedIntent);
      res.json({ intent: validatedIntent });
    } catch (err) {
      const isTimeout = err instanceof Error && err.message === 'VOICE_TIMEOUT';
      if (isTimeout) {
        res.status(504).json({
          intent: 'UNKNOWN',
          errorBn: 'ভয়েস বিশ্লেষণে সময় বেশি লাগছে। অনুগ্রহ করে স্ক্রিনের বাটন ব্যবহার করুন।',
        });
        return;
      }
      res.status(502).json({
        intent: 'UNKNOWN',
        errorBn: 'ভয়েস নেভিগেশন সাময়িকভাবে পাওয়া যায়নি। স্ক্রিনের বাটন ব্যবহার করুন।',
      });
    }
  });

  app.post('/api/ai-check', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');

    if (isRateLimited(req.ip || 'unknown', Date.now())) {
      res.status(429).json({ error: 'RATE_LIMITED' });
      return;
    }
    if (!isGeminiConfigured()) {
      res.status(503).json({ error: 'UNAVAILABLE' });
      return;
    }

    const { kind, text, daysSinceBite } = (req.body ?? {}) as Record<string, unknown>;
    if (
      (kind !== 'wound' && kind !== 'symptoms') ||
      typeof text !== 'string' ||
      !text.trim() ||
      text.length > MAX_AI_TEXT_LENGTH
    ) {
      res.status(400).json({ error: 'INVALID_REQUEST' });
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_VOICE_MODEL!.trim(),
        contents:
          kind === 'wound'
            ? buildTriagePrompt(text.trim())
            : buildSymptomPrompt(text.trim(), daysSinceBite),
        config: {
          temperature: 0.1,
          responseMimeType: 'application/json',
          abortSignal: AbortSignal.timeout(AI_CHECK_TIMEOUT_MS),
        },
      });
      const raw = response.text ?? '';
      res.json(kind === 'wound' ? parseTriageResult(raw) : parseSymptomResult(raw));
    } catch {
      res.status(502).json({ error: 'AI_FAILED' });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr:
          process.env.DISABLE_HMR === 'true'
            ? false
            : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use((_req: Request, res: Response, next) => {
      res.set({
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      });
      next();
    });
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`BiteReady server running at http://localhost:${PORT}`);
  });
}

createApp();
