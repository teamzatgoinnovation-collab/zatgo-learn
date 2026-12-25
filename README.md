# ZatGo Learn
Monorepo: `api/` (NestJS + Prisma + Postgres), `web/` (Next.js), `mobile/` (Flutter), `infra/` (dev compose + `infra/prod` deployment kit, see `infra/prod/DEPLOY.md`).

## Run the API locally
```bash
docker compose -f infra/docker-compose.yml up -d db
cd api && cp .env.example .env     # set JWT secrets; OTP_DEV_LOG=true prints codes to the console
npm i && npx prisma migrate dev && npx prisma db seed
npm run start:dev                  # http://localhost:3001  (Swagger: /docs)
```
Auth: `POST /auth/email/request-otp` → `POST /auth/email/verify-otp`, or `POST /auth/google` with a Google ID token (set `GOOGLE_CLIENT_IDS`).
