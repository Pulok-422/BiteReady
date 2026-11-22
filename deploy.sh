#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# BiteReady — one-command deploy script
# Usage: bash deploy.sh [--functions] [--rules-only]
#
#   bash deploy.sh              → build + deploy hosting only (fastest)
#   bash deploy.sh --functions  → build + deploy hosting + functions
#   bash deploy.sh --rules-only → push Firestore rules/indexes only
# ─────────────────────────────────────────────────────────────

set -e  # exit on any error

DEPLOY_FUNCTIONS=false
RULES_ONLY=false

for arg in "$@"; do
  case $arg in
    --functions)  DEPLOY_FUNCTIONS=true ;;
    --rules-only) RULES_ONLY=true ;;
  esac
done

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  BiteReady Deploy"
echo "  Project: elevated-crossing-jv4kj"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# ── Rules only ──
if [ "$RULES_ONLY" = true ]; then
  echo "▸ Deploying Firestore rules and indexes only…"
  firebase deploy --only firestore:rules,firestore:indexes
  echo "✓ Firestore rules deployed."
  exit 0
fi

# ── Build the React app ──
echo "▸ Installing dependencies…"
npm install

echo ""
echo "▸ Building production bundle…"
npm run build

echo ""
echo "▸ Deploying Firestore rules…"
firebase deploy --only firestore:rules,firestore:indexes

# ── Deploy functions if requested ──
if [ "$DEPLOY_FUNCTIONS" = true ]; then
  echo ""
  echo "▸ Building and deploying Cloud Functions…"
  echo "  (Make sure GEMINI_API_KEY secret is set:"
  echo "   firebase functions:secrets:set GEMINI_API_KEY)"
  echo ""
  cd functions
  npm install
  cd ..
  firebase deploy --only functions
fi

# ── Deploy hosting ──
echo ""
echo "▸ Deploying to Firebase Hosting…"
firebase deploy --only hosting

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  ✓ Deploy complete!"
echo "  🌐 https://elevated-crossing-jv4kj.web.app"
echo "  🌐 https://elevated-crossing-jv4kj.firebaseapp.com"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  Next steps:"
echo "  1. Open the URL on your Android phone in Chrome"
echo "  2. Tap the 'Add to Home Screen' banner → installs as app"
if [ "$DEPLOY_FUNCTIONS" = false ]; then
  echo ""
  echo "  To also deploy the AI shortage monitor (Cloud Function):"
  echo "  firebase functions:secrets:set GEMINI_API_KEY"
  echo "  bash deploy.sh --functions"
fi
echo ""
