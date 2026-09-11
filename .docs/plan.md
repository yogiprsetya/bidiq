# Implementation Plan: Personalisasi CV (`bidiq`)

## Overview

Membangun MVP `bidiq` sesuai SPEC.md. Lima modul: `identity` (sudah ada parsial), `profile`, `cv`, `billing`, `cv-list`. Slice vertikal per modul: schema → API route → hook → UI → verifikasi.

## Architecture Decisions

- **DB schema tunggal** di `db/schema.ts` (Drizzle), migrasi via `drizzle-kit`. Tabel: `users`, `accounts`, `sessions`, `profiles`, `cvs`, `credit_ledger`, `topups`.
- **API routes** (`app/api/*`) untuk semua mutasi & query (CRUD profil, create CV, generate, topup) — tanpa server action. Validasi Zod di route handler.
- **SWR hooks** untuk fetching client-side, filename `use-<resource>.tsx`.
- **LLM client** di `lib/llm/` — OpenAI-compatible, dipisah `parse-cv` dan `generate-cv` agar model bisa beda.
- **PDF render on-the-fly** via `@react-pdf/renderer` di API route, stream ke client, tanpa simpan file.
- **Payment** di `lib/payment/` — client doitpay/sumopod sandbox + webhook handler di `app/api/webhook/payment/route.ts`.
- **Credit debit** dalam transaksi DB yang sama dengan insert `credit_ledger` (atomic).
- **Test DB**: mocking json di `tests/mocks/db.json`, loader di `tests/helpers/db.ts`.

## Task List

### Phase 1: Foundation (DB + Identity)

- [x] **Task 1**: Buat `db/schema.ts` lengkap (users, accounts, sessions, profiles, cvs, credit_ledger, topups) + `drizzle.config.ts` + migrasi awal.
  - Acceptance: `pnpm db:generate` menghasilkan migrasi; schema mengekspor semua tabel.
  - Verify: `pnpm db:migrate` sukses di DB lokal; `pnpm lint` lulus.
  - Files: `db/schema.ts`, `drizzle.config.ts`, `db/migrations/*`.
  - Scope: M.

- [x] **Task 2**: Perbaiki `auth.ts` agar pakai schema final + tambah `accounts`/`sessions` adapter Drizzle.
  - Acceptance: sign in Google membuat user + account; sesi JWT berisi `userId`.
  - Verify: sign in di dev, cek baris di `users` & `accounts`.
  - Files: `auth.ts`, `config/db.ts`.
  - Scope: S.

- [x] **Task 3**: Halaman `/signin` + tombol Google + proteksi route dashboard.
  - Acceptance: user belum login → redirect ke `/signin`; setelah login → ke `/dashboard`.
  - Verify: akses `/dashboard` tanpa sesi → redirect; login → masuk.
  - Files: `app/(auth)/signin/page.tsx`, `app/dashboard/layout.tsx`, `lib/auth/require.ts`.
  - Scope: S.

### Checkpoint: Foundation

- [x] DB migrate sukses, sign in Google jalan, dashboard terproteksi.

### Phase 2: Profile

- [x] **Task 4**: API route `GET/PUT /api/profile` + Zod schema profil ramping (pengalaman, skill, pendidikan) + hook `useProfile`.
  - Acceptance: input divalidasi Zod; upsert idempotent per user.
  - Verify: unit test Zod + integration test route handler dengan mock DB + hook spec.
  - Files: `app/api/profile/route.ts`, `app/api/profile/route.spec.ts`, `schema/profile.ts`, `schema/profile.spec.ts`, `hooks/use-profile.tsx`, `hooks/use-profile.spec.tsx`.
  - Scope: M.

- [x] **Task 5**: Halaman `/dashboard/profile` — form CRUD dengan react-hook-form + Zod resolver.
  - Acceptance: form load data, simpan sukses, error tampil inline.
  - Verify: edit & simpan, refresh halaman, data persist.
  - Files: `app/dashboard/profile/page.tsx`, `hooks/use-profile.tsx`, `components/profile-form.tsx`.
  - Scope: M.

- [x] **Task 6**: Upload CV (PDF/DOCX) → parse via LLM → upsert profil.
  - Acceptance: upload file ≤5MB, parse LLM mengisi field profil, user konfirmasi sebelum simpan.
  - Verify: upload sample CV, field profil terisi, simpan ke DB.
  - Files: `app/api/profile/parse/route.ts`, `utils/llm/parse-cv.ts`, `app/dashboard/profile/upload/page.tsx`.
  - Scope: M.

### Checkpoint: Profile

- [x] Profil CRUD jalan, upload-parse mengisi field, data persist.

### Phase 3: CV (generate + download)

- [ ] **Task 7**: API route `POST /api/cv` + `GET /api/cv` + `GET /api/cv/[id]` + Zod schema.
  - Acceptance: create CV valid; list menampilkan CV user saja.
  - Verify: integration test dengan mock DB.
  - Files: `app/api/cv/route.ts`, `app/api/cv/[id]/route.ts`, `lib/cv/schema.ts`, `app/api/cv/route.spec.ts`.
  - Scope: M.

- [x] **Task 8**: API route `POST /api/cv/[id]/generate` — debit 1 credit + panggil LLM + simpan hasil + insert `credit_ledger`.
  - Acceptance: credit < 1 → tolak; debit & generate dalam 1 transaksi; regen kena 1 credit lagi.
  - Verify: integration test dengan mock DB & mock LLM.
  - Files: `app/api/cv/[id]/generate/route.ts`, `lib/llm/generate-cv.ts`, `lib/credit/debit.ts`.
  - Scope: M.

- [ ] **Task 9**: Halaman `/dashboard/cv/new` + `/dashboard/cv/[id]` — form job + editor inline hasil generate.
  - Acceptance: form create CV, hasil generate tampil & bisa diedit inline, simpan edit.
  - Verify: buat CV, generate, edit, simpan.
  - Files: `app/dashboard/cv/new/page.tsx`, `app/dashboard/cv/[id]/page.tsx`, `hooks/use-cv.tsx`, `components/cv-editor.tsx`.
  - Scope: L → pecah jika perlu.

- [ ] **Task 10**: API route `GET /api/cv/[id]/pdf` — render PDF on-the-fly via `@react-pdf/renderer`, stream response.
  - Acceptance: download menghasilkan PDF; tidak ada file tersimpan di server.
  - Verify: klik download, PDF terbuka, cek storage kosong.
  - Files: `app/api/cv/[id]/pdf/route.ts`, `lib/pdf/render.tsx`, `components/download-button.tsx`.
  - Scope: M.

### Checkpoint: CV

- [ ] Buat CV → generate (debit credit) → edit → download PDF.

### Phase 4: Billing

- [ ] **Task 11**: Schema `topups` + `credit_ledger` + API route `POST /api/topup` (panggil doitpay/sumopod sandbox).
  - Acceptance: create invoice sandbox, simpan topup pending, return payment URL/QR.
  - Verify: integration test dengan mock payment client.
  - Files: `lib/payment/client.ts`, `app/api/topup/route.ts`, `lib/payment/schema.ts`.
  - Scope: M.

- [ ] **Task 12**: Webhook handler `app/api/webhook/payment/route.ts` — verifikasi signature, update topup paid, tambah credit.
  - Acceptance: callback sukses → topup paid + credit bertambah; signature invalid → 401.
  - Verify: kirim mock callback, cek ledger & balance.
  - Files: `app/api/webhook/payment/route.ts`, `lib/payment/verify.ts`.
  - Scope: M.

- [x] **Task 13**: Halaman `/dashboard/billing` — pilih paket, tampil QRIS, histori credit.
  - Acceptance: pilih paket → instruksi bayar; setelah bayar sukses, credit update.
  - Verify: topup sandbox, histori tampil.
  - Files: `app/dashboard/billing/page.tsx`, `hooks/use-credit.tsx`, `components/topup-card.tsx`.
  - Scope: M.

### Checkpoint: Billing

- [ ] Topup sandbox menambah credit, webhook aman, histori tampil.

### Phase 5: CV List (download ulang gratis)

- [x] **Task 14**: Halaman `/dashboard/cv` — daftar CV user + tombol download (gratis).
  - Acceptance: list menampilkan semua CV; download tidak debit credit.
  - Verify: generate 2 CV, list tampil, download ulang tanpa debit.
  - Files: `app/dashboard/cv/page.tsx`, `hooks/use-cv-list.tsx`.
  - Scope: S.

### Phase 6: CV List — Status Lamaran (merged dari `tasks/plan.md`)

Dependency graph: `schema/cv.ts` (Zod enum) → `app/api/cv/[id]/route.ts` (PATCH, owner check) → `hooks/use-cv-list.tsx` (`updateStatus` optimistic) → `app/dashboard/cv/page.tsx` (dropdown per row + badge). Tanpa migrasi DB (`cvsTable.status` varchar cukup). Kontrak API dulu baru hook/UI. Optimistic via SWR `mutate` (`optimisticData`, `rollbackOnError: true`, `revalidate: true`) pakai `httpClient.patch`. UI pakai `components/ui/select.tsx` + `components/ui/badge.tsx` (draft=secondary, applied=info, interview=default, reject=destructive, ghosting=outline). Test mocking json.

- [x] **Task 15**: Zod enum `CvStatus` + schema PATCH (`schema/cv.ts`, `schema/cv.spec.ts`).
  - Acceptance: enum terima 5 nilai, tolak selain itu; schema valid `{ status: 'applied' }`, invalid `{ status: 'foo' }` / `{}`.
  - Verify: `pnpm test -- schema/cv.spec.ts`; `tsc --noEmit`.
  - Scope: S. Dependencies: none.
- [x] **Task 16**: `PATCH /api/cv/:id` — owner check (`app/api/cv/[id]/route.ts` + spec).
  - Acceptance: owner valid → 200; tanpa sesi → 401; bukan owner → 404; enum invalid → 400; id non-numeric → 400.
  - Verify: `pnpm test -- app/api/cv/[id]/route.spec.ts`; manual `curl -X PATCH /api/cv/1 -d '{"status":"applied"}'` → 200.
  - Scope: M. Dependencies: Task 15.
- [x] **Task 17**: `useCvList.updateStatus` optimistic (`hooks/use-cv-list.tsx` + spec).
  - Acceptance: panggil `PATCH /api/cv/:id`; optimistik langsung berubah; gagal → rollback; sukses → revalidate.
  - Verify: `pnpm test -- hooks/use-cv-list.spec.tsx`.
  - Scope: S. Dependencies: Task 15, 16.
- [x] **Task 18**: List UI dropdown per row + badge (`app/dashboard/cv/page.tsx` + spec).
  - Acceptance: tiap row ada dropdown 5 opsi; pilih → `updateStatus` terpanggil; badge variant benar; download link tetap; loading/error tetap.
  - Verify: `pnpm test -- app/dashboard/cv/page.spec.tsx`; manual buka `/dashboard/cv`, ubah, refresh → persist.
  - Scope: M. Dependencies: Task 17.

### Checkpoint: CV List Status

- [ ] PATCH contract 200/400/401/404 hijau; `pnpm lint` + `format:check` hijau.
- [ ] Ubah status di list → optimistik → refresh persist; download gratis tetap.

### Checkpoint: Complete

- [ ] Semua acceptance criteria SPEC.md terpenuhi.
- [ ] `pnpm lint`, `pnpm format:check`, `pnpm test` lulus.
- [ ] Build sukses: `pnpm build`.

## Risks and Mitigations

| Risk                              | Impact                 | Mitigation                                                                      |
| --------------------------------- | ---------------------- | ------------------------------------------------------------------------------- |
| Biaya LLM > Rp4.167/generate      | Margin negatif         | Pilih model murah (mis. `gpt-4o-mini`), batasi token output, monitor di Phase 3 |
| Parse CV gagal >30%               | User stuck             | Tampilkan preview hasil parse, user konfirmasi sebelum simpan (Task 6)          |
| Webhook payment tidak terkirim    | Credit tidak bertambah | Polling fallback + tombol "cek status" di halaman billing                       |
| PDF render lambat                 | UX buruk               | Render di API route, stream; cache template PDF                                 |
| NextAuth v4 + Next.js 16 incompat | Auth rusak             | Verifikasi di Task 2; fallback ke v5 jika perlu (Ask first)                     |

## Open Questions

- Model OpenAI-compatible spesifik untuk parse vs generate?
- Batas ukuran & format upload CV (PDF saja atau DOCX)?
- Template PDF ATS-friendly tunggal atau beberapa preset?
- Paket credit tambahan selain Rp25rb/6 (mis. Rp50rb/15)?
- Apakah perlu rate limit untuk generate (anti-abuse)?

---

## Replan Tambahan 2026-09-10 (append-only — Task 1-18 di atas tidak diubah)

> Hasil audit kode: Task 6, 7, 13-18 selesai di kode (centang di atas perlu update manual). Task 8-12 belum terimplement. Task 19-26 di bawah = rincian/pecahan Task 8-12 + item baru. Checklist hidup: `.docs/todo.md` Phase 7.

### Audit kode 2026-09-10

| Komponen                                               | Status                                                   |
| ------------------------------------------------------ | -------------------------------------------------------- |
| `db/schema.ts` (semua tabel)                           | ✅                                                       |
| `schema/cv.ts`, `schema/profile.ts` (Zod)              | ✅                                                       |
| `app/api/profile` GET/PUT + `parse` (upload PDF → LLM) | ✅                                                       |
| `app/api/cv` GET/POST + `[id]` GET/PATCH status        | ✅                                                       |
| `hooks/use-profile`, `use-cv-list`, `use-credit`       | ✅ (`use-credit` fetch `/api/credit` — route belum ada)  |
| `app/dashboard/{profile,profile/upload,cv,billing}`    | ✅ parsial                                               |
| `POST /api/cv/[id]/generate`                           | ❌                                                       |
| `GET /api/cv/[id]/pdf`                                 | ❌ — link Download PDF di list dead                      |
| `GET /api/credit`                                      | ❌                                                       |
| `POST /api/topup`                                      | ❌ — `app/api/billing/routes.ts` kosong, nama file salah |
| Webhook payment                                        | ❌                                                       |
| `/dashboard/cv/new` + `/dashboard/cv/[id]`             | ❌                                                       |
| Navbar DESIGN.md                                       | ✅ — layout hanya `max-w-6xl` main                       |
| `components/topup-card.tsx` duplikat                   | ⚠️ cleanup                                               |

### Keputusan arsitektur tambahan

- **LLM generate** `utils/llm/generate-cv.ts` — pola sama `parse-cv.ts`, env `LLM_MODEL_CV_GENERATION` (beda model dari parsing).
- **Debit atomic** — `db.transaction`: cek SUM `credit_ledger.delta` ≥ 1 → insert -1 → LLM → update `generatedContent` + `status='generated'`. LLM gagal → rollback.
- **Balance** = `SUM(credit_ledger.delta)` on-the-fly, tanpa kolom balance.
- **Webhook idempotent** via `topups.status` check.
- **Navbar** — client component, `useSession` + `useCredit` + `signOut`, boxed `max-w-6xl`.

### Task tambahan (detail di `.docs/todo.md` Phase 7)

- [x] **Task 19**: Rincian Task 8 — debit atomic + rollback LLM. Deps: Task 8.
- [x] **Task 20**: Rincian Task 9 — split 20a hook+new, 20b detail+editor. Deps: Task 19.
- [x] **Task 21**: Rincian Task 10 — kontrak PDF 200/401/404, gratis. Deps: Task 19, 20.
- [x] **Task 22**: Baru — `GET /api/credit` balance + history. Deps: none.
- [x] **Task 23**: Rincian Task 11 — hapus `routes.ts` kosong + Zod payment schema. Deps: Task 22.
- [x] **Task 24**: Rincian Task 12 — idempotent replay. Deps: Task 23.
- [x] **Task 25**: Baru — Navbar DESIGN.md (`max-w-6xl`, logo kiri, CVs/Topup/avatar kanan, dropdown credit/profile/logout). Deps: Task 22.
- [x] **Task 26**: Baru — hapus `components/topup-card.tsx` duplikat. Deps: none.

### Checkpoint D

- [x] Task 19-21: create → generate (debit 1) → edit → PDF end-to-end.
- [x] Task 22-24: topup → webhook → balance + histori; replay idempotent.
- [x] Task 25-26: nav + cleanup; `pnpm build` sukses.

---

## Phase 8: Dashboard Generate-First (`.docs/ideas/dashboard.md`)

### Overview

Mengganti stub `app/dashboard/page.tsx` menjadi generate-first command center: satu CTA dominan ke `/dashboard/cv/new`, 3 CV terbaru + badge, credit inline, satu peringatan profil inline. Tanpa API / migrasi baru — murni komposisi `useProfile`, `useCvList`, `useCredit`.

### Architecture Decisions

- **Tanpa API baru**: `GET /api/cv` tidak ada sort server-side → sort `createdAt` desc + slice 3 di client.
- **Reuse pola existing**: `Badge` variant dari `CvListPage` (draft=secondary, applied=info, interview=default, reject=destructive, ghosting=outline); credit `Badge` dari billing page; `Card` 16px + pill button sesuai `DESIGN.md`.
- **Credit 0 bukan dead-end**: CTA generate tetap tampil; klik → `/dashboard/billing`.
- **Profil warning satu baris**: trigger `!fullName || experience.length === 0` → link `/dashboard/profile`. Bukan section, bukan % bar.
- **Client component** (`'use client'`) karena 3 hook SWR; layout server tetap proteksi sesi via `requireSession`.

### Task List

- [x] **Task 27**: CTA utama + credit inline + peringatan profil — `app/dashboard/page.tsx`, `app/dashboard/page.spec.tsx`. Scope: S. Deps: none.
  - Acceptance: CTA → `/dashboard/cv/new`; credit 0 → billing; profil incomplete → warning → profile.
  - Verify: `pnpm test -- app/dashboard/page.spec.tsx`; manual klik CTA.
- [ ] **Task 28**: 3 CV terbaru + badge + download + empty state — `app/dashboard/page.tsx`, `app/dashboard/page.spec.tsx`. Scope: S. Deps: Task 27.
  - Acceptance: max 3 sort `createdAt` desc; badge variant konsisten; download `/api/cv/:id/pdf`; 0 CV → empty CTA.
  - Verify: `pnpm test -- app/dashboard/page.spec.tsx`; manual 0/1/5 CV.
- [ ] **Task 29**: Loading / error + verifikasi akhir — `app/dashboard/page.tsx`, `app/dashboard/page.spec.tsx`. Scope: S. Deps: Task 27, 28.
  - Acceptance: loading → skeleton `dashboard-loading`; error → pesan + link terkait; tanpa chart/checklist/filter/API baru.
  - Verify: focused spec + `pnpm lint` + `pnpm format:check` + `pnpm build`.

### Checkpoint E: Dashboard

- [ ] CTA, credit, warning, recent-3, empty state bekerja sesuai acceptance.
- [ ] Focused spec + lint + format + build hijau.

### Risks

| Risk                           | Impact            | Mitigation                                                        |
| ------------------------------ | ----------------- | ----------------------------------------------------------------- |
| `GET /api/cv` order tak stabil | 3 "terbaru" salah | Sort `createdAt` desc client-side, fallback `updatedAt`           |
| 3 hook gagal parsial           | Halaman blank     | Error per section, bukan global; tiap section punya fallback link |
| Copy CTA salah nada            | CTR rendah        | Open question di one-pager; A/B pasca-MVP, bukan blocker          |
