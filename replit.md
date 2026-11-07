# Edu Connect

A San José State University student directory for connecting people across colleges and majors.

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
- Email-code login uses the configured Clerk auth service and its Replit-managed secrets; no separate email API key is needed. The PostgreSQL/Drizzle database stores directory profiles.
- `pnpm --filter @workspace/db run push` applies development database schema changes only; production is not modified by this command.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB library: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: Vite frontend and esbuild API bundle

## Where things live

- `artifacts/edu-connect/index.html` — active page markup.
- `artifacts/edu-connect/src/main.js` and `style.css` — active directory behavior and styling. The React entry files are scaffold code, not the active page.
- `artifacts/api-server/src/` — Express API.
- `lib/` — shared API contracts, generated clients, and database library.

## Architecture decisions

- Clerk remains the single identity source for profile ownership and authenticated resume access.
- Email and resume files are private; the public directory API returns only names, college, major, and optional external links.
- Resume files are stored in private Object Storage; PostgreSQL keeps their object path and original filename.

## Product

The directory starts empty and loads saved profiles from PostgreSQL. A profile requires first name, last name, a verified `@sjsu.edu` email, college, and major; middle name, a PDF/DOCX resume up to 10 MB, and up to three external links are optional. Email and resume are not public.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
