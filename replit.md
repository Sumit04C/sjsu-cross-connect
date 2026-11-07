# Edu Connect

A student and instructor directory for finding people with shared research and career interests.

## Run & Operate

- Install dependencies with `pnpm install --frozen-lockfile` from the repository root.
- Start the managed `artifacts/edu-connect: web` workflow for the website at `/`.
- Start the managed `artifacts/api-server: API Server` workflow for the API at `/api`.
- Managed workflows supply `PORT` and `BASE_PATH`; do not run the website's dev script without these.
- API health check: `/api/healthz` returns `{"status":"ok"}`.
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Email-code login uses the configured Clerk auth service and its Replit-managed secrets; no separate email API key is needed. The unused database library requires `DATABASE_URL` only if database-backed features are added later.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB library: PostgreSQL + Drizzle ORM (not used by the current demo)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: Vite frontend and esbuild API bundle

## Where things live

- `artifacts/edu-connect/index.html` — active page markup.
- `artifacts/edu-connect/src/main.js` and `style.css` — active directory behavior and styling. The React entry files are scaffold code, not the active page.
- `artifacts/api-server/src/` — Express API.
- `lib/` — shared API contracts, generated clients, and unused database library.

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

The directory includes sample student/instructor profiles, text search, role and interest filters, and a student profile form. Added profiles remain in browser memory only and disappear on reload; the current frontend does not save profiles to the API. Users can sign in with an email and one-time code using the configured Clerk auth service.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
