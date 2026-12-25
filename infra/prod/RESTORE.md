# Restore (database)
    gunzip -c backups/db-YYYYmmdd-HHMMSS.sql.gz | docker compose exec -T db psql -U zatgo -d zatgolearn
To restore into a clean DB: `docker compose down`, `docker volume rm zatgolearn_pgdata`, `docker compose up -d db`, then run the command above and `./deploy.sh`.
