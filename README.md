# BiteReady — কুকুর কামড়ালে বা আঁচড় দিলে কী করবেন, কোথায় যাবেন

**Theme 016 Promotion** — A no-login, Bangla-first mobile web app (PWA) for dog-bite and dog-scratch preparedness and care finding in Bangladesh, starting with Dhaka city.

> **Important Scope & Clinical Safety Notice:** BiteReady does **not** diagnose, classify exposure severity (Category I/II/III), recommend a vaccine schedule, or issue a safe-to-stay-home result. The bundled Dhaka directory and audio clip are **explicitly marked demo fixtures** (`isDemo: true`) for demonstration and testing. Before live public release, replace demo data with reviewed clinical Bangla text, approved audio, verified official hotlines, and verified facility service records.

---

## Core Capabilities

1. **One-Tap Action Card (Before Any Permission Prompt)**
   - Primary CTA (`"কুকুর কামড়েছে বা আঁচড় দিয়েছে"`) opens approved Bangla wound-washing steps, contraindications, uncertain-exposure fallback, and offline-cacheable audio playback immediately.
   - Distinct separation between **Health Advice Contacts** (e.g., Shastho Batayon `16263`) and **National Emergency Services** (`999`), with optional dialing disabled on demo/unverified records.
2. **Short Prevention Lesson & Practice**
   - Concise Bangla dog-bite/scratch prevention rules and interactive practice questions with reviewed feedback.
3. **Care Finder (Location & Directory)**
   - Asks for device GPS **only on explicit tap**; coordinates stay strictly in React memory (never logged, stored as a home address, or sent to Gemini).
   - Manual Dhaka locality selector and **"Helping someone in another area"** mode that groups results by locality with **no invented distances**.
   - Filters by service (`ASSESSMENT`, `VACCINE`, `IMMUNOGLOBULIN`) **before** sorting by straight-line Haversine distance (`5 / 10 / 25 km`, default `10 km`) with stable tie-breaking and full pagination.
   - Separates expired services (`reviewDueDate < referenceDate`) into a **Reconfirmation List** excluded from verified counts, and expires stock evidence (`stockExpiresAt`) back to `UNKNOWN`.
   - Demo cards block dialing fictional numbers and block external map routing; live cards let the user choose whether to share their origin before opening directions.
4. **Offline Pack & PWA Delivery**
   - Service Worker + Web App Manifest (`vite-plugin-pwa`).
   - Validates candidate offline packs (shell, reviewed text, verified audio, directory snapshot) before activation; preserves the previous active pack after a failed refresh; displays snapshot age; provides cache clearing; keeps `/api/*` and voice inputs out of offline storage (`NetworkOnly`).
5. **Optional Server-Side Gemini Voice Navigation**
   - Push-to-talk with external processing disclosure, 10s max duration, cancel button, permission fallback, rate limiting, timeout, and no audio/transcript logging.
   - Returns **only** a validated enum (`OPEN_BITE_CARD`, `FIND_CARE`, `OPEN_PRACTICE`, `UNKNOWN`) via `/api/voice-intent` and requires user confirmation in Bangla before navigating.
   - Includes an explicitly marked **Mock Intent Demo** (`"ডেমো ভয়েস সিমুলেশন"`) to test `"কামড়ায়নি, আঁচড় দিয়েছে"`, Bangla-English switching, noisy/unrelated input, and mistaken-suggestion rejection without an API key.
6. **Private CSV Import & Live Release Gate**
   - Inspects CSV headers before mapping, imports Dhaka workbooks as `DRAFT` identity candidates only (preserving `dghsCode` as text, never inferring services), emits row-level errors, generates a public-only snapshot (stripping `internalNotes` and unpublished records), and blocks live release if demo/draft/unverified content remains.

---

## Local Installation & Running

**Prerequisites:** Node.js `>= 22` (or Bun `>= 1.1`).

```bash
# 1. Install dependencies (uses bun.lock if using Bun, or npm install)
bun install --frozen-lockfile
# OR with npm:
npm install

# 2. (Optional) Configure environment variables for live voice navigation
cp .env.example .env
# Edit .env and set GEMINI_API_KEY and GEMINI_VOICE_MODEL (see below)

# 3. Run development server (Express + Vite middleware on http://localhost:3000)
npm run dev

# 4. Run TypeScript type-check & unit tests
npm run lint
npm test

# 5. Build and run the production bundle (including offline Service Worker)
npm run build
NODE_ENV=production npm start
```

---

## Optional Voice Configuration (`GEMINI_API_KEY` & `GEMINI_VOICE_MODEL`)

All core features—the one-tap Action Card, prevention practice, Care Finder, CSV import/release gate, and offline pack caching—work **without** any API key.

To enable live Bangla/English push-to-talk navigation (`POST /api/voice-intent` in `server.ts`):

1. Copy `.env.example` to `.env` (or configure secrets in AI Studio **Settings > Secrets**):
   ```env
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
   GEMINI_VOICE_MODEL="gemini-4-hydrogen"
   APP_URL="http://localhost:3000"
   ```
2. Keep `GEMINI_API_KEY` strictly on the server (never prefix it with `VITE_`).
3. `GEMINI_VOICE_MODEL` defaults to `gemini-4-hydrogen` if omitted and can be changed to any supported `@google/genai` multimodal audio-capable model.
4. When `GEMINI_API_KEY` is unset or left as `"MY_GEMINI_API_KEY"`, `/api/voice-intent` returns HTTP `503` with a Bangla fallback message, and users can continue using tap navigation or the explicitly labelled **Demo Voice Simulation** harness.

---

## Directory & Content Schemas

### `Facility` (Public Snapshot)
- `id: string` — Stable unique facility ID
- `dghsCode: string` — DGHS Facility Registry code stored strictly as text (preserves leading zeros)
- `localizedName: string` — Facility name in Bangla
- `locality: string` — Administrative locality in Dhaka
- `address: string` — Street address
- `coordinates: { lat: number; lng: number }` — WGS84 coordinates
- `publicPhone: string` — Public phone number
- `identitySource: string` — Source of identity verification
- `publicationState: 'DRAFT' | 'REVIEWED' | 'PUBLISHED'`
- `isDemo: boolean` — Demo flag (blocks dialing & routing when `true`)
- *(Private `internalNotes` are excluded when generating a public snapshot)*

### `ServiceRecord`
- `id: string` — Unique service record ID
- `facilityId: string` — References `Facility.id`
- `serviceType: 'ASSESSMENT' | 'VACCINE' | 'IMMUNOGLOBULIN'`
- `evidenceSource: string` — Documented verification source
- `verificationDate: string` — ISO `YYYY-MM-DD`
- `reviewDueDate: string` — ISO `YYYY-MM-DD` (records past due move to Reconfirmation list)
- `documentedHours: string` — Service hours or `'UNKNOWN'`
- `stockEvidence?: { status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' | 'UNKNOWN'; updatedAt: string; expiresAt: string; source: string }`
- `publicationState: 'DRAFT' | 'REVIEWED' | 'PUBLISHED'`

### `DirectorySnapshot`
- `version: string`
- `coverageDescription: string`
- `generatedDate: string`
- `contentDate: string`
- `isDemoSnapshot: boolean`
- `approvedContactInfo: ApprovedContactInfo`
- `facilities: Facility[]`
- `services: ServiceRecord[]`

### Example CSV Files
- `/examples/dhaka_facilities_valid.csv` — Valid facility identity candidate CSV
- `/examples/dhaka_facilities_with_errors.csv` — Facility CSV demonstrating duplicate ID, invalid coordinate, and missing source errors
- `/examples/dhaka_services_valid.csv` — Valid service evidence CSV
- `/examples/dhaka_services_with_errors.csv` — Service CSV demonstrating duplicate service, missing evidence, and inconsistent date errors

---

## Two-Minute Demo Script

1. **0:00 – 0:25 | Instant One-Tap Action Card (No Permission Prompt)**
   - Open BiteReady on a 320–390 px mobile viewport. Point out the Bangla title, subtitle, and primary button **“কুকুর কামড়েছে বা আঁচড় দিয়েছে”**.
   - Tap the primary button: the Bangla Action Card opens immediately with 15-minute soap-and-water steps, audio player, non-diagnostic notice, and distinct Health Advice vs Emergency contacts.
2. **0:25 – 0:55 | Care Finder Without & With Location**
   - Tap **“কাছের চিকিৎসাকেন্দ্র দেখুন”**. Notice the persistent top bar keeping the Action Card one tap away.
   - Select **“অন্য এলাকার কারও জন্য খুঁজছেন?”** or a manual locality: facilities group cleanly by locality with **no invented distances**.
   - Tap **“শাহবাগ নমুনা কেন্দ্র দিয়ে দূরত্ব দেখুন”** (or GPS button), filter by **জলাতঙ্ক টিকা** and **১০ কিমি**, and show straight-line distance sorting, unknown-stock warning, pagination, demo dial/route blocking, and the separate **Reconfirmation** section for expired services.
3. **0:55 – 1:25 | Prevention Practice & Offline Pack Rollback**
   - Open **“আগে থেকে অনুশীলন করুন”**, answer a practice question to show reviewed Bangla feedback.
   - Open **“অফলাইন প্যাক সংরক্ষণ ও যাচাই”**, download and verify the pack (showing snapshot age), then click **“ব্যর্থ হালনাগাদ পরীক্ষা (রোলব্যাক)”** to prove the active pack remains intact.
4. **1:25 – 2:00 | Optional Voice Correction & CSV Release Gate**
   - Open **Voice Push-to-Talk**, show the external processing disclosure, and test **“কামড়ায়নি, আঁচড় দিয়েছে”** + **“ভুল প্রস্তাব সংশোধন পরীক্ষা”** in the explicitly marked Demo Voice Simulation harness to show mandatory Bangla confirmation.
   - Open **“CSV ও প্রকাশ যাচাই”**, load the error CSV to show row-level validation errors, and highlight the **Release Gate** blocking live release while demo/unverified items are present.

---

## Official References

- Google AI Studio Build mode: https://ai.google.dev/gemini-api/docs/aistudio-build-mode
- WHO rabies fact sheet: https://www.who.int/news-room/fact-sheets/detail/rabies
- DGHS national animal-bite guideline: https://dghs.gov.bd/pages/notices/6922df21dbfbab28ce06dc12
- DGHS Facility Registry: https://hris.mohfw.gov.bd/public/facility-registry
- Bangladesh Police hotline directory: https://www.police.gov.bd/en/hot_line_number
