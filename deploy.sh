#!/bin/bash
# Deploy deltek-timekeeping to Vercel once the project exists.
# Usage: ./deploy.sh deltek-timekeeping
# Uploads source files (excluding node_modules, .next, .git, data/),
# collects each file's SHA1 + size, then creates a production deployment.
set -euo pipefail

PROJECT="${1:-deltek-timekeeping}"
TEAM_ID="team_O5zTuRW8Nh16kZius23M6qhR"
VERCEL_BIN="/opt/hatch/bin/vercel"
WORKDIR="$(cd "$(dirname "$0")" && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# 1. Gather the files to upload.
cd "$WORKDIR"
find . -type f \
  -not -path './node_modules/*' -not -path './.next/*' -not -path './.git/*' -not -path './data/*' \
  | sed 's|^\./||' | sort > "$TMP/files.txt"

# 2. Upload each file (base64) and record sha + size.
: > "$TMP/files.json"
while IFS= read -r f; do
  sha="$(sha1sum "$f" | cut -d' ' -f1)"
  size="$(stat -c%s "$f")"
  b64="$(base64 -w0 "$f")"
  "$VERCEL_BIN" call-tool --name upload_file --args "{\"file\": \"$f\", \"content_base64\": \"$b64\"}" > /dev/null
  printf '{"file": "%s", "sha": "%s", "size": %s},\n' "$f" "$sha" "$size" >> "$TMP/files.json"
done < "$TMP/files.txt"
# Drop the trailing comma on the last entry.
sed -i '$ s/,$//' "$TMP/files.json"

FILES_JSON="$(paste -sd' ' "$TMP/files.json")"
BODY=$(cat <<JSON
{"name": "$PROJECT", "target": "production", "projectSettings": {"framework": "nextjs"}, "files": [$FILES_JSON]}
JSON
)

# 3. Create the production deployment.
"$VERCEL_BIN" call-tool --name create_deployment \
  --args "{\"requestBody\": $BODY, \"teamId\": \"$TEAM_ID\"}"
