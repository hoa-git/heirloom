#!/usr/bin/env bash
# Deploy Heirloom to AWS Amplify Gen 3, then prove it with the same tests that run locally.
#
#   HEIRLOOM_AWS_ACCOUNT=123456789012 tools/deploy.sh                          preview environment (default)
#   HEIRLOOM_AWS_ACCOUNT=123456789012 CONFIRM_PRODUCTION=yes tools/deploy.sh production
#
# HEIRLOOM_AWS_ACCOUNT is the account that owns the app. It is required so that a machine with several AWS
# profiles never deploys into whatever other account the CLI happens to resolve.
#
# Credentials: whatever the AWS CLI resolves (AWS_PROFILE, AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY, SSO or the
# default profile in ~/.aws). This script never reads or writes a credential file in the repo.
# Region: AWS_REGION, else the profile's region, else us-east-1.
#
# Optional:
#   SKIP_TESTS=1                    deploy only
#   SEED_DEMO=1 DEMO_PASSWORD=...   seed the demo box (Nora, Ben, five cards, one shared) after the tests;
#                                   DEMO_KEEPER_EMAIL / DEMO_COUSIN_EMAIL override the demo addresses
set -euo pipefail

ENV_NAME="${1:-preview}"
cd "$(dirname "$0")/.."

say() { printf '\n== %s\n' "$*"; }
die() { printf 'deploy.sh: %s\n' "$*" >&2; exit 1; }

case "$ENV_NAME" in
  preview) ;;
  production) [ "${CONFIRM_PRODUCTION:-}" = "yes" ] || die "production is deliberate: rerun with CONFIRM_PRODUCTION=yes" ;;
  *) die "environment must be preview or production, got '$ENV_NAME'" ;;
esac

say "preflight"
command -v aws >/dev/null || die "AWS CLI v2.44+ is required (it carries 'aws amplifygen3')"
aws amplifygen3 help >/dev/null 2>&1 || die "this AWS CLI has no 'amplifygen3'; upgrade to 2.44 or later"
node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||(a===22&&b>=12)?0:1)' \
  || die "Node 22.12+ is required"
if [ -z "${AWS_REGION:-}" ] && [ -z "$(aws configure get region 2>/dev/null || true)" ]; then export AWS_REGION=us-east-1; fi
[[ "${HEIRLOOM_AWS_ACCOUNT:-}" =~ ^[0-9]{12}$ ]] || die "set HEIRLOOM_AWS_ACCOUNT to the 12 digit AWS account id that owns the app"
ident="$(aws sts get-caller-identity --output text --query '[Account,Arn]' 2>&1)" \
  || die "no usable AWS credentials ($ident). Run 'aws configure sso' or export AWS_PROFILE first."
[ "${ident%%[[:space:]]*}" = "$HEIRLOOM_AWS_ACCOUNT" ] || die "credentials are for account ${ident%%[[:space:]]*}, not $HEIRLOOM_AWS_ACCOUNT; pick the right AWS_PROFILE"
echo "account and caller: $ident"
echo "region: ${AWS_REGION:-$(aws configure get region)}"
echo "environment: $ENV_NAME"
# The upload is this folder; refuse if a secret-looking file could ride along.
for f in .env .env.local credentials.json; do [ -e "$f" ] && die "$f exists here; remove it before deploying"; done

say "local gate: types, lint, build"
[ -d node_modules ] || npm ci
npm run lint
npm run build

say "deploy (source upload, built in Amplify; migrations apply on the backend branch)"
out="$(mktemp)"; trap 'rm -f "$out"' EXIT
aws amplifygen3 deploy --env "$ENV_NAME" --yes --output json | tee "$out"

# The app URL: APP_URL wins; else the first https URL in the deploy result that is not the backend's own.
backend_json="$(aws amplifygen3 backend info --env "$ENV_NAME" --output json)"
export AMPLIFY_BACKEND_URL AMPLIFY_BACKEND_PUBLISHABLE_KEY
# backend info --output json: BackendUrl plus the publishable key (an hpk_ value); matched loosely on purpose.
pick() { node -e '
  const j = JSON.parse(process.argv[1]), want = process.argv[2]
  const vals = Object.entries(j).filter(([, v]) => typeof v === "string")
  const hit = want === "url"
    ? (j.BackendUrl ?? vals.find(([k, v]) => /url$/i.test(k) && /^https?:/.test(v))?.[1])
    : (j.PublishableKey ?? vals.find(([k, v]) => /key/i.test(k) && v.startsWith("hpk_"))?.[1])
  console.log(hit ?? "")' "$backend_json" "$1"; }
AMPLIFY_BACKEND_URL="$(pick url)"
AMPLIFY_BACKEND_PUBLISHABLE_KEY="$(pick key)"
[ -n "$AMPLIFY_BACKEND_URL" ] && [ -n "$AMPLIFY_BACKEND_PUBLISHABLE_KEY" ] || die "could not read the backend URL and key from: $backend_json"
APP_URL="${APP_URL:-$(node -e '
  const be = process.argv[2].replace(/\/+$/, "")
  const urls = [...require("fs").readFileSync(process.argv[1], "utf8").matchAll(/https:\/\/[^"\s]+/g)].map(m => m[0].replace(/\/+$/, ""))
  console.log(urls.find(u => !u.startsWith(be) && !/\/health$|console\.aws|amazonaws\.com\/(iam|cloudwatch)/.test(u)) ?? "")
' "$out" "$AMPLIFY_BACKEND_URL")}"
[ -n "$APP_URL" ] || die "deployed, but no app URL found in the deploy output; rerun with APP_URL=https://... SKIP_TESTS= to test it"
export AMPLIFY_ENV="$ENV_NAME"
echo "app: $APP_URL"
echo "backend: $AMPLIFY_BACKEND_URL"

say "signed-out smoke: deep link loads the SPA (spa_fallback)"
code="$(curl -s -o /dev/null -w '%{http_code}' "$APP_URL/s/00000000-0000-0000-0000-000000000000")"
[ "$code" = "200" ] || die "deep link returned HTTP $code; check spa_fallback in amplify.jsonc"

if [ -z "${SKIP_TESTS:-}" ]; then
  say "row level security, as real users through the Data API"
  npm run test:rls
  say "sample box, signed out, in Chrome against $APP_URL"
  npm run test:demo -- "$APP_URL"
  say "end to end in Chrome against $APP_URL"
  node test/e2e.mjs "$APP_URL"
fi

if [ -n "${SEED_DEMO:-}" ]; then
  [ -n "${DEMO_PASSWORD:-}" ] || die "SEED_DEMO needs DEMO_PASSWORD (kept out of the repo; store it in the keychain)"
  say "seed the demo box"
  node demo/seed.mjs
fi

say "done: $ENV_NAME is live at $APP_URL"
