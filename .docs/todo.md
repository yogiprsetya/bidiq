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

- [x] **Task 3**: Halaman `/signin` + proteksi route dashboard
  - Acceptance: tanpa sesi → redirect `/signin`; setelah login → `/dashboard`
  - Verify: akses `/dashboard` tanpa sesi → redirect
  - Files: `app/(auth)/signin/page.tsx`, `app/(dashboard)/layout.tsx`, `lib/auth/require.ts`
  - Scope: S

### Checkpoint: Foundation

- [x] DB migrate sukses, sign in Google jalan, dashboard terproteksi

## Phase 2: Profile

- [x] **Task 4**: API route `GET/PUT /api/profile` + Zod schema + hook `useProfile`
  - Acceptance: input divalidasi Zod; upsert idempotent per user
  - Verify: unit test Zod + integration test route handler (mock DB) + hook spec
  - Files: `app/api/profile/route.ts`, `app/api/profile/route.spec.ts`, `schema/profile.ts`, `schema/profile.spec.ts`, `hooks/use-profile.tsx`, `hooks/use-profile.spec.tsx`
  - Scope: M

- [x] **Task 5**: Halaman `/dashboard/profile` — form CRUD react-hook-form + Zod
  - Acceptance: form load data, simpan sukses, error inline
  - Verify: edit & simpan, refresh, data persist
  - Files: `app/dashboard/profile/page.tsx`, `hooks/use-profile.tsx`, `components/common/profile-form.tsx`
  - Scope: M

- [ ] **Task 6**: Upload CV → parse LLM → upsert profil
  - Acceptance: upload ≤5MB, parse isi field, user konfirmasi sebelum simpan
  - Verify: upload sample CV, field terisi, simpan ke DB
  - Files: `app/api/profile/parse/route.ts`, `utils/llm/parse-cv.ts`, `app/dashboard/profile/upload/page.tsx`
  - Scope: M

### Checkpoint: Profile

- [ ] Profil CRUD jalan, upload-parse mengisi field, data persist

## Phase 3: CV

- [ ] **Task 7**: API route `POST /api/cv` / `GET /api/cv` / `GET /api/cv/[id]` + Zod schema
  - Acceptance: create valid; list hanya CV user
  - Verify: integration test (mock DB)
  - Files: `app/api/cv/route.ts`, `app/api/cv/[id]/route.ts`, `lib/cv/schema.ts`, `app/api/cv/route.spec.ts`
  - Scope: M

- [ ] **Task 8**: API route `POST /api/cv/[id]/generate` — debit 1 credit + LLM + simpan + ledger
  - Acceptance: credit < 1 → tolak; debit & generate 1 transaksi; regen kena lagi
  - Verify: integration test (mock DB & LLM)
  - Files: `app/api/cv/[id]/generate/route.ts`, `lib/llm/generate-cv.ts`, `lib/credit/debit.ts`
  - Scope: M

- [ ] **Task 9**: Halaman `/dashboard/cv/new` + `/dashboard/cv/[id]` — form job + editor inline
  - Acceptance: form create, hasil generate tampil & editable, simpan edit
  - Verify: buat CV, generate, edit, simpan
  - Files: `app/(dashboard)/cv/new/page.tsx`, `app/(dashboard)/cv/[id]/page.tsx`, `hooks/use-cv.tsx`, `components/cv-editor.tsx`
  - Scope: L

- [ ] **Task 10**: API route `GET /api/cv/[id]/pdf` — render PDF on-the-fly
  - Acceptance: download hasil PDF; tidak ada file tersimpan
  - Verify: klik download, PDF terbuka, storage kosong
  - Files: `app/api/cv/[id]/pdf/route.ts`, `lib/pdf/render.tsx`, `components/download-button.tsx`
  - Scope: M

### Checkpoint: CV

- [ ] Buat CV → generate (debit credit) → edit → download PDF

## Phase 4: Billing

- [ ] **Task 11**: Schema `topups` + API route `POST /api/billing/topup` (doitpay/sumopod sandbox)
  - Acceptance: create invoice sandbox, simpan topup pending, return URL/QR
  - Verify: integration test (mock payment client)
  - Files: `lib/payment/client.ts`, `app/api/billing/topup/route.ts`, `lib/payment/schema.ts`
  - Scope: M

- [ ] **Task 12**: Webhook handler `/api/webhook/payment` — verify signature + update paid + tambah credit
  - Acceptance: callback sukses → paid + credit bertambah; signature invalid → 401
  - Verify: kirim mock callback, cek ledger & balance
  - Files: `app/api/webhook/payment/route.ts`, `lib/payment/verify.ts`
  - Scope: M

- [x] **Task 13**: Halaman `/dashboard/billing` — pilih paket, QRIS/VA/E-wallet, histori
  - Acceptance: pilih paket → instruksi bayar; setelah bayar, credit update
  - Verify: topup sandbox, histori tampil
  - Files: `app/(dashboard)/billing/page.tsx`, `hooks/use-credit.tsx`, `components/topup-card.tsx`
  - Scope: M

### Checkpoint: Billing

- [ ] Topup sandbox menambah credit, webhook aman, histori tampil

## Phase 5: CV List

- [x] **Task 14**: Halaman `/dashboard/cv` — daftar CV + download ulang gratis
  - Acceptance: list semua CV; download tidak debit credit
  - Verify: generate 2 CV, list tampil, download ulang tanpa debit
  - Files: `app/(dashboard)/cv/page.tsx`, `hooks/use-cv-list.tsx`
  - Scope: S

## Phase 6: CV List — Status Lamaran (merged dari `tasks/todo.md`)

- [x] **Task 15**: Zod enum `CvStatus` + schema PATCH
  - Acceptance: enum terima 5 nilai, tolak selain itu; schema valid `{ status: 'applied' }`, invalid `{ status: 'foo' }` / `{}`
  - Verify: `pnpm test -- schema/cv.spec.ts`; `tsc --noEmit`
  - Files: `schema/cv.ts`, `schema/index.ts` (re-export), `schema/cv.spec.ts`
  - Scope: S

- [ ] **Task 16**: `PATCH /api/cv/:id` — ubah status (owner check)
  - Acceptance: owner valid → 200; tanpa sesi → 401; bukan owner → 404; enum invalid → 400; id non-numeric → 400
  - Verify: `pnpm test -- app/api/cv/[id]/route.spec.ts`; manual curl PATCH → 200
  - Files: `app/api/cv/[id]/route.ts`, `app/api/cv/[id]/route.spec.ts`
  - Scope: M

- [ ] **Task 17**: `useCvList.updateStatus` — optimistic via SWR
  - Acceptance: panggil `PATCH /api/cv/:id`; optimistik langsung berubah; gagal → rollback; sukses → revalidate
  - Verify: `pnpm test -- hooks/use-cv-list.spec.tsx`
  - Files: `hooks/use-cv-list.tsx`, `hooks/use-cv-list.spec.tsx`
  - Scope: S

- [ ] **Task 18**: List UI — dropdown per row + badge + page spec
  - Acceptance: tiap row dropdown 5 opsi; pilih → `updateStatus` terpanggil; badge variant benar; download link tetap; loading/error tetap
  - Verify: `pnpm test -- app/dashboard/cv/page.spec.tsx`; manual ubah + refresh → persist
  - Files: `app/dashboard/cv/page.tsx`, `app/dashboard/cv/page.spec.tsx`
  - Scope: M

### Checkpoint: CV List Status

- [ ] PATCH contract 200/400/401/404 hijau; lint + format hijau
- [ ] Ubah status optimistik → refresh persist; download gratis tetap

### Checkpoint: Complete

- [ ] Semua acceptance criteria SPEC.md terpenuhi
- [ ] `pnpm lint`, `pnpm format:check`, `pnpm test` lulus
- [ ] `pnpm build` sukses
