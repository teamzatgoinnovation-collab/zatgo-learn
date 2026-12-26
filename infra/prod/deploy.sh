#!/usr/bin/env bash
# Usage on the server (from /opt/zatgo-learn):
#   ./deploy.sh              deploy TAG (default: latest), migrate, health-check, auto-rollback on failure
#   TAG=<git-sha> ./deploy.sh
#   ./deploy.sh seed         load languages/categories/sample data (+ ADMIN_EMAIL admin) — safe to re-run
#   ./deploy.sh logs         tail logs
set -euo pipefail
cd "$(dirname "$0")"
[ -f .env ] || { echo "Missing .env — copy .env.example and fill it in."; exit 1; }
_REG="${REGISTRY:-}"          # keep a registry passed in by CI over the .env default
set -a; . ./.env; set +a
[ -n "$_REG" ] && REGISTRY="$_REG"

# refuse placeholder / empty required values
for v in POSTGRES_PASSWORD JWT_ACCESS_SECRET JWT_REFRESH_SECRET SMTP_USER SMTP_PASS WEB_DOMAIN API_DOMAIN ACME_EMAIL; do
  val="${!v:-}"; if [ -z "$val" ] || [[ "$val" == CHANGE_ME* ]]; then echo "Set $v in .env"; exit 1; fi
done

# Reverse proxy: (1) an existing nginx-proxy container -> join its network (VIRTUAL_HOST),
# (2) something else owns :80/:443 -> use a host proxy (see nginx-zatgolearn.conf), (3) nothing -> bundled Caddy.
PROFILE=(); FILES=(-f docker-compose.yml)
NGP=$(docker ps --format '{{.Names}}\t{{.Image}}' | awk -F'\t' '$2 ~ /nginxproxy\/nginx-proxy|jwilder\/nginx-proxy/ {print $1; exit}')
if [ -n "$NGP" ]; then
  PROXY_NETWORK=$(docker inspect "$NGP" --format '{{range $k,$v := .NetworkSettings.Networks}}{{$k}}{{"\n"}}{{end}}' | head -1)
  export PROXY_NETWORK; FILES+=(-f docker-compose.vhost.yml)
  echo "[proxy] found $NGP on network $PROXY_NETWORK -> joining it (VIRTUAL_HOST/LETSENCRYPT_HOST)"
elif ss -tln 2>/dev/null | grep -qE ':(80|443) '; then
  if docker ps --format '{{.Names}}' | grep -q '^zatgolearn-caddy'; then PROFILE=(--profile caddy)
  else echo "[proxy] :80/:443 already used by another service -> using existing proxy (see nginx-zatgolearn.conf)"; fi
else PROFILE=(--profile caddy); echo "[proxy] :80/:443 free -> starting bundled Caddy (automatic HTTPS)"; fi
DC=(docker compose "${FILES[@]}" "${PROFILE[@]}")

case "${1:-deploy}" in
  seed) "${DC[@]}" run --rm --no-deps api node dist-seed/seed.js; exit 0 ;;
  logs) "${DC[@]}" logs -f --tail=100; exit 0 ;;
esac

export TAG="${TAG:-latest}"
PREV=$(cat .last_tag 2>/dev/null || true)
echo "[deploy] TAG=$TAG (previous: ${PREV:-none})"
if [ "${USE_LOCAL_IMAGES:-0}" = 1 ]; then
  echo "[deploy] using images already loaded on this server (no pull, no build)"
  "${DC[@]}" up -d --no-build --remove-orphans
elif "${DC[@]}" pull --quiet db api web 2>/dev/null; then
  "${DC[@]}" up -d --remove-orphans                 # images from the registry (CI)
else
  echo "[deploy] registry pull unavailable -> building on this server"
  "${DC[@]}" up -d --build --remove-orphans
fi

echo "[deploy] waiting for API health…"
ok=0; for i in $(seq 1 40); do
  if curl -fs http://127.0.0.1:4101/health >/dev/null; then ok=1; break; fi; sleep 3
done
if [ "$ok" = 1 ] && curl -fs http://127.0.0.1:4100/ -o /dev/null; then
  echo "$TAG" > .last_tag; docker image prune -f >/dev/null; echo "[deploy] OK — https://$WEB_DOMAIN"
else
  echo "[deploy] HEALTH CHECK FAILED"; "${DC[@]}" logs --tail=60 api web || true
  if [ -n "$PREV" ] && [ "$PREV" != "$TAG" ]; then
    echo "[deploy] rolling back to $PREV"; TAG="$PREV" "${DC[@]}" up -d --remove-orphans
  fi
  exit 1
fi
