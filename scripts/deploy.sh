#!/usr/bin/env bash
# Build the site and publish dist/ to the gh-pages branch.
# .env.local is moved aside during the build so a private local key can never end up in the public bundle.
# The only key that may ship is the owner-approved demo key in .env.production.local (gitignored).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

PUBLIC_KEY=""
if [ -f .env.production.local ]; then
  PUBLIC_KEY=$(grep -E '^VITE_GEMINI_API_KEY=' .env.production.local | cut -d= -f2- | tr -d '
' || true)
fi
KEY=""
if [ -f .env.local ]; then
  KEY=$(grep -E '^VITE_GEMINI_API_KEY=' .env.local | cut -d= -f2- | tr -d '\r\n' || true)
  mv .env.local .env.local.bak
fi
restore() { [ -f "$ROOT/.env.local.bak" ] && mv "$ROOT/.env.local.bak" "$ROOT/.env.local"; true; }
trap restore EXIT

npx vite build
if [ -n "$KEY" ] && [ "$KEY" != "$PUBLIC_KEY" ] && grep -rqF "$KEY" dist; then
  echo "ABORT: API key found in dist/" >&2
  exit 1
fi
[ -n "$PUBLIC_KEY" ] && echo "Demo key: built in." || echo "Demo key: none (visitors paste their own)."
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
