#!/usr/bin/env bash
# Build the site and publish dist/ to the gh-pages branch.
# .env.local is moved aside during the build so a private local key can never end up in the public bundle.
# The only key that may ship is the owner-approved demo key in .env.production.local (gitignored).
# DEMO_KEY=0 builds without the demo key too (visitors then paste their own key or use the offline playbook).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

restore() {
  [ -f "$ROOT/.env.local.bak" ] && mv "$ROOT/.env.local.bak" "$ROOT/.env.local"
  [ -f "$ROOT/.env.production.local.bak" ] && mv "$ROOT/.env.production.local.bak" "$ROOT/.env.production.local"
  true
}
trap restore EXIT

PUBLIC_KEY=""
if [ -f .env.production.local ]; then
  if [ "${DEMO_KEY:-1}" = "0" ]; then
    mv .env.production.local .env.production.local.bak
  else
    PUBLIC_KEY=$(grep -E '^VITE_GEMINI_API_KEY=' .env.production.local | cut -d= -f2- | tr -d '\r\n' || true)
  fi
fi
KEY=""
if [ -f .env.local ]; then
  KEY=$(grep -E '^VITE_GEMINI_API_KEY=' .env.local | cut -d= -f2- | tr -d '\r\n' || true)
  mv .env.local .env.local.bak
fi

npx vite build
if [ -n "$KEY" ] && [ "$KEY" != "$PUBLIC_KEY" ] && grep -rqF "$KEY" dist; then
  echo "ABORT: API key found in dist/" >&2
  exit 1
fi
if [ -n "$PUBLIC_KEY" ]; then echo "Demo key: built in."; else echo "Demo key: none (visitors paste their own)."; fi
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
