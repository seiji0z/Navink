# Navink Backend (local dev)

This folder contains the Node.js + Express + TypeScript backend used to replace Supabase.

Prerequisites
- Node 20+
- Docker (for MySQL + Redis via docker-compose) or a running MySQL 8.x + Redis

Quick setup (recommended using Docker Compose)

1. From project root bring up MySQL + Redis:

```powershell
docker-compose up -d mysql redis
```

2. Install server deps and generate Prisma client:

```powershell
cd server
npm install
npx prisma generate
```

3. Create and apply migrations (will prompt):

```powershell
npx prisma migrate dev --name init
```

4. Seed admin user (uses `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` env vars if set):

```powershell
npm run seed
```

5. Run dev server:

```powershell
npm run dev
```

Notes
- Cookies are configured with `Secure: true` and `SameSite=Strict`. For local development you may need to run the frontend over HTTPS or adjust cookie settings temporarily.
- Cookies are configured with `Secure: true` and `SameSite=Strict`. The server will automatically set `secure: false` when `NODE_ENV !== 'production'` so local development is possible without HTTPS. For production ensure the app is served over HTTPS so cookies are transmitted securely.
- Uploaded files are stored under `server/uploads/<bucket>` where `bucket` defaults to `print-files`. The API upload accepts a `bucket` form field or query param.
- Socket.io is available on the same server; subscribe to `print:job:completed` and `print:job:failed` events.

Development workflows
- Direct API calls: recommended for reliability in dev. Set `VITE_API_URL` in the project root `.env` (or use the provided `.env.example`) to `http://127.0.0.1:4000` so the frontend calls the backend directly.
- Vite proxying: if you prefer same-origin proxying from the Vite dev server, run the frontend with `npm run dev` and the server will accept requests from `http://localhost:5173` by default. Note that when the backend runs in Docker, the backend container should use `FRONTEND_URL=http://host.docker.internal:5173` so CORS and Socket.IO allow the host frontend to connect.
