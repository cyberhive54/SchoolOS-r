# SchoolOS

> Multi-tenant SaaS School ERP — open, Docker-native, production-grade

SchoolOS is a complete school management platform for Indian K-12 schools. It covers student management, admissions, academics, attendance, examinations, fees, HR, payroll, and communication — all under one roof with secure multi-tenancy.

---

## What's inside (Phase 1)

| Piece | What it does |
|-------|-------------|
| **backend/** | NestJS 11 REST API — authentication, multi-tenancy, RBAC, audit |
| **frontend/** | Next.js 15 web app — login, OTP, dashboard shell |
| **PostgreSQL 16** | Primary database (one DB, school-scoped queries) |
| **Redis 7** | Cache, session store, BullMQ job queues |
| **Nginx** | Reverse proxy for production |

---

## Prerequisites

| Tool | Minimum version |
|------|----------------|
| Docker Desktop | 24+ |
| Docker Compose | v2 (bundled with Docker Desktop) |
| Node.js | 22 LTS (only needed if running without Docker) |
| pnpm | 9+ (`npm install -g pnpm`) |

---

## Quick Start — Docker (recommended)

### 1. Clone and configure

```bash
git clone <repo-url> schoolos
cd schoolos

cp .env.example .env
```

Open `.env` and fill in the secrets:

```env
# Required — generate with: openssl rand -hex 32
JWT_SECRET=your-long-random-secret-here
JWT_REFRESH_SECRET=another-long-random-secret-here

# Database (can leave defaults for local dev)
DATABASE_NAME=schoolos
DATABASE_USER=schoolos
DATABASE_PASSWORD=choose-a-password

# Platform
PLATFORM_DOMAIN=localhost
CORS_ORIGINS=http://localhost:3000
```

### 2. Start all services

```bash
docker compose -f docker/docker-compose.dev.yml up
```

This starts:
- **PostgreSQL** on `localhost:5432`
- **Redis** on `localhost:6379`
- **API** on `http://localhost:4000`
- **Web** on `http://localhost:3000`

First boot takes ~2 minutes while Docker builds the images.

### 3. Run database migrations

Open a new terminal:

```bash
pnpm schoolos:migrate
```

### 4. Seed development data

```bash
pnpm schoolos:seed
```

This creates:
- A demo school (`slug: demo`)
- A super-admin user

**Login credentials:**
```
Email:    admin@demo.schoolos.com
Password: Admin@123
```

When you log in you'll receive a 6-digit OTP in the **API server console** (development mode). Copy it and enter it on the OTP page.

### 5. Open the app

| Service | URL |
|---------|-----|
| Web app | http://localhost:3000 |
| API | http://localhost:4000/v1/healthz |

---

## Useful Docker commands

```bash
# Start in background
docker compose -f docker/docker-compose.dev.yml up -d

# Stop all services
pnpm schoolos:down

# Watch logs for the API service
docker compose -f docker/docker-compose.dev.yml logs -f api

# Rebuild after code changes (if hot-reload doesn't pick them up)
docker compose -f docker/docker-compose.dev.yml build api

# Destroy everything including volumes (fresh start)
docker compose -f docker/docker-compose.dev.yml down -v
```

---

## Running without Docker (local development)

You still need PostgreSQL 16 and Redis 7 running locally.

```bash
# Install dependencies
cd backend && pnpm install
cd ../frontend && pnpm install

# Start the API (in backend/)
pnpm dev

# Start the web app (in frontend/)
pnpm dev
```

Environment variables must be set in `backend/.env` and `frontend/.env.local`.

---

## Multi-school / Tenant Header

SchoolOS is multi-tenant. Every API request must identify which school it belongs to. In development you can use the `X-School-ID` header:

```bash
curl -H "X-School-ID: <uuid-from-seed-output>" \
     http://localhost:4000/v1/healthz
```

In production, tenants are resolved via subdomain (`school-slug.schoolos.com`).

---

## Authentication flow

1. `POST /v1/auth/login` — enter email + password → a 6-digit OTP is generated
2. Check API server console for the OTP (dev mode; production sends to email/SMS)
3. `POST /v1/auth/verify-otp` → receive JWT access token + HttpOnly refresh token cookie
4. All further requests use `Authorization: Bearer <access-token>`
5. `POST /v1/auth/refresh` → rotate tokens when access token expires (15 min)
6. `POST /v1/auth/logout` → invalidate session

---

## Production deployment

Edit `.env` with real values (never commit it). Then:

```bash
docker compose -f docker/docker-compose.yml up -d
```

The production stack adds Nginx as a reverse proxy with TLS termination. Place your SSL certificates in `docker/nginx/ssl/`.

---

## Common issues

| Problem | Fix |
|---------|-----|
| Port already in use | Change port in `.env` and `docker-compose.dev.yml` |
| OTP not appearing | Check `docker logs schoolos_api` |
| DB connection error | Wait for Postgres health check (`docker ps` → healthy) |
| `pnpm schoolos:migrate` fails | Ensure `DATABASE_URL` in `.env` matches compose config |
| Hot-reload not working | Ensure volume mounts in compose are correct; try `docker compose restart api` |

---

## Project structure

```
schoolos/
├── backend/          NestJS 11 API (port 4000)
├── frontend/         Next.js 15 web app (port 3000)
├── docker/           Docker Compose files + Nginx config
├── documentation/    Architecture & coding guidelines
├── Progress-track/   Agent run logs + developer reference doc
└── .env.example      All required env vars documented
```

---

## License

MIT
