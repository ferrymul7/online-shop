"""Fill a tests/e2e/*.pw.js snippet: __BASE_URL__ from argv[2], and __NAME__ from
the environment variable E2E_NAME. Values are escaped for a '...' JS string."""
import json, os, re, sys

src = open(sys.argv[1]).read().replace("__BASE_URL__", sys.argv[2])

def fill(m):
    value = os.environ.get("E2E_" + m.group(1))
    if value is None:
        sys.exit(f"set E2E_{m.group(1)}")
    return json.dumps(value)[1:-1]

print(re.sub(r"__([A-Z_]+)__", fill, src))
