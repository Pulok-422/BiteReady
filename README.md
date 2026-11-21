# BiteReady

BiteReady is a Bangla-first dog-bite guidance and care-finder prototype with an English option. The first screen gives immediate steps and encourages prompt professional assessment. The care finder ranks the facilities in its directory by straight-line distance when the user chooses to share location. The PWA stores its app shell, first-aid text and bundled directory on the device after first load and service-worker installation.

## Run locally

Use Node.js 24 or newer.

```sh
npm install
npm run dev
```

Open http://localhost:3000. For a production build, run `npm run build` and then `NODE_ENV=production npm start`. Use HTTPS for location, microphone and service worker support outside localhost. `npm test` runs the domain tests, and `npm run lint` checks TypeScript.

Set both `GEMINI_API_KEY` and `GEMINI_VOICE_MODEL` in a local `.env` file if you want voice navigation. Use an audio-input model available to your Gemini project. The recording is sent after the user starts and stops the recording or the time limit is reached. Gemini returns a constrained navigation intent and the user confirms the suggested screen. The tap interface works independently of Gemini. The access-controlled editor and live reporting integration are future work.

## Facility data

The shipped directory has three source-backed facilities in Dhaka and Chattogram. Each row in `src/domain/facilities.json` has a DGHS identity source, separate evidence of a rabies service, and a source-check date. That date is a document check. Hours, stocks and current operating status need separate operational confirmation. The mobile or landline in each row is a general facility contact from the registry. Synthetic fixture records are isolated to automated tests.

The shipped directory is a curated snapshot. To refresh it, check the DGHS registry for names, facility code, coordinates and contact, then independently check the service evidence. Update the checked date after reviewing the evidence and rebuild. A registry listing by itself only establishes identity. Keep source links and a review trail for future updates.

## Gaps and priorities

1. **Directory coverage.** Bangladesh’s national guideline describes district and upazila rabies centres. Obtain a named roster and join records by DGHS facility code. Start with the pilot districts. Record ambiguous and unmatched rows for review and publish only independently substantiated services. Show the coverage area and a hotline fallback wherever coverage is incomplete.
2. **Current availability.** Give assessment, vaccine and rabies immunoglobulin separate service fields. Publish timestamped, expiring status updates only when a dependable operational source exists. Record the clinic’s own phone, service hours and after-hours referral when available.
3. **Clinical and language review.** Have a clinician review the Bangla and English action text against Bangladesh’s guideline before public release. Test comprehension with low-literacy users, including whether they understand to get assessed when uncertain and without waiting for symptoms.
4. **Search and routing.** Extend the existing district filter to upazila as the roster grows. Ground-check facility pins and implement travel-time ranking after the pilot directory has reliable coverage. Keep straight-line distance explicitly labelled until routing is available.
5. **Mobile and offline QA.** Test initial installation, offline reopening, cached directory updates, denied permissions, call links, screen readers and orientation changes on low-end Android and iOS. Preserve a tap path throughout.
6. **Voice privacy and reliability.** Evaluate Bangla dialects, English and code-switching in realistic background noise. Before launch review audio retention terms, rate limiting under the actual reverse proxy and the consent copy.

## References

- [WHO rabies fact sheet](https://www.who.int/news-room/fact-sheets/detail/rabies/)
- [Bangladesh National Guideline for Animal Bite Management](https://file-chittagong.portal.gov.bd/uploads/e6b6b7f9-5d0e-427d-9588-92f4812c3b0d/635/543/b05/635543b059545904726719.pdf)
- [Health Services Division hotline listing](https://hsd.gov.bd/)
- [DGHS Health Batayan](https://16263.dghs.gov.bd/)
- Facility-specific references are linked on each card.
