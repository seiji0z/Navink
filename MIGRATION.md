# Migration & Local Dev Guide

This file documents the steps to run the backend (MySQL + Redis) with Docker Compose, apply Prisma migrations, seed an admin user, and start the backend in development.

Prerequisites
- Docker & Docker Compose
- Node 20+ and npm

1) Start DB services (MySQL + Redis)

```powershell
# from project root
docker compose up -d mysql redis
```

2) Install server dependencies and generate Prisma client

```powershell
cd server
npm install
npx prisma generate
```

3) Create & apply Prisma migrations

Make sure `DATABASE_URL` is reachable (Docker compose started). Then:

```powershell
npx prisma migrate dev --name init
```

4) Seed admin user

You can override the seeded admin email/password with env vars `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.

```powershell
npm run seed
```

5) Run the backend (development)

```powershell
npm run dev
```

6) Frontend

Create a `.env` in the project root with `VITE_API_URL=http://localhost:4000` (or use the provided `.env.example`). Start the frontend with `npm run dev` from the root.

Notes
- For production you'll want to run `npm run build` in `server` and use the production `Dockerfile` or other deployment method.
- Cookies are HTTP-only, Secure in production, SameSite=Strict. For local development `secure` is disabled automatically.
