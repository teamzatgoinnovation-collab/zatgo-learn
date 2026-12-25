# ZatGo Learn — Hetzner deployment runbook

Hostnames: **web** `zatgolearn.zatgoinnovation.com` · **API** `api.zatgolearn.zatgoinnovation.com`
Stack (Docker Compose): Postgres · NestJS API · Next.js web · Caddy (only if the server has nothing on :80/:443).
Everything lives in `/opt/zatgo-learn` on the server. Images are built by GitHub Actions and pulled from GHCR.

## 0. One-time: DNS (at your DNS provider)
Create two **A** records → the Hetzner server's public IPv4 (add AAAA if you use IPv6):
`zatgolearn` and `api.zatgolearn` under `zatgoinnovation.com`. Wait until `dig +short <name>` shows the IP.

## 1. One-time: look at the server (read-only)
```bash
scp infra/prod/preflight.sh <user>@<server>:/tmp/ && ssh <user>@<server> 'bash /tmp/preflight.sh'
```
It reports: who owns :80/:443, running containers, free ports 4100/4101, firewall, DNS vs server IP.
- **:80/:443 free** → `deploy.sh` starts the bundled Caddy (automatic HTTPS). Open ports 80/443 in ufw / Hetzner firewall.
- **Another proxy owns them** → `deploy.sh` skips Caddy. Add the vhosts from `nginx-zatgolearn.conf` (host nginx + certbot), or point your Traefik/Caddy at `127.0.0.1:4100` (web) and `127.0.0.1:4101` (api).
- Change `4100/4101` in `docker-compose.yml` if either is taken.

## 2. One-time: prepare the server
```bash
sudo mkdir -p /opt/zatgo-learn && sudo chown $USER /opt/zatgo-learn
# also create a deploy user/key for CI (see step 3); docker must be usable by that user (docker group)
```
Copy the deploy files once (CI re-syncs them on every deploy):
```bash
rsync -az infra/prod/ <user>@<server>:/opt/zatgo-learn/
ssh <user>@<server>
cd /opt/zatgo-learn && cp .env.example .env && chmod 600 .env && nano .env
```
Fill `.env`: domains, `ACME_EMAIL`, `REGISTRY=ghcr.io/<github-owner-lowercase>`, strong secrets
(`openssl rand -hex 24` for Postgres, `openssl rand -hex 32` for each JWT secret), SMTP (Gmail app password), `GOOGLE_*`, `ADMIN_EMAIL`.
The API **refuses to start** in production with dev/weak JWT secrets or `OTP_DEV_LOG=true`.

## 3. GitHub: secrets & variables (repo → Settings)
| Type | Name | Value |
|---|---|---|
| Secret | `SSH_HOST`, `SSH_USER` | server address and deploy user |
| Secret | `SSH_KEY` | private key of a **dedicated deploy key** (add its public half to the server user's `authorized_keys`) |
| Secret | `SSH_KNOWN_HOSTS` | output of `ssh-keyscan -p 22 <server>` |
| Secret | `SSH_PORT` | optional, default 22 |
| Variable | `API_DOMAIN` | `api.zatgolearn.zatgoinnovation.com` |
| Variable | `GOOGLE_WEB_CLIENT_ID` | web OAuth client id (baked into the web bundle) |

Create an Environment named **production** and add required reviewers if you want manual approval before each deploy.
Make the GHCR packages readable by the server (the workflow logs the server in with the job token during deploy).

## 4. Deploy
Push to `main` → verify → build & push images → rsync deploy files → `./deploy.sh` on the server:
pull images, `prisma migrate deploy` (runs when the API starts), health-check, **automatic rollback** to the previous tag on failure.
Manual: `ssh server 'cd /opt/zatgo-learn && TAG=<git-sha> ./deploy.sh'`.

First deploy only — load languages/categories and make `ADMIN_EMAIL` an admin:
```bash
./deploy.sh seed      # note: also inserts the 6 sample courses; delete them in /admin if unwanted
```
> Building on the server instead (no CI): `git clone` the repo somewhere, `export SRC_DIR=/path/to/repo` and run `./deploy.sh` — it falls back to local builds if the registry pull fails.

## 5. Google sign-in (production)
Google Cloud Console → Credentials → OAuth client (Web): authorised JS origin `https://zatgolearn.zatgoinnovation.com`.
Put the client id in `GOOGLE_WEB_CLIENT_ID` (GitHub variable, then redeploy) and in `GOOGLE_CLIENT_IDS` (server `.env`, comma-separate Android/iOS ids).

## 6. Hardening checklist (server)
- ufw: allow 22, 80, 443 only (`ufw allow OpenSSH && ufw allow 80,443/tcp && ufw enable`); Postgres is never published.
- SSH key-only login, `fail2ban`, unattended security upgrades.
- Backups: `crontab -e` → `15 2 * * * /opt/zatgo-learn/backup.sh >> /var/log/zatgolearn-backup.log 2>&1`, and copy `backups/` off the server (Hetzner Storage Box / rclone). Restore steps: `RESTORE.md`. **Do a restore drill once.**
- Large video uploads: for real traffic use Hetzner Object Storage (`S3_*` in `.env`, bucket CORS must allow `PUT` from the web origin) instead of the local `uploads` volume.
- Mobile release: remove `android:usesCleartextTraffic="true"` from the Android manifest, build with `--dart-define=API_URL=https://api.zatgolearn.zatgoinnovation.com` and `--dart-define=GOOGLE_SERVER_CLIENT_ID=<web client id>`.

## Smoke test after deploy
```bash
curl -s https://api.zatgolearn.zatgoinnovation.com/health      # {"status":"ok",…}
curl -sI https://zatgolearn.zatgoinnovation.com | head -1        # HTTP/2 200
```
Then sign in with an email code (check the inbox — codes are emailed in production), open `/admin`, upload a test video.

## Rollback
Automatic on failed health check. Manual: `TAG=<older-sha> ./deploy.sh` (previous good tag is in `.last_tag`).
