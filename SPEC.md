# Spec: Personalisasi CV (`bidiq`)

> Capability map disetujui: `identity` → `profile` → `cv` → `billing` → `cv-list`.
> Spec ini mencakup keenam area inti untuk seluruh inisiatif. Spec per modul menyusul sesuai dependency order.

## Objective

Membangun MVP `bidiq` — aplikasi web personalisasi CV untuk pencari kerja. User mengisi profil (upload CV di-parse LLM atau form CRUD), membuat CV tailored per lowongan (judul job, company, link, requirement), sistem generate teks LLM-ready (debit 1 credit), user download PDF on-the-fly (gratis). Topup credit via doitpay/sumopod sandbox (QRIS), IDR.

**User stories:**

- Sebagai pencari kerja, saya ingin mengisi profil sekali dan menghasilkan banyak versi CV tailored.
- Sebagai pencari kerja, saya ingin generate CV yang match job requirement tanpa menulis ulang dari nol.
- Sebagai pencari kerja, saya ingin topup credit dengan QRIS dan langsung dapat credit setelah bayar.
- Sebagai pencari kerja, saya ingin track status lamaran per CV (applied, interview, reject, ghosting) langsung dari daftar CV.

**Success criteria:**

- Generate teks mendebit 1 credit (regen kena 1 credit lagi).
- PDF ter-download on-the-fly tanpa file tersimpan.
- Credit bertambah setelah callback pembayaran sukses.
- Daftar CV dapat di-download ulang gratis kapanpun.
- Auth Google berfungsi, sesi persisten.

## Tech Stack

- Framework: Next.js 16.3.4 (App Router), TypeScript 5
- UI: React 19.2.8, Tailwind CSS 4 + `@tailwindcss/postcss`
- Components: shadcn/ui, Base UI primitives (`@base-ui/react`)
- Icons: `@remixicon/react`
- Auth: NextAuth.js v4 (Google OAuth)
- Database: PostgreSQL + Drizzle ORM
- Validasi: Zod
- Form: react-hook-form + `@hookform/resolvers/zod`
- Data fetching: SWR (client-only, hook-based)
- LLM: OpenAI-compatible (OpenAI / Gemini)
- Payment: doitpay/sumopod sandbox (QRIS)
- PDF: render on-the-fly (tanpa simpan file)
- Deploy: VPS
- Package manager: pnpm 10.34.1
- Test DB: mocking json

## Commands

- Dev: `pnpm dev`
- Build: `pnpm build`
- Start: `pnpm start`
- Lint: `pnpm lint`
- Lint fix: `pnpm lint:fix`
- Format: `pnpm format`
- Format check: `pnpm format:check`
- DB migrate: `pnpm db:migrate`
- DB generate: `pnpm db:generate`
- Test: `pnpm test`

## Project Structure

```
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
tests/                  → Unit & integration (mocking json)
.docs/
  intent/               → Intent yang dikonfirmasi
  ideas/                → Hasil ideation
  todo.md
  plan.md
SPEC.md               → Dokumen ini
```

## Code Style

- Named export, arrow body function (kecuali `components/ui/*`).
- `useState` di atas komponen React.
- Test file: `.spec.*`.
- API integration: hook-based dengan SWR, client-only fetching, filename `use-<resource>.tsx`. Tanpa server action — semua mutasi lewat API routes.
- Spasi kosong antar blok kode atau markup.
- Validasi input dengan Zod di route handler.
- Jangan buat commit/push otomatis — sediakan pesan commit saja.

Contoh:

```ts
export const useProfile = () => {
  const { data, error, isLoading } = useSWR<Profile>('/api/profile');

  return { profile: data, error, isLoading };
};
```

## Testing Strategy

- Framework: Vitest (unit & integration).
- Test DB: mocking json (tanpa Postgres riil di test).
- Lokasi: `*.spec.ts(x)` di samping source atau di `tests/`.
- Coverage: target 80% untuk `utils/`, `hooks/`.
- Level:
  - Unit: utilitas, schema Zod, prompt builder.
  - Integration: mock LLM.
  - E2E (opsional, pasca-MVP): Playwright untuk flow utama.

## Boundaries

- **Always:**
  - Jalankan `pnpm lint` dan `pnpm format:check` sebelum commit.
  - Validasi input dengan Zod di route handler.
  - Debit credit dalam transaksi yang sama dengan generate LLM.
  - Render PDF on-the-fly, jangan simpan file.
  - Jangan simpan informasi pembayaran.
- **Ask first:**
  - Perubahan schema DB (migration baru).
  - Menambah dependency baru.
  - Mengubah konfigurasi CI / Husky.
  - Mengubah harga paket credit.
- **Never:**
  - Commit secret / API key.
  - Simpan file PDF di storage.
  - Simpan informasi pembayaran (no VA, e-wallet account, dll).
  - Hapus test yang gagal tanpa approval.
  - Auto-commit atau auto-push.

## Success Criteria (testable)

- User dapat sign in dengan Google dan sesi bertahan.
- User dapat mengisi profil via form CRUD dan data tersimpan.
- User dapat upload CV (PDF/DOCX) dan sistem mem-parse dengan LLM ke field profil.
- User dapat membuat CV dengan input judul job, company, link, requirement.
- Generate CV mendebit 1 credit; jika credit < 1, generate ditolak.
- Hasil generate dapat di-edit inline sebelum download.
- Download PDF berhasil tanpa file tersimpan di server.
- Daftar CV menampilkan semua CV user; download ulang gratis.
- Daftar CV berbentuk list dengan action area dropdown per row untuk ubah status (`draft | applied | interview | reject | ghosting`), optimistic update, gratis tanpa debit credit.
- Topup paket Rp25.000/6 credit via QRIS sandbox menambah 6 credit setelah callback sukses.
- Regen CV yang sama mendebit 1 credit lagi.

## Module: llm-prompt — Prompt Generate CV yang Dapat Dioptimasi

> Module id: `llm-prompt` | Depends on: `cv` | Build order: setelah `cv`

### Objective

Prompt generate CV harus dapat diubah (dioptimasi) dengan mudah tanpa mengubah output yang dikonsumsi sistem. Prompt dipisah dari kontrak output: prompt boleh berubah kapan pun, kontrak output (`CvGeneratedContent`) tidak boleh ikut berubah.

### Struktur

- `utils/llm/generate-cv-prompt.ts` → prompt builder murni (`buildGenerateCvPrompt`), versi prompt (`GENERATE_CV_PROMPT_VERSION`), tanpa import LLM client/schema Zod.
- `utils/llm/generate-cv.ts` → kontrak output (`cvGeneratedContentSchema` Zod), pemanggilan LLM, sanitasi + unwrap respons. Prompt di-inject via `schemaHint` parameter.
- `schema/cv.ts` → single source of truth skema output (`cvGeneratedContentSchema`).

### Aturan Optimasi Prompt

- **Always:**
  - Ubah prompt hanya di `generate-cv-prompt.ts`; jangan menyentuh `generate-cv.ts` saat optimasi copy/instruksi.
  - Naikkan `GENERATE_CV_PROMPT_VERSION` (v1 → v2 → ...) setiap perubahan prompt; gunakan untuk audit perbandingan hasil antar versi.
  - Jaga signature `buildGenerateCvPrompt({ profile, cv, schemaHint })` tetap stabil.
  - `schemaHint` di-inject dari `generate-cv.ts` — prompt tidak mendefinisikan skema sendiri.
  - Jalankan `utils/llm/generate-cv-prompt.spec.ts` + `utils/llm/generate-cv.spec.ts` setelah mengubah prompt.
- **Ask first:**
  - Perubahan `cvGeneratedContentSchema` (Zod) atau `CvGeneratedContent` (db/schema.ts) — ini kontrak output, bukan bagian optimasi prompt.
  - Perubahan `schemaLlmResponse` hint yang mengubah key output.
- **Never:**
  - Menyimpan prompt di DB atau config runtime.
  - Menyimpan informasi pembayaran.
  - Menambah field output baru tanpa approval (breaks PDF route + cv-editor).

### Success Criteria (testable)

- Prompt dapat diubah di `generate-cv-prompt.ts` tanpa mengubah `generate-cv.ts` (0 diff di file tersebut).
- `generate-cv.spec.ts` tetap hijau setelah perubahan prompt (kontrak output terjaga).
- `GENERATE_CV_PROMPT_VERSION` bertambah setiap perubahan prompt.
- `buildGenerateCvPrompt` menerima `schemaHint` dari luar, tidak hardcode skema.

## Module: cv-list — Daftar CV + Status Lamaran

> Module id: `cv-list` | Depends on: `cv`, `identity` | Build order: setelah `cv`

Menambah daftar CV berbentuk list dengan action area untuk mengubah status lamaran per CV. Default status saat CV dibuat = `draft`. Dropdown per row berisi `applied`, `interview`, `reject`, `ghosting` (spec izinkan semua 5 nilai termasuk `draft`). Ubah status via `PATCH /api/cv/:id` body `{ status }` → 200 + data terupdate; list ter-update optimistically via SWR `mutate` (`optimisticData`, `rollbackOnError: true`, `revalidate: true`). Validasi Zod enum; selain itu 400. Auth: hanya owner (query `where id + userId`); tanpa sesi → 401; bukan owner → 404. Tanpa debit credit; filter by status ditunda. Tanpa migrasi DB (`cvsTable.status` varchar(32) default `draft` cukup); `CHECK constraint` ditunda. UI pakai `components/ui/select.tsx` + `components/ui/badge.tsx` (draft=secondary, applied=info, interview=default, reject=destructive, ghosting=outline). Test: `schema/cv.spec.ts`, `app/api/cv/[id]/route.spec.ts` (200/400/401/404), `hooks/use-cv-list.spec.tsx` (optimistic + rollback + revalidate), `app/dashboard/cv/page.spec.tsx` (dropdown, badge, download link, loading/error). Detail penuh: `SPEC-cv-list.md` (diarsipkan ke section ini).

## Module: landing — Landing Publik + Signin Polish

> Module id: `landing` | Depends on: — | Build order: sebelum `signin-polish`
> Module id: `signin-polish` | Depends on: `identity`, `landing` | Build order: setelah `landing`

### Objective

Landing publik di `/` menggantikan template create-next-app. Konversi visitor ads/sosial (all jobseekers, ID) ke generate CV pertama. Copy ID casual. Lean 4 section: hero, cara kerja (3 langkah), harga, final CTA. Polish `/signin` untuk kontinuitas visual.

User stories:

- Sebagai pencari kerja, saya paham value dalam <10s dan klik CTA ke signup.
- Sebagai pencari kerja, saya tahu alur: isi profil → tempel lowongan → download PDF.
- Sebagai pencari kerja, saya tahu harga Rp25.000/6 credit sebelum signup.

### Tech Stack

Existing only. Next.js 16 App Router, React 19, Tailwind 4, shadcn/ui + Base UI, Inter. Tanpa dependency baru. Tanpa perubahan DB/auth. Tanpa analytics script.

### Commands

- Dev: `pnpm dev`
- Build: `pnpm build`
- Start: `pnpm start`
- Lint: `pnpm lint`
- Lint fix: `pnpm lint:fix`
- Format: `pnpm format`
- Format check: `pnpm format:check`
- Test: `pnpm test` (vitest run)

### Project Structure

```
app/page.tsx → composes landing sections (server component)
app/signin/page.tsx → polish only, copy + style alignment
components/common/landing-hero.tsx → hero + decorative input + CTA
components/common/landing-steps.tsx → 3-step strip
components/common/landing-pricing.tsx → single package card
components/common/landing-cta.tsx → final CTA band
```

Reuse `components/ui/button.tsx`, `card.tsx`, `badge.tsx`. Tanpa `hooks/` baru, tanpa `app/api/` baru.

### Code Style

Per `CLAUDE.md`: named export, arrow body, `useState` di atas, `.spec.*` test, blank line antar blok.

```tsx
export const LandingHero = () => {
  const [jobLink, setJobLink] = useState('');

  if (false) return null;

  return <section>{jobLink}</section>;
};
```

`DESIGN.md`: pill buttons (`--r-full`), cards 16px, Sky Blue `#00B2FF` hanya CTA utama, Inter, metadata `lang="id"` di `app/layout.tsx`.

### Testing Strategy

Vitest + Testing Library. Specs di samping source:

- `app/page.spec.tsx`: render 4 section, CTA href → `/signin`, copy harga Rp25.000/6.
- `components/common/landing-hero.spec.tsx`: input render, CTA navigasi, decorative value diabaikan.
- `app/signin/page.spec.tsx` (update): tombol Google → callback `/dashboard`, link kembali ke `/`.

Tanpa test API/DB. Tanpa E2E.

### Boundaries

- Always: token `DESIGN.md`; CTA Sky Blue pill; copy ID casual; `pnpm lint` + `format:check` sebelum commit.
- Ask first: perubahan copy di luar draft; dependency baru; perubahan metadata/SEO.
- Never: API route baru; LLM call dari landing; analytics/tracker; simpan PDF/info pembayaran; auto-commit/push.

### Success Criteria

- `/` render hero + 3 langkah + harga + final CTA, tanpa konten template.
- Semua CTA primer → `/signin`; `/signin` Google → `/dashboard`.
- Harga tertulis Rp25.000/6 credit, regen 1 credit, re-download PDF gratis.
- Mobile reflow, tanpa overflow horizontal di 360px.
- `pnpm lint`, `format:check`, `test` lulus untuk spec tersentuh.

### Open Questions (landing)

- Hero input: dekoratif murni atau prefill `/dashboard/cv/new` pasca-login?
- Approval headline final ID-casual.
- Copy metadata title/description ID.

## Open Questions

- Spesifikasi API sandbox sumopod (create invoice, callback URL, signature verification)?
- Model OpenAI-compatible spesifik untuk parse vs generate (beda model bisa beda biaya)?
- Template PDF ATS-friendly tunggal untuk MVP cukup, atau perlu beberapa preset?
- Batas ukuran file upload CV dan format yang didukung (PDF saja, atau DOCX)?
