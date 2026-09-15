<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Code convention

- Always use named export
- Always use arrow body function (ignore `components/ui/*`)
- Immediately return if possible
- Declare `useState` on top of react component
- Use `.spec.*` for test file (colocated with source)
- Add linespace between code block or markup block
- Validate input with Zod in route handlers
- No server actions — all mutations via API routes

```ts
export const useProfile = () => {
  const { data, error, isLoading } = useSWR<Profile>('/api/profile');

  return { profile: data, error, isLoading };
};
```

# Tech Stack

- Framework: Next.js 16.3.4 (App Router), TypeScript 5, React 19.2.8
- UI: Tailwind CSS 4 + `@tailwindcss/postcss`, shadcn/ui, Base UI primitives (`@base-ui/react`)
- Icons: `@remixicon/react` (existing uses `lucide-react`)
- Auth: NextAuth.js v4 (Google OAuth)
- Database: PostgreSQL + Drizzle ORM (`drizzle-kit` for generate/migrate/studio)
- Validation: Zod, Forms: react-hook-form + `@hookform/resolvers/zod`
- Data fetching: SWR (client-only, hook-based)
- LLM: OpenAI-compatible (OpenAI / Gemini)
- Payment: doitpay/sumopod sandbox (QRIS)
- PDF: render on-the-fly (no stored files)
- Deploy: VPS, Package manager: pnpm 10.34.1
- Test DB: mocking json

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
.docs/                  → Document related to product
  knowledge/            → 3rd-party knowledge-base
  plan.md
  todo.md
app/                    → Next.js App Router (routes, layouts)
  signin/               → Auth callback & signin
  dashboard/            → Area setelah login
    profile/            → Profil CRUD
    cv/                 → Create, list, detail CV
    billing/            → Topup & histori credit
  api/                  → API routes (tanpa server action)
    profile/            → GET/PUT /api/profile
    cv/                 → CRUD & generate CV
    billing/            → Topup & webhook
components/             → Komponen UI reusable (shadcn/ui + Base UI)
  common/               → Group of complex UI
  ui/                   → Primitive (button, input, dialog, dll)
  layout/               → Layout level UI's
utils/                  → Utilitas bersama
  api-response          → Centralized api response handler
  error-handler.ts      → Centralized client error handler
  server-auth.ts        → Centralized server side auth
  css.ts
hooks/                  → React hooks (SWR-based fetching, client-only)
db/
  schema.ts             → Database schema definition
  migrations/           → Migration files
```

# API Integration

- Hook based with `swr`
- Filename pattern `use-<resource>.tsx`
- Client only fetching

# Testing Strategy

- Framework: Vitest (unit & integration), `**/*.spec.ts(x)` colocated with source
- Test DB: mocking json (no real Postgres in tests)
- Coverage target: 80% for `utils/`, `hooks/`
- Levels: unit (utils, Zod schemas, prompt builders), integration (mock LLM), E2E optional post-MVP (Playwright)

# Boundaries

- Always: run `pnpm lint` and `pnpm format:check` before commit
- Always: debit credit in the same transaction as LLM generate; render PDF on-the-fly (never store files); never store payment info (VA numbers, e-wallet accounts, etc.)
- Ask first: DB schema changes (new migration), new dependencies, CI/Husky config changes, credit package price changes
- Never: commit secrets/API keys, store PDF files, store payment info, delete failing tests without approval, auto-commit or auto-push

# Need to avoid

- Dont create a commit or push changes, provide commit message only, let me check changes manually
