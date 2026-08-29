# Devscribed Admin

Internal budgeting tool. This is step 1: managing members and projects.

Specifications live in [specs/](specs). Start with
[specs/budgeting/01-summary.md](specs/budgeting/01-summary.md) for the domain and
[specs/budgeting/02-members-and-projects.md](specs/budgeting/02-members-and-projects.md)
for what is actually built. Technical decisions are recorded in
[specs/00-tech-stack.md](specs/00-tech-stack.md).

## Stack

Nx monorepo on pnpm, with a NestJS API, a Next.js frontend (client-side only, no
SSR), PostgreSQL through TypeORM, and SCSS Modules for styling.

```
apps/api      NestJS API on port 4000
apps/web      Next.js frontend on port 3000
apps/e2e      Playwright end-to-end tests
libs/shared   Enums and DTO types shared by both apps
```

## Requirements

- Node.js 20+
- pnpm 10 (pnpm 11 requires Node 22, so install with `npm i -g pnpm@10` if the
  bundled corepack shim fails)
- Docker Desktop, for PostgreSQL

## Getting started

```bash
pnpm install
cp .env.example .env
pnpm db:up        # starts PostgreSQL on host port 5433
pnpm dev          # API on :4000, web on :3000
```

Then open http://localhost:3000. Tables are created automatically on first run:
TypeORM runs with `synchronize: true` and there are no migrations.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Runs the API and the web app together |
| `pnpm dev:api` | API only |
| `pnpm dev:web` | Web only |
| `pnpm build` | Builds both apps |
| `pnpm typecheck` | Type-checks every project |
| `pnpm e2e` | Playwright end-to-end tests |
| `pnpm db:up` / `pnpm db:down` | Start / stop PostgreSQL |
| `pnpm db:reset` | Destroys the database volume and starts a fresh one |

## Tests

`pnpm e2e` starts its own API and web server on ports 4001 and 3001, backed by
the separate `devscribed_admin_test` database, so a test run never touches
development data. Docker must be running first.

## Notes

- No authentication. This runs on localhost only and is not deployed anywhere.
- All money is USD, stored as `numeric(12,2)`.
- The data model is a snapshot of the current month: editing a salary overwrites
  the previous value and no history is kept.
