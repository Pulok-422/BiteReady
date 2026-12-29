# BiteReady — Deployment Guide

## Prerequisites (one-time setup)

```bash
# 1. Install Node.js 20+ if not already installed
# https://nodejs.org

# 2. Install Firebase CLI globally
npm install -g firebase-tools

# 3. Log in to Firebase with your Google account
firebase login
```

---

## First deploy (5 minutes)

```bash
# From the BiteReady-main folder:
bash deploy.sh
```

That's it. The script:
1. Runs `npm install`
2. Runs `npm run build` → produces the `dist/` folder
3. Pushes Firestore rules
4. Deploys to Firebase Hosting

**Your app will be live at:**
- https://elevated-crossing-jv4kj.web.app
- https://elevated-crossing-jv4kj.firebaseapp.com

---

## Install as Android app (PWA)

1. Open the live URL on your Android phone in **Chrome**
2. Chrome shows an **"Add to Home Screen"** banner at the bottom
3. Tap **Add** → app appears on your home screen with the BiteReady icon
4. Opens full-screen, works offline — identical to a native app

---

## Deploy the AI Shortage Monitor (Cloud Function)

The shortage monitor runs daily at 06:00 BDT and scans Bangladesh news for rabies vaccine shortage reports using Gemini AI.

```bash
# Step 1: Set your Gemini API key as a Firebase secret (one-time)
firebase functions:secrets:set GEMINI_API_KEY
# Paste your key when prompted
# Get a key at: https://aistudio.google.com/apikey

# Step 2: Deploy hosting + functions together
bash deploy.sh --functions
```

After deploy, the function runs automatically every day. You review signals in the **Admin Dashboard** (`?tab=admin` in the app → sign in with the admin Google account).

---

## Update Firestore rules only (no rebuild needed)

```bash
bash deploy.sh --rules-only
```

---

## Custom domain (optional)

To use a domain like `biteready.health` or `biteready.com.bd`:

```bash
firebase hosting:channel:deploy preview  # test first
# Then in Firebase Console → Hosting → Add custom domain
```

---

## Environment variables

Create a `.env` file in the root (never commit this):

```env
# Optional: Google Maps for the facility street map
VITE_GOOGLE_MAPS_API_KEY=your_key_here

# Optional: in-map driving routes (OpenRouteService). In GitHub Actions, add it as a
# repository secret with the same name. It is visible in the built site.
VITE_ORS_API_KEY=your_key_here

# Optional: Gemini voice navigation and AI checks. Used by server.ts only, so these
# features stay hidden on static Firebase Hosting. Never add a VITE_ prefix.
GEMINI_API_KEY=your_key_here
GEMINI_VOICE_MODEL=gemini-2.5-flash
```

---

## Redeploy after code changes

```bash
bash deploy.sh
```

The service worker auto-updates on users' devices within ~24 hours, or immediately if they open the app while online.
