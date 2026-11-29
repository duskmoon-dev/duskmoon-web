#!/usr/bin/env bash
set -eu

cd "$(dirname "$0")/../.."

port=8000
base=/duskmoon-web
origin=${PAGES_ORIGIN:-http://localhost:$port}
preview=$(mktemp -d "${TMPDIR:-/tmp}/duskmoon-web-preview.XXXXXX")
trap 'rm -rf -- "$preview"' EXIT

PAGES_ORIGIN="$origin" PAGES_BASE_PATH="$base" \
  bun scripts/pages/build.mjs "$preview$base"

printf 'Duskmoon Web preview: %s%s/ (listening on all interfaces)\n' "$origin" "$base"
python3 -m http.server "$port" --bind :: --directory "$preview"
