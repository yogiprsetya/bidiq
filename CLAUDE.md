<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Code Conventions

- Use named exports only (no default exports)
- Use arrow function components with block body (`{ return ... }`), except in `components/ui/*`
- Prefer early returns over nested conditionals
- Declare all `useState` calls at the top of the component, before other logic
- Test files use `.spec.*`, colocated with source
- Add a blank line between code blocks and markup blocks
- Validate input with Zod in route handlers
- No server actions — all mutations go through API routes

```ts
export const useProfile = () => {
  const { data, error, isLoading } = useSWR<Profile>('/api/profile');

  return { profile: data, error, isLoading };
};
```

# Tech Stack

- Framework: Next.js 16.3.4 (App Router), TypeScript 5, React 19.2.8
- UI: Tailwind CSS 4 + `@tailwindcss/postcss`, shadcn/ui, Base UI primitives (`@base-ui/react`)
- Icons: `@remixicon/react` (existing code may still use `lucide-react`)
- Auth: NextAuth.js v4 (Google OAuth)
- Database: PostgreSQL + Drizzle ORM (`drizzle-kit` for generate/migrate/studio)
- Validation: Zod; Forms: react-hook-form + `@hookform/resolvers/zod`
- Data fetching: SWR (client-only, hook-based)
- LLM: OpenAI-compatible (OpenAI / Gemini)
- Payment: doitpay/sumopod sandbox (QRIS)
- PDF: rendered on-the-fly (no stored files)
- Deploy: VPS; Package manager: pnpm 10.34.1
- Test DB: mocked JSON

# Commands

- Dev: `pnpm dev`
- Build: `pnpm build`
- Start: `pnpm start`
- Lint: `pnpm lint`
- Lint fix: `pnpm lint:fix`
- Format: `pnpm format`
- Format check: `pnpm format:check`
- Test: `pnpm test` (`vitest run`)
- Test watch: `pnpm test:watch`
- DB migrate: `pnpm db:migrate`
- DB generate: `pnpm db:generate`
- DB studio: `pnpm db:studio`

# Project Structure

```
.docs/                  → Product-related documentation
  knowledge/            → Third-party knowledge base
  plan.md
  todo.md
app/                    → Next.js App Router (routes, layouts)
  signin/               → Auth callback & sign-in
  dashboard/             → Post-login area
    profile/            → Profile CRUD
    cv/                 → Create, list, view CVs
    billing/            → Top-up & credit history
  api/                  → API routes (no server actions)
    profile/            → GET/PUT /api/profile
    cv/                 → CRUD & CV generation
    billing/            → Top-up & webhook
components/             → Reusable UI components (shadcn/ui + Base UI)
  common/               → Composite/complex UI
  ui/                   → Primitives (button, input, dialog, etc.)
  layout/               → Layout-level UI
utils/                  → Shared utilities
  api-response          → Centralized API response handler
  error-handler.ts      → Centralized client-side error handler
  server-auth.ts        → Centralized server-side auth
  css.ts
hooks/                  → React hooks (SWR-based fetching, client-only)
db/
  schema.ts             → Database schema definition
  migrations/           → Migration files
```

# API Integration

- Hook-based, using `swr`
- Filename pattern: `use-<resource>.tsx`
- Client-side fetching only

# Testing Strategy

- Framework: Vitest (unit & integration), `**/*.spec.ts(x)` colocated with source
- Test DB: mocked JSON (no real Postgres in tests)
- Coverage target: 80% for `utils/`, `hooks/`
- Levels: unit (utils, Zod schemas, prompt builders), integration (mocked LLM), E2E optional post-MVP (Playwright)

# Boundaries

- Always: run `pnpm lint` and `pnpm format:check` before committing
- Always: debit credit in the same transaction as LLM generation; render PDFs on-the-fly (never store files); never store payment info (VA numbers, e-wallet accounts, etc.)
- Ask first: DB schema changes (new migration), new dependencies, CI/Husky config changes, credit package price changes
- Never: commit secrets/API keys, store PDF files, store payment info, delete failing tests without approval, auto-commit or auto-push

# Constraints

- Do not commit or push changes. Only provide the commit message; the user will review and commit manually.
- Do not use `next/image`. Use native `<img />` only.
