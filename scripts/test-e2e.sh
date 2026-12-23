#!/usr/bin/env bash
# Browser tests with the Playwright CLI: tests/e2e/<name>.pw.js
# Usage: scripts/test-e2e.sh <name> [base-url]   (name: cart | checkout | admin; default url http://localhost:3000)
# Needs `playwright-cli` (npm package @playwright/cli) and the site running at base-url.
# This project pins Node 24 with mise; if playwright-cli is only installed for another
# Node version, set PLAYWRIGHT_CLI to its path.
set -euo pipefail
PWCLI="${PLAYWRIGHT_CLI:-$(command -v playwright-cli || ls ~/.local/share/mise/installs/node/*/bin/playwright-cli 2>/dev/null | head -1)}"
[[ -x "$PWCLI" ]] || { echo "playwright-cli not found: npm install -g @playwright/cli, or set PLAYWRIGHT_CLI" >&2; exit 2; }
playwright-cli() { "$PWCLI" "$@"; }
NAME="${1:?usage: scripts/test-e2e.sh <cart|checkout|admin> [base-url]}"
BASE="${2:-http://localhost:3000}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"; trap 'cd "$WORK" && playwright-cli -s=e2e-$NAME close >/dev/null 2>&1; rm -rf "$WORK"' EXIT
cd "$WORK"   # playwright-cli writes its output files to the current folder
playwright-cli -s=e2e-$NAME open "$BASE" >/dev/null
# Fill __BASE_URL__ and __NAME__ placeholders (from E2E_NAME) without echoing values.
CODE="$(python3 "$HERE/scripts/e2e-fill.py" "$HERE/tests/e2e/${NAME}.pw.js" "$BASE")"
OUT="$(playwright-cli -s=e2e-$NAME run-code "$CODE" | python3 -c "
import sys, json, re
t = sys.stdin.read()
m = re.search(r'### Result\s*\n(.*?)(\n###|\Z)', t, re.S)
r = m.group(1).strip() if m else t
try: print(json.loads(r))
except Exception: print(r)")"
echo "$OUT"
! grep -q '^FAIL' <<< "$OUT"
