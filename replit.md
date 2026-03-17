# SchoolOS — Replit Environment

## Project Overview

Multi-tenant SaaS School ERP (Phase 1). Monorepo with:
- **`frontend/`** — Next.js 15 app (port 5000)
- **`backend/`** — NestJS 11 REST API (port 3001)
- **PostgreSQL** — Replit-provisioned Helium database
- **Redis 7** — Installed via Nix (`redis-server`)

## Architecture

```
start.sh                  ← Single startup script
├── redis-server           ← Daemonized on port 6379
├── backend/dist/main.js   ← NestJS API on port 3001
└── frontend/pnpm dev      ← Next.js on port 5000 (webview)
```

The frontend (port 5000) is the user-facing webview. The backend API runs on port 3001 as a background service.

## Key Configuration

- **Workflow**: `Start application` → runs `bash start.sh`
- **Frontend port**: 5000 (required for Replit webview)
- **Backend port**: 3001
- **API URL**: `NEXT_PUBLIC_API_URL=https://<replit-dev-domain>/v1`
- **CORS**: Configured to allow the Replit dev domain

## Environment Variables

All set via Replit Secrets/Env Vars:

| Variable | Value |
|---|---|
| `NODE_ENV` | `development` |
| `API_PORT` | `3001` |
| `API_PREFIX` | `v1` |
| `DATABASE_HOST` | `helium` (Replit Postgres) |
| `DATABASE_URL` | Runtime-managed by Replit |
| `DATABASE_PASSWORD` | `password` |
| `JWT_SECRET` | Auto-generated (64-char hex) |
| `JWT_REFRESH_SECRET` | Auto-generated (64-char hex) |
| `REDIS_HOST` | `localhost` |
| `REDIS_URL` | `redis://localhost:6379` |
| `EMAIL_PROVIDER` | `console` (logs to stdout) |
| `SMS_PROVIDER` | `console` (logs to stdout) |

## Database Migrations

Migrations live in `backend/src/database/migrations/`. Run via:
```bash
cd backend && pnpm run migration:run
```

Migration class names MUST end in a numeric timestamp (TypeORM requirement).

| # | Migration | Notes |
|---|---|---|
| 001 | Initial schema | schools, users, memberships |
| 002 | Permissions table | RBAC permission records |
| 003 | Academics core | years, classes, sections, class_sections, subjects, subject_groups |
| 004 | Academics assignments | class_section_subjects, class_teacher_assignments, teacher_subject_assignments |
| 005 | class_sections status | Adds `status` column; DB partial unique index for `academic_years.is_current` per school |

## Path Aliases

Backend uses TypeScript path aliases:
- `@schoolos/config` → `./src/config` (dev) / `./dist/config` (runtime)
- `@schoolos/types` → `./src/types` (dev) / `./dist/types` (runtime)

Runtime resolution uses `tsconfig-paths/register` with `tsconfig.paths.json`.

## Seeding the Database

After migrations, seed a demo school + admin user:
```bash
cd backend && pnpm run seed
```

Login credentials after seed:
- Email: `admin@demo.schoolos.com`
- Password: `Admin@123`
- OTP: Printed in the API server console (development mode)

## Building the Backend

```bash
cd backend
rm -f tsconfig.build.tsbuildinfo
./node_modules/.bin/tsc -p tsconfig.build.json
```

## Dependencies

- Node.js 20 (Replit module)
- pnpm 10 (Replit built-in)
- Redis 7 (Nix: `redis`)
- PostgreSQL (Replit `blueprint:javascript_database`)
