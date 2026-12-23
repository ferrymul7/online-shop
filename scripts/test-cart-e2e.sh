#!/usr/bin/env bash
# Browser test of the cart (Requirements 2.1–2.3) with the Playwright CLI.
# Usage: scripts/test-cart-e2e.sh [base-url]   (default http://localhost:3000)
# Needs `playwright-cli` (npm package @playwright/cli) and the site running at base-url.
# This project pins Node 24 with mise; if playwright-cli is only installed for another
# Node version, set PLAYWRIGHT_CLI to its path.
set -euo pipefail
PWCLI="${PLAYWRIGHT_CLI:-$(command -v playwright-cli || ls ~/.local/share/mise/installs/node/*/bin/playwright-cli 2>/dev/null | head -1)}"
[[ -x "$PWCLI" ]] || { echo "playwright-cli not found: npm install -g @playwright/cli, or set PLAYWRIGHT_CLI" >&2; exit 2; }
playwright-cli() { "$PWCLI" "$@"; }
BASE="${1:-http://localhost:3000}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"; trap 'cd "$WORK" && playwright-cli -s=cart-e2e close >/dev/null 2>&1; rm -rf "$WORK"' EXIT
cd "$WORK"   # playwright-cli writes its output files to the current folder
playwright-cli -s=cart-e2e open "$BASE" >/dev/null
CODE="$(sed "s#__BASE_URL__#${BASE}#" "$HERE/tests/e2e/cart.pw.js")"
OUT="$(playwright-cli -s=cart-e2e run-code "$CODE" | python3 -c "
import sys, json, re
t = sys.stdin.read()
m = re.search(r'### Result\s*\n(.*?)(\n###|\Z)', t, re.S)
r = m.group(1).strip() if m else t
try: print(json.loads(r))
except Exception: print(r)")"
echo "$OUT"
! grep -q '^FAIL' <<< "$OUT"
