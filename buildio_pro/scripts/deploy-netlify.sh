#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

usage() {
  printf '%s\n' 'Usage: pnpm deploy:<app> [--dry-run | --with-convex]'
}

if (( $# < 1 || $# > 2 )); then
  usage >&2
  exit 2
fi

app=$1
mode=${2:-}
static_site=false
case "$app" in
  web)              site_id=f43090ea-5809-4e7d-8e04-dcc6921b55ec ;;
  portfolio)        site_id=4ecd8710-8f17-478c-b611-3a13232f3760 ;;
  poker-planner)    site_id=10d0ae28-08b8-43c5-a00b-d692b212e0f2 ;;
  housie-game)      site_id=a4c90e86-1b2d-407f-93ee-26fc4d814c57 ;;
  scribble)         site_id=958e2e09-d4ed-42c0-bbbb-06cd025247b6 ;;
  secret-santa)     site_id=e8482a6f-da1f-46a7-a459-eda2ae378c2d ;;
  billezy)          site_id=1b4bbf6d-017f-419f-82ff-2d77d3fcae8d ;;
  e2e-pms)          site_id=aaf3cec0-7629-49c1-9f0e-0aa4c10d2754 ;;
  meal-card-finder) site_id=655eb8f7-d9af-4ae3-bf61-4c72e8d134a5 ;;
  jumpscare)        site_id=a73f3571-676c-44cc-8292-93dc8c47bea8; static_site=true ;;
  *) printf 'No Netlify site configured for %s.\n' "$app" >&2; exit 2 ;;
esac

case "$mode" in
  --help|-h) usage; exit 0 ;;
  --with-convex)
    case "$app" in
      poker-planner|housie-game|scribble|secret-santa|billezy) ;;
      *) printf '%s does not use the shared Convex backend.\n' "$app" >&2; exit 2 ;;
    esac
    ;;
  --dry-run|'') ;;
  *) usage >&2; exit 2 ;;
esac

if ! command -v netlify >/dev/null; then
  printf '%s\n' 'Install Netlify CLI with pnpm add -g netlify-cli, then run netlify login.' >&2
  exit 1
fi

if [[ ! -f "apps/$app/netlify.toml" ]]; then
  printf 'Missing apps/%s/netlify.toml.\n' "$app" >&2
  exit 1
fi

netlify_args=(--context production --filter "$app")
deploy_args=()
if [[ "$static_site" == true ]]; then
  publish_dir="$PWD/apps/$app"
  netlify_args=(--context production --cwd "$publish_dir")
  deploy_args=(--no-build --dir "$publish_dir")
  if [[ ! -f "$publish_dir/index.html" ]]; then
    printf 'Missing %s/index.html.\n' "$publish_dir" >&2
    exit 1
  fi
  if [[ "$mode" == --dry-run ]]; then
    printf 'Would upload %s directly to Netlify production (%s).\n' "$publish_dir" "$site_id"
    exit 0
  fi
fi

if [[ "$mode" == --dry-run ]]; then
  exec env NETLIFY_SITE_ID="$site_id" netlify build --dry "${netlify_args[@]}"
fi

if [[ "$mode" == --with-convex ]]; then
  printf '%s\n' 'Deploying the shared Convex backend to production (next-condor-138).'
  pnpm --filter=@workspace/games-convex-backend exec convex deploy \
    --env-file "$PWD/scripts/games-convex-production.env"
  printf 'Convex is live. If Netlify fails, fix the issue and rerun pnpm deploy:%s.\n' "$app"
fi

printf 'Publishing %s to Netlify production (%s).\n' "$app" "$site_id"
exec netlify deploy --site "$site_id" --prod "${netlify_args[@]}" "${deploy_args[@]}"
