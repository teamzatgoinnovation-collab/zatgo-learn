#!/usr/bin/env bash
# Read-only checks. Run on the Hetzner server BEFORE the first deploy:  bash preflight.sh
set -u
WEB_DOMAIN=${WEB_DOMAIN:-zatgolearn.zatgoinnovation.com}
API_DOMAIN=${API_DOMAIN:-api.zatgolearn.zatgoinnovation.com}
echo "== OS / resources"; . /etc/os-release; echo "$PRETTY_NAME  arch=$(uname -m)"; free -h | sed -n 1,2p; df -h / | tail -1
echo; echo "== Docker"; docker --version 2>&1; docker compose version 2>&1 | head -1
echo; echo "== Who listens on :80 / :443 (decides Caddy vs existing proxy)"
(ss -tlnp 2>/dev/null || sudo ss -tlnp) | awk 'NR==1 || /:(80|443) /'
echo; echo "== Other proxies/containers already running"
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}' 2>&1 | head -20
systemctl is-active nginx apache2 caddy traefik 2>/dev/null | paste -sd' ' | sed 's/^/host services (nginx apache2 caddy traefik): /'
echo; echo "== Ports this stack needs on 127.0.0.1"
for p in 4100 4101; do ss -tln 2>/dev/null | grep -q ":$p " && echo "  :$p  IN USE (change the port in docker-compose.yml)" || echo "  :$p  free"; done
echo; echo "== Firewall"; (sudo ufw status 2>/dev/null || echo "ufw not available/unprivileged") | head -8
echo; echo "== DNS (must point to this server's public IP)"
MYIP=$(curl -fs https://api.ipify.org || echo "?"); echo "this server: $MYIP"
for d in "$WEB_DOMAIN" "$API_DOMAIN"; do echo "$d -> $(getent hosts "$d" | awk '{print $1}' | head -1)"; done
