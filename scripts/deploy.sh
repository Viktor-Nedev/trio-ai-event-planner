#!/usr/bin/env bash
# Build the site and publish dist/ to the gh-pages branch.
# .env.local is moved aside during the build so a local Gemini key can never end up in the public bundle.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

KEY=""
if [ -f .env.local ]; then
  KEY=$(grep -E '^VITE_GEMINI_API_KEY=' .env.local | cut -d= -f2- | tr -d '\r\n' || true)
  mv .env.local .env.local.bak
fi
restore() { [ -f "$ROOT/.env.local.bak" ] && mv "$ROOT/.env.local.bak" "$ROOT/.env.local"; true; }
trap restore EXIT

npx vite build
if [ -n "$KEY" ] && grep -rqF "$KEY" dist; then
  echo "ABORT: API key found in dist/" >&2
  exit 1
fi
touch dist/.nojekyll

REMOTE=$(git remote get-url origin)
cd dist
rm -rf .git
git init -q -b gh-pages
git add -A
git commit -q -m "Deploy $(date '+%Y-%m-%d %H:%M')"
git push -qf "$REMOTE" gh-pages
rm -rf .git
echo "Deployed."
