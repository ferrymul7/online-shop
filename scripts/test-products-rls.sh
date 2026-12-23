#!/usr/bin/env bash
# Checks the products access rules through the data API, against the LOCAL backend
# started by `aws amplifygen3 local run` (Requirements 1.5, 5.2, 5.5).
#   - signed out: reads active products only, can't write
#   - signed in, not an owner: reads active products only, can't write
#   - owner (in private.admins): reads everything, can insert, update, delete
#   - public sign-up is refused
# Creates two throwaway users and test rows, and removes them at the end.
set -uo pipefail

API="${AMPLIFY_BACKEND_URL:-http://localhost:3001}"
KEY="${AMPLIFY_BACKEND_PUBLISHABLE_KEY:-hpk_v1.local}"
OWNER="rls-owner@example.test"
OTHER="rls-other@example.test"
WORK="$(mktemp -d)"
PASS="$(openssl rand -base64 18)"
FAILS=0

q() { aws amplifygen3 local db query "$1" --output json --no-cli-pager; }
check() { # name expected actual
  if [[ "$2" == "$3" ]]; then echo "PASS  $1"; else echo "FAIL  $1 (expected $2, got $3)"; FAILS=$((FAILS+1)); fi
}
status() { # method path token [body]
  local args=(-s -o "$WORK/body" -w '%{http_code}' -X "$1" "$API$2" -H "apikey: $KEY" -H 'content-type: application/json' -H 'Prefer: return=representation')
  [[ -n "$3" ]] && args+=(-H "Authorization: Bearer $3")
  [[ $# -ge 4 ]] && args+=(-d "$4")
  curl "${args[@]}"
}
slugs() { # token -> comma-separated test slugs visible
  status GET "/rest/products?select=slug&slug=like.rls-test-*&order=slug" "$1" >/dev/null
  python3 -c "import json,sys;print(','.join(r['slug'] for r in json.load(open(sys.argv[1]))))" "$WORK/body"
}
token() { # email -> JWT
  curl -s -c "$WORK/jar-$1" -o /dev/null -X POST "$API/auth/sign-in/email" -H "apikey: $KEY" \
    -H 'content-type: application/json' -d "{\"email\":\"$1\",\"password\":\"$PASS\"}"
  curl -s -b "$WORK/jar-$1" -H "apikey: $KEY" "$API/auth/token" | python3 -c "import json,sys;print(json.load(sys.stdin).get('token',''))"
}
cleanup() {
  q "delete from public.products where slug in ('rls-test-active','rls-test-inactive','rls-test-new')" >/dev/null 2>&1
  for u in "$OWNER" "$OTHER"; do aws amplifygen3 local backend user delete --email "$u" --yes --no-cli-pager >/dev/null 2>&1; done
  rm -rf "$WORK"
}
trap cleanup EXIT

# Setup
q "insert into public.products (slug, name, price_sgd, active, display_order) values
   ('rls-test-active','RLS test active',10,true,900), ('rls-test-inactive','RLS test inactive',10,false,901)" >/dev/null
for u in "$OWNER" "$OTHER"; do
  printf '%s\n' "$PASS" | aws amplifygen3 local backend user create --email "$u" --email-verified --no-cli-pager >/dev/null
done
OWNER_ID="$(aws amplifygen3 local backend user get --email "$OWNER" --output json --no-cli-pager | python3 -c "import json,sys;d=json.load(sys.stdin);d=d.get('data',d);print(d.get('Id') or d.get('id'))")"
q "insert into private.admins (user_id) values ('$OWNER_ID')" >/dev/null
T_OWNER="$(token "$OWNER")"; T_OTHER="$(token "$OTHER")"
[[ -n "$T_OWNER" && -n "$T_OTHER" ]] || { echo "FAIL  could not get tokens"; exit 1; }

NEW='{"slug":"rls-test-new","name":"RLS test new","price_sgd":12}'

# Signed out
check "anon sees active only"            "rls-test-active" "$(slugs '')"
check "anon insert refused"              "401"             "$(status POST /rest/products '' "$NEW")"

# Signed in, not an owner
check "non-owner sees active only"       "rls-test-active" "$(slugs "$T_OTHER")"
check "non-owner insert refused"         "409"             "$(status POST /rest/products "$T_OTHER" "$NEW")"
status PATCH "/rest/products?slug=eq.rls-test-active" "$T_OTHER" '{"price_sgd":1}' >/dev/null
check "non-owner update changes 0 rows"  "[]"              "$(tr -d ' \n' < "$WORK/body")"
status DELETE "/rest/products?slug=eq.rls-test-active" "$T_OTHER" >/dev/null
check "non-owner delete changes 0 rows"  "[]"              "$(tr -d ' \n' < "$WORK/body")"

# Owner
check "owner sees inactive too"          "rls-test-active,rls-test-inactive" "$(slugs "$T_OWNER")"
check "owner insert allowed"             "201"             "$(status POST /rest/products "$T_OWNER" "$NEW")"
status PATCH "/rest/products?slug=eq.rls-test-new" "$T_OWNER" '{"price_sgd":15}' >/dev/null
check "owner update allowed"             "15.00"           "$(python3 -c "import json,sys;r=json.load(open(sys.argv[1]));print('%.2f'%float(r[0]['price_sgd']) if r else '')" "$WORK/body")"
status DELETE "/rest/products?slug=eq.rls-test-new" "$T_OWNER" >/dev/null
check "owner delete allowed"             "rls-test-new"    "$(python3 -c "import json,sys;r=json.load(open(sys.argv[1]));print(r[0]['slug'] if r else '')" "$WORK/body")"

# Sign-up disabled
status POST /auth/sign-up/email '' '{"email":"rls-signup@example.test","password":"'"$PASS"'","name":"x"}' >/dev/null
check "public sign-up refused"           "EMAIL_PASSWORD_SIGN_UP_DISABLED" "$(python3 -c "import json,sys;print(json.load(open(sys.argv[1])).get('code',''))" "$WORK/body" 2>/dev/null)"

echo "---"; [[ $FAILS -eq 0 ]] && echo "All checks passed" || echo "$FAILS check(s) failed"
exit $FAILS
