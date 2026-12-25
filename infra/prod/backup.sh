#!/usr/bin/env bash
# Nightly Postgres dump (+ uploaded media when stored on disk). Keeps 14 days.
# cron:  15 2 * * *  /opt/zatgo-learn/backup.sh >> /var/log/zatgolearn-backup.log 2>&1
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p backups
TS=$(date +%Y%m%d-%H%M%S)
docker compose exec -T db pg_dump -U zatgo -d zatgolearn --no-owner | gzip > "backups/db-$TS.sql.gz"
if [ -z "$(grep -E '^S3_BUCKET=.+' .env || true)" ]; then
  docker run --rm -v zatgolearn_uploads:/data:ro -v "$PWD/backups:/out" alpine tar czf "/out/uploads-$TS.tar.gz" -C /data .
fi
find backups -type f -mtime +14 -delete
ls -lh backups | tail -4
# Off-site copy (recommended): rclone copy backups/ remote:zatgo-learn-backups  (or rsync to another host / Hetzner Storage Box)
