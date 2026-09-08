# Todo: Personalisasi CV (`bidiq`)

> Dipecah vertikal per modul. Centang saat selesai.

## Phase 1: Foundation

- [x] **Task 1**: Buat `db/schema.ts` lengkap + `drizzle.config.ts` + migrasi awal
  - Acceptance: `pnpm db:generate` menghasilkan migrasi; schema ekspor semua tabel
  - Verify: `pnpm db:migrate` sukses; `pnpm lint` lulus
  - Files: `db/schema.ts`, `drizzle.config.ts`, `db/migrations/*`
  - Scope: M

- [x] **Task 2**: Perbaiki `auth.ts` + adapter Drizzle untuk `accounts`/`sessions`
  - Acceptance: sign in Google membuat user + account; JWT berisi `userId`
  - Verify: sign in dev, cek baris `users` & `accounts`
  - Files: `auth.ts`, `config/db.ts`
  - Scope: S

- [ ] **Task 3**: Halaman `/signin` + proteksi route dashboard
  - Acceptance: tanpa sesi → redirect `/signin`; setelah login → `/dashboard`
  - Verify: akses `/dashboard` tanpa sesi → redirect
  - Files: `app/(auth)/signin/page.tsx`, `app/(dashboard)/layout.tsx`, `lib/auth/require.ts`
  - Scope: S

### Checkpoint: Foundation

- [ ] DB migrate sukses, sign in Google jalan, dashboard terproteksi

## Phase 2: Profile

- [ ] **Task 4**: Server action `getProfile` / `upsertProfile` + Zod schema
  - Acceptance: input divalidasi Zod; upsert idempotent per user
  - Verify: unit test Zod + integration test server action (mock DB)
  - Files: `actions/profile.ts`, `lib/profile/schema.ts`, `actions/profile.spec.ts`
  - Scope: M

- [ ] **Task 5**: Halaman `/dashboard/profile` — form CRUD react-hook-form + Zod
  - Acceptance: form load data, simpan sukses, error inline
  - Verify: edit & simpan, refresh, data persist
  - Files: `app/(dashboard)/profile/page.tsx`, `hooks/use-profile.tsx`, `components/profile-form.tsx`
  - Scope: M

- [ ] **Task 6**: Upload CV → parse LLM → upsert profil
  - Acceptance: upload ≤5MB, parse isi field, user konfirmasi sebelum simpan
  - Verify: upload sample CV, field terisi, simpan ke DB
  - Files: `actions/parse-cv.ts`, `lib/llm/parse-cv.ts`, `app/(dashboard)/profile/upload/page.tsx`
  - Scope: M

### Checkpoint: Profile

- [ ] Profil CRUD jalan, upload-parse mengisi field, data persist

## Phase 3: CV

- [ ] **Task 7**: Server action `createCv` / `getCv` / `listCvs` + Zod schema
  - Acceptance: create valid; list hanya CV user
  - Verify: integration test (mock DB)
  - Files: `actions/cv.ts`, `lib/cv/schema.ts`, `actions/cv.spec.ts`
  - Scope: M

- [ ] **Task 8**: Server action `generateCv` — debit 1 credit + LLM + simpan + ledger
  - Acceptance: credit < 1 → tolak; debit & generate 1 transaksi; regen kena lagi
  - Verify: integration test (mock DB & LLM)
  - Files: `actions/generate-cv.ts`, `lib/llm/generate-cv.ts`, `lib/credit/debit.ts`
  - Scope: M

- [ ] **Task 9**: Halaman `/dashboard/cv/new` + `/dashboard/cv/[id]` — form job + editor inline
  - Acceptance: form create, hasil generate tampil & editable, simpan edit
  - Verify: buat CV, generate, edit, simpan
  - Files: `app/(dashboard)/cv/new/page.tsx`, `app/(dashboard)/cv/[id]/page.tsx`, `hooks/use-cv.tsx`, `components/cv-editor.tsx`
  - Scope: L

- [ ] **Task 10**: Server action `downloadCv` — render PDF on-the-fly
  - Acceptance: download hasil PDF; tidak ada file tersimpan
  - Verify: klik download, PDF terbuka, storage kosong
  - Files: `actions/download-cv.ts`, `lib/pdf/render.tsx`, `components/download-button.tsx`
  - Scope: M

### Checkpoint: CV

- [ ] Buat CV → generate (debit credit) → edit → download PDF

## Phase 4: Billing

- [ ] **Task 11**: Schema `topups` + `createTopup` (doitpay/sumopod sandbox)
  - Acceptance: create invoice sandbox, simpan topup pending, return URL/QR
  - Verify: integration test (mock payment client)
  - Files: `lib/payment/client.ts`, `actions/topup.ts`, `lib/payment/schema.ts`
  - Scope: M

- [ ] **Task 12**: Webhook handler `/api/webhook/payment` — verify signature + update paid + tambah credit
  - Acceptance: callback sukses → paid + credit bertambah; signature invalid → 401
  - Verify: kirim mock callback, cek ledger & balance
  - Files: `app/api/webhook/payment/route.ts`, `lib/payment/verify.ts`
  - Scope: M

- [ ] **Task 13**: Halaman `/dashboard/billing` — pilih paket, QRIS/VA/E-wallet, histori
  - Acceptance: pilih paket → instruksi bayar; setelah bayar, credit update
  - Verify: topup sandbox, histori tampil
  - Files: `app/(dashboard)/billing/page.tsx`, `hooks/use-credit.tsx`, `components/topup-card.tsx`
  - Scope: M

### Checkpoint: Billing

- [ ] Topup sandbox menambah credit, webhook aman, histori tampil

## Phase 5: CV List

- [ ] **Task 14**: Halaman `/dashboard/cv` — daftar CV + download ulang gratis
  - Acceptance: list semua CV; download tidak debit credit
  - Verify: generate 2 CV, list tampil, download ulang tanpa debit
  - Files: `app/(dashboard)/cv/page.tsx`, `hooks/use-cv-list.tsx`
  - Scope: S

### Checkpoint: Complete

- [ ] Semua acceptance criteria SPEC.md terpenuhi
- [ ] `pnpm lint`, `pnpm format:check`, `pnpm test` lulus
- [ ] `pnpm build` sukses
