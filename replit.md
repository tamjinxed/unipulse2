# UniPulse

Student Mental Health Monitoring & Early Intervention System — a web platform that proactively monitors student well-being through periodic assessments, risk scoring, anonymous support channels, and psychologist dashboards.

## Run & Operate

- `pnpm --filter @workspace/unipulse run dev` — run the frontend (port assigned by workflow)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, TailwindCSS, Recharts, wouter, @tanstack/react-query
- Auth: Replit Auth (OIDC with PKCE) via `@workspace/replit-auth-web`
- API: Express 5 with Zod validation
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle table definitions (auth, assessments, appointments, messages, notifications)
- `artifacts/api-server/src/routes/` — Express route handlers by domain
- `artifacts/unipulse/src/` — React frontend (pages/, components/)
- `lib/api-client-react/src/generated/` — generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — generated Zod validation schemas (do not edit)
- `lib/replit-auth-web/` — browser auth package (`useAuth` hook)

## Architecture decisions

- **OpenAPI-first**: All API contracts defined in `openapi.yaml`, hooks and Zod schemas auto-generated via Orval
- **Role-based access**: 4 roles (student, psychologist, faculty, admin) stored in `users` table; `authMiddleware` enriches `req.user` with `role` from DB on every request
- **Risk calculation**: Weighted scoring per category (sleep/stress weight 1.5x); behavioral alerts trigger on 20+ point drops between assessments
- **Anonymous support**: Conversations and appointments have `isAnonymous` flag; psychologist sees "Anonymous Student" label; real identity preserved for crisis escalation
- **Session-based auth**: OIDC sessions stored in PostgreSQL `sessions` table; no JWT in client

## Product

- **Students**: Take monthly assessments (multi-step wizard), view wellness trends and risk level, request appointments (with anonymous mode), chat with counselor, receive personalized recommendations
- **Psychologists**: Monitor high-risk student caseload, view subcategory breakdowns, assign monitoring frequency, manage appointments, message students
- **Faculty advisors**: Read-only color-coded risk level view for advisees
- **Admins**: User management with role assignment, campus stress heatmap by department, system-wide analytics

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after any OpenAPI spec change, before editing routes or frontend
- The `authMiddleware` loads `role` from DB on every authenticated request — keep this in mind for performance at scale
- `lucide-react` v5 removed some icon names (e.g. `CheckAll` → `CheckCheck`); verify icon names exist before using
- `format: email` and `format: uri` in the OpenAPI spec cause Orval to emit `zod.email()`/`zod.url()` which don't exist in zod v3 — avoid these format annotations

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `replit-auth` skill for auth flow details
