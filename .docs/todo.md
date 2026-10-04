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
  - Files: `app/signin/page.tsx`, `app/dashboard/layout.tsx`, `lib/auth/require.ts`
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

- [x] **Task 6**: Upload CV → parse LLM → upsert profil
  - Acceptance: upload ≤5MB, parse isi field, user konfirmasi sebelum simpan
  - Verify: upload sample CV, field terisi, simpan ke DB
  - Files: `app/api/profile/parse/route.ts`, `utils/llm/parse-cv.ts`, `app/dashboard/profile/upload/page.tsx`
  - Scope: M

### Checkpoint: Profile

- [x] Profil CRUD jalan, upload-parse mengisi field, data persist

## Phase 3: CV

- [x] **Task 7**: API route `POST /api/cv` / `GET /api/cv` / `GET /api/cv/[id]` + Zod schema
  - Acceptance: create valid; list hanya CV user
  - Verify: integration test (mock DB)
  - Files: `app/api/cv/route.ts`, `app/api/cv/[id]/route.ts`, `lib/cv/schema.ts`, `app/api/cv/route.spec.ts`
  - Scope: M

- [x] **Task 8**: API route `POST /api/cv/[id]/generate` — debit 1 credit + LLM + simpan + ledger
  - Acceptance: credit < 1 → tolak; debit & generate 1 transaksi; regen kena lagi
  - Verify: integration test (mock DB & LLM)
  - Files: `app/api/cv/[id]/generate/route.ts`, `lib/llm/generate-cv.ts`, `lib/credit/debit.ts`
  - Scope: M

- [x] **Task 9**: Halaman `/dashboard/cv/new` + `/dashboard/cv/[id]` — form job + editor inline
  - Acceptance: form create, hasil generate tampil & editable, simpan edit
  - Verify: buat CV, generate, edit, simpan
  - Files: `app/dashboard/cv/new/page.tsx`, `app/dashboard/cv/[id]/page.tsx`, `hooks/use-cv.tsx`, `components/cv-editor.tsx`
  - Scope: L

- [x] **Task 10**: API route `GET /api/cv/[id]/pdf` — render PDF on-the-fly
  - Acceptance: download hasil PDF; tidak ada file tersimpan
  - Verify: klik download, PDF terbuka, storage kosong
  - Files: `app/api/cv/[id]/pdf/route.ts`, `app/api/cv/[id]/pdf/route.spec.ts`
  - Scope: M

### Checkpoint: CV

- [x] Buat CV → generate (debit credit) → edit → download PDF

## Phase 4: Billing

- [x] **Task 11**: Schema `topups` + API route `POST /api/topup` (doitpay/sumopod sandbox)
  - Acceptance: create invoice sandbox, simpan topup pending, return URL/QR
  - Verify: integration test (mock payment client)
  - Files: `lib/payment/client.ts`, `app/api/topup/route.ts`, `lib/payment/schema.ts`
  - Scope: M

- [x] **Task 12**: Webhook handler `/api/webhook/payment` — verify signature + update paid + tambah credit
  - Acceptance: callback sukses → paid + credit bertambah; signature invalid → 401
  - Verify: kirim mock callback, cek ledger & balance
  - Files: `app/api/webhook/payment/route.ts`, `lib/payment/verify.ts`
  - Scope: M

- [x] **Task 13**: Halaman `/dashboard/billing` — pilih paket, QRIS, histori
  - Acceptance: pilih paket → instruksi bayar; setelah bayar, credit update
  - Verify: topup sandbox, histori tampil
  - Files: `app/dashboard/billing/page.tsx`, `hooks/use-credit.tsx`, `components/topup-card.tsx`
  - Scope: M

### Checkpoint: Billing

- [x] Topup sandbox menambah credit, webhook aman, histori tampil

## Phase 5: CV List

- [x] **Task 14**: Halaman `/dashboard/cv` — daftar CV + download ulang gratis
  - Acceptance: list semua CV; download tidak debit credit
  - Verify: generate 2 CV, list tampil, download ulang tanpa debit
  - Files: `app/dashboard/cv/page.tsx`, `hooks/use-cv-list.tsx`
  - Scope: S

## Phase 6: CV List — Status Lamaran (merged dari `tasks/todo.md`)

- [x] **Task 15**: Zod enum `CvStatus` + schema PATCH
  - Acceptance: enum terima 5 nilai, tolak selain itu; schema valid `{ status: 'applied' }`, invalid `{ status: 'foo' }` / `{}`
  - Verify: `pnpm test -- schema/cv.spec.ts`; `tsc --noEmit`
  - Files: `schema/cv.ts`, `schema/index.ts` (re-export), `schema/cv.spec.ts`
  - Scope: S

- [x] **Task 16**: `PATCH /api/cv/:id` — ubah status (owner check)
  - Acceptance: owner valid → 200; tanpa sesi → 401; bukan owner → 404; enum invalid → 400; id non-numeric → 400
  - Verify: `pnpm test -- app/api/cv/[id]/route.spec.ts`; manual curl PATCH → 200
  - Files: `app/api/cv/[id]/route.ts`, `app/api/cv/[id]/route.spec.ts`
  - Scope: M

- [x] **Task 17**: `useCvList.updateStatus` — optimistic via SWR
  - Acceptance: panggil `PATCH /api/cv/:id`; optimistik langsung berubah; gagal → rollback; sukses → revalidate
  - Verify: `pnpm test -- hooks/use-cv-list.spec.tsx`
  - Files: `hooks/use-cv-list.tsx`, `hooks/use-cv-list.spec.tsx`
  - Scope: S

- [x] **Task 18**: List UI — dropdown per row + badge + page spec
  - Acceptance: tiap row dropdown 5 opsi; pilih → `updateStatus` terpanggil; badge variant benar; download link tetap; loading/error tetap
  - Verify: `pnpm test -- app/dashboard/cv/page.spec.tsx`; manual ubah + refresh → persist
  - Files: `app/dashboard/cv/page.tsx`, `app/dashboard/cv/page.spec.tsx`
  - Scope: M

### Checkpoint: CV List Status

- [x] PATCH contract 200/400/401/404 hijau; lint + format hijau
- [x] Ubah status optimistik → refresh persist; download gratis tetap

### Checkpoint: Complete

- [x] Semua acceptance criteria SPEC.md terpenuhi
- [x] `pnpm lint`, `pnpm format:check`, `pnpm test` lulus
- [x] `pnpm build` sukses

## Phase 7: Tambahan replan 2026-09-10 (append-only, tanpa ubah Task 1-18)

> Task 8-12 di atas tetap sumber utama. Task 19-26 di bawah hanya rincian tambahan hasil audit kode — kerjakan setelah Task 8-12 atau sebagai pecahan detailnya.

- [x] **Task 19**: Rincian Task 8 — debit atomic: `db.transaction` (cek SUM ledger ≥ 1 → insert -1 → call LLM → update `generatedContent` + `status='generated'`; LLM gagal → rollback). Tambah `utils/credit/debit.ts` + spec generate (mock DB + mock LLM, kasus 402/403, rollback, regen debit lagi, 401/404).
  - Verify: `pnpm test -- app/api/cv/[id]/generate/route.spec.ts`; `pnpm lint`
  - Scope: M. Dependencies: Task 8.

- [x] **Task 20**: Rincian Task 9 — split 20a (`hooks/use-cv.tsx` + `app/dashboard/cv/new/page.tsx`) dan 20b (`app/dashboard/cv/[id]/page.tsx` + `components/common/cv-editor.tsx`). Tampil sisa credit, credit habis → error jelas.
  - Verify: `pnpm test -- app/dashboard/cv/new/page.spec.tsx`; manual create → generate → edit → save → refresh persist
  - Scope: L. Dependencies: Task 19 (Task 8).

- [x] **Task 21**: Rincian Task 10 — kontrak PDF: owner → 200 `application/pdf`; tanpa sesi → 401; bukan owner / belum generate → 404; download ulang gratis tanpa debit.
  - Verify: `pnpm test -- app/api/cv/[id]/pdf/route.spec.ts`; klik Download PDF → terbuka
  - Scope: M. Dependencies: Task 19, 20.

- [x] **Task 22**: Baru — `GET /api/credit` (balance = SUM ledger + history desc). Dibutuhkan `hooks/use-credit.tsx` yang sudah fetch `/api/credit` (saat ini 404).
  - Verify: `pnpm test -- app/api/credit/route.spec.ts`
  - Files: `app/api/credit/route.ts`, `app/api/credit/route.spec.ts`
  - Scope: S. Dependencies: none.

- [x] **Task 23**: Rincian Task 11 — hapus `app/api/billing/routes.ts` kosong (nama file salah), tambah `utils/payment/schema.ts` Zod (packageId, method). Tanpa simpan info sensitif.
  - Verify: `pnpm test -- app/api/topup/route.spec.ts` (mock payment client)
  - Scope: M. Dependencies: Task 22.

- [x] **Task 24**: Rincian Task 12 — webhook idempotent via `topups.status` check; replay tidak double credit; topup missing → 404.
  - Verify: `pnpm test -- app/api/webhook/payment/route.spec.ts`
  - Scope: M. Dependencies: Task 23.

- [x] **Task 25**: Baru — Navbar DESIGN.md Base Layout: boxed `max-w-6xl`, logo kiri; CVs, Topup, avatar+dropdown kanan; dropdown: credit remaining, profile, logout; target ≥44px.
  - Verify: `pnpm test -- components/layout/navbar.spec.tsx`; manual buka `/dashboard/cv`
  - Files: `components/layout/navbar.tsx`, `app/dashboard/layout.tsx`
  - Scope: M. Dependencies: Task 22.

- [x] **Task 26**: Baru — hapus `components/topup-card.tsx` duplikat (pakai `components/common/topup-card.tsx`).
  - Verify: `pnpm build`
  - Scope: XS. Dependencies: none.

### Checkpoint D: Tambahan replan

- [x] Task 19-21: create → generate (debit 1) → edit → PDF end-to-end.
- [x] Task 22-24: topup → webhook → balance + histori; replay idempotent.
- [x] Task 25-26: nav + dropdown + cleanup; `pnpm build` sukses.

## Phase 8: Dashboard Generate-First (`.docs/ideas/dashboard.md`)

> Dependency graph: tidak ada schema/API baru. Komposisi `useProfile` + `useCvList` + `useCredit` → `app/dashboard/page.tsx` + `app/dashboard/page.spec.tsx`. Pola UI reuse `app/dashboard/cv/page.tsx` (Badge variant) + `app/dashboard/billing/page.tsx` (credit balance) + `DESIGN.md` (Card 16px, pill button, Sky Blue hanya CTA utama). `GET /api/cv` tanpa sort — slice 3 terbaru client-side via `createdAt` desc.

- [x] **Task 27**: Dashboard CTA utama + credit inline + peringatan profil
  - Acceptance: CTA "Buat CV tailored" → `/dashboard/cv/new` (pill, Sky Blue); credit 0 → CTA tetap tampil, klik arah ke `/dashboard/billing`; profil belum lengkap (tanpa `fullName` atau `experience` kosong) → satu baris peringatan → `/dashboard/profile`
  - Verify: `pnpm test -- app/dashboard/page.spec.tsx`; manual buka `/dashboard` → klik CTA
  - Files: `app/dashboard/page.tsx`, `app/dashboard/page.spec.tsx`
  - Scope: S. Dependencies: none.

- [x] **Task 28**: 3 CV terbaru + badge + download + empty state
  - Acceptance: tampil max 3 CV (sort `createdAt` desc client-side); tiap item `jobTitle`, `company`, status `Badge` (variant sama dengan `CvListPage`), link download `/api/cv/:id/pdf`; 0 CV → empty state CTA tunggal tanpa statistik
  - Verify: `pnpm test -- app/dashboard/page.spec.tsx`; manual dengan 0 / 1 / 5 CV
  - Files: `app/dashboard/page.tsx`, `app/dashboard/page.spec.tsx`
  - Scope: S. Dependencies: Task 27.

- [x] **Task 29**: Loading / error per section + verifikasi akhir
  - Acceptance: tiap hook loading → skeleton `data-testid="dashboard-loading"`; tiap hook error → pesan gagal + link ke halaman terkait; tanpa chart / checklist / filter status / API baru
  - Verify: `pnpm test -- app/dashboard/page.spec.tsx`; `pnpm lint`; `pnpm format:check`; `pnpm build`
  - Files: `app/dashboard/page.tsx`, `app/dashboard/page.spec.tsx`
  - Scope: S. Dependencies: Task 27, 28.

### Checkpoint E: Dashboard

- [x] CTA → `/dashboard/cv/new`; credit 0 → billing; profil incomplete → warning → `/dashboard/profile`
- [x] 0 CV → empty CTA; ≥1 CV → max 3 terbaru + badge + download gratis
- [x] `pnpm test -- app/dashboard/page.spec.tsx`, `pnpm lint`, `pnpm format:check`, `pnpm build` hijau

## Phase 9: Landing Publik + Signin Polish (SPEC.md `Module: landing`)

> Dependency graph: tanpa schema/API baru. Section server components di `components/common/landing-*.tsx` → komposisi `app/page.tsx`. Polish `/signin` + metadata `app/layout.tsx`. Token `DESIGN.md`: pill button, Card 16px, Sky Blue hanya CTA utama, Inter, copy ID casual.

- [x] **Task 30**: `landing-hero.tsx` + spec — headline ID casual, decorative job-link input, CTA pill Sky Blue → `/signin`
  - Acceptance: input render; CTA href `/signin`; nilai input dekoratif diabaikan
  - Verify: `pnpm test -- components/common/landing-hero.spec.tsx`
  - Files: `components/common/landing-hero.tsx`, `components/common/landing-hero.spec.tsx`
  - Scope: S. Dependencies: none.

- [x] **Task 31**: `landing-steps.tsx` + `landing-pricing.tsx` + specs — 3 langkah (isi profil → tempel lowongan → download PDF); kartu paket tunggal Rp25.000/6 credit, regen 1 credit, re-download gratis
  - Acceptance: copy sesuai spec; angka harga tepat
  - Verify: `pnpm test -- components/common/landing-steps.spec.tsx components/common/landing-pricing.spec.tsx`
  - Files: `components/common/landing-steps.tsx`, `components/common/landing-steps.spec.tsx`, `components/common/landing-pricing.tsx`, `components/common/landing-pricing.spec.tsx`
  - Scope: M. Dependencies: Task 30.

- [x] **Task 32**: `landing-cta.tsx` + komposisi `app/page.tsx` + `app/page.spec.tsx` — final CTA band + 4 section, tanpa konten template
  - Acceptance: 4 section render; semua CTA primer → `/signin`
  - Verify: `pnpm test -- app/page.spec.tsx`
  - Files: `components/common/landing-cta.tsx`, `components/common/landing-cta.spec.tsx`, `app/page.tsx`, `app/page.spec.tsx`
  - Scope: M. Dependencies: Task 30, 31.

- [x] **Task 33**: Polish `/signin` + metadata `app/layout.tsx` — copy/style selaras landing; `lang="id"`, title/description ID
  - Acceptance: Google → `/dashboard` callback tetap; link kembali ke `/` tetap; metadata ID
  - Verify: `pnpm test -- app/signin/signin.spec.tsx`; `pnpm lint`; `pnpm format:check`
  - Files: `app/signin/page.tsx`, `app/layout.tsx`
  - Scope: S. Dependencies: Task 32.

### Checkpoint F: Landing

- [x] `/` render hero + 3 langkah + harga + final CTA, tanpa konten template
- [x] Semua CTA primer → `/signin`; `/signin` Google → `/dashboard`
- [x] Mobile 360px tanpa overflow horizontal
- [x] `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm build` hijau

## Phase 10: Branding `public/brand/*` (branch `feat/branding`)

> 28 aset di `public/brand/` belum direferensikan. Tanpa schema/API baru. Urutan: metadata → manifest → source of truth → komponen, agar `Logo` ditulis terhadap konstanta bukan path duplikat.

- [x] **Task 34**: Metadata + favicon + OG di `app/layout.tsx`
  - Acceptance: `metadataBase` dari `NEXT_PUBLIC_SITE_URL`; `openGraph` + `twitter summary_large_image` pakai `bidiq-og-1200x630.png`; `icons` pakai `bidiq-icon-32.png` + `bidiq-apple-touch-icon-180.png`; hapus/ganti `app/favicon.ico` default Next
  - Verify: `pnpm test -- app/page.spec.tsx`; share-link preview tampil OG; favicon bukan default
  - Files: `app/layout.tsx`, `app/icon.png`, `app/apple-icon.png`
  - Scope: S. Dependencies: none.

- [x] **Task 35**: PWA manifest + themeColor
  - Acceptance: `app/manifest.ts` referensi `bidiq-pwa-192.png`, `bidiq-pwa-512.png`, `bidiq-pwa-maskable-512.png`; `theme_color: #1868DB`, `background_color: #FFFFFF`, `display: standalone`, `lang: id`; `viewport themeColor` export di `layout.tsx`
  - Verify: `/manifest.webmanifest` 200; installable; home-screen icon benar di Android/iOS
  - Files: `app/manifest.ts`, `app/layout.tsx`
  - Scope: S. Dependencies: Task 34.

- [x] **Task 36**: Brand source of truth + docs
  - Acceptance: `app/brand.ts` ekspor `BRAND` (name, tagline, colors `#292A2E`/`#1868DB`, asset paths); dipakai layout + manifest + `Logo`; `public/brand/README.md` dokumentasikan tiap aset + pemakaian + prompt regenerasi
  - Verify: `npx tsc --noEmit`; ganti warna/tagline cukup satu file
  - Files: `app/brand.ts`
  - Scope: S. Dependencies: Task 34, 35.

- [x] **Task 37**: Component wiring — `Logo` + navbar + CTA
  - Acceptance: `components/common/logo.tsx` render `<img src="/brand/bidiq-wordmark.svg" alt="bidiq">` + `priority`; `landing-navbar.tsx` reuse `<Logo href="/">` tanpa duplikat markup; `landing-cta.tsx` panel `bg-primary` pakai `bidiq-wordmark-white`; accessible name link tetap `/bidiq/i`
  - Verify: `pnpm test -- components/common/landing-navbar.spec.tsx components/layout/navbar.spec.tsx app/page.spec.tsx`; `pnpm lint`; `pnpm format:check`
  - Files: `components/common/logo.tsx`, `components/common/landing-navbar.tsx`, `components/common/landing-cta.tsx`, `components/common/logo.spec.tsx`
  - Scope: M. Dependencies: Task 36.
  - Note: `Logo` pakai native `<img>` (bukan `next/image`) — SVG vektor, `priority` diterjemahkan ke `loading="eager"` + `fetchPriority="high"`.

### Checkpoint G: Branding

- [x] Favicon + OG + manifest hijau; `Logo` satu sumber; white wordmark dipakai di panel biru
- [x] `pnpm lint`, `pnpm format:check`, `pnpm build` hijau; `pnpm test` 368/370 (2 gagal pre-existing, di luar scope branding: `utils/llm/generate-cv.spec.ts`, `app/dashboard/cv/[id]/page.spec.tsx`)

## Phase 11: Pagination + Limit untuk Semua Endpoint (append-only, tanpa ubah Task 1-37)

> Request: "all endpoint, must have pagination and limit". Rencana lengkap + tabel audit endpoint di `.docs/plan.md` Phase 11.
> Keputusan: offset + `?page=&limit=` (default `page=1`, `limit=10`, maks 30); deteksi `hasNext` via probe `limit+1` (tanpa query `COUNT`); urut `createdAt DESC, id DESC`; envelope lama `data.cvs` / `data.history` tidak berubah, pagination masuk ke `meta.pagination`.

### Audit endpoint: hanya 2 endpoint koleksi (status akhir)

| Endpoint                     | Bentuk           | Aksi         | Status akhir                                      |
| ---------------------------- | ---------------- | ------------ | ------------------------------------------------- |
| `GET /api/cv`                | Koleksi          | **Paginate** | ✅ default `limit=10`, `?page`, `meta.pagination` |
| `GET /api/credit/history`    | Koleksi          | **Paginate** | ✅ default `limit=10`, `?page`, `meta.pagination` |
| `GET /api/credit`            | Resource tunggal | N/A          | ✅ skalar `data.balance`                          |
| `GET/POST /api/profile`      | Resource tunggal | N/A          | ✅ objek tunggal                                  |
| `POST /api/profile/parse`    | Resource tunggal | N/A          | ✅ objek tunggal                                  |
| `POST /api/cv`               | Resource tunggal | N/A          | ✅ objek tunggal                                  |
| `GET/PATCH /api/cv/[id]`     | Resource tunggal | N/A          | ✅ objek tunggal                                  |
| `POST /api/cv/[id]/generate` | Resource tunggal | N/A          | ✅ objek tunggal                                  |
| `GET /api/cv/[id]/pdf`       | Biner (stream)   | N/A          | ✅ `application/pdf`                              |
| `POST /api/topup`            | Resource tunggal | N/A          | ✅ objek tunggal                                  |
| `POST /api/webhook/payment`  | Resource tunggal | N/A          | ✅ objek tunggal                                  |

- [x] **Task 38**: Kontrak pagination bersama — `schema/pagination.ts` + spec + re-export
  - Acceptance: default `{ page: 1, limit: 10 }`; `?limit=3` → 3; `limit=0` / `limit=31` / `page=0` / `limit=abc` ditolak; `page` di luar safe integer ditolak; `buildPaginationMeta` buang baris ke-`limit+1`, set `hasNext`; rows kosong → `hasNext: false`
  - Verify: `pnpm test -- schema/pagination.spec.ts`; `npx tsc --noEmit`
  - Files: `schema/pagination.ts`, `schema/pagination.spec.ts`, `schema/index.ts`, `app/api/cv/route.ts`, `app/api/cv/route.spec.ts`, `schema/cv.ts`, `schema/cv.spec.ts`
  - Scope: S. Dependencies: none
  - Catatan: `schema/cv.ts` tidak lagi punya schema query sendiri (duplikat `z.coerce.number()` dihapus) — `GET /api/cv` memakai `paginationQuerySchema` langsung dan selalu mengirim `limit` (default 10), jadi tidak ada query unbounded.

- [x] **Task 39**: Helper respons paginated — `paginatedCollectionResponse`
  - Acceptance: `data.cvs` + `meta.pagination` sesuai shape Task 38; `collectionResponse` existing tidak berubah; `meta.timestamp` tetap ada
  - Verify: `pnpm test -- utils/api-response.spec.ts`
  - Files: `utils/api-response.ts`, `utils/api-response.spec.ts`
  - Scope: S. Dependencies: Task 38
  - Catatan: `ResponseBuilder.success(data, status, pagination?)` menerima meta opsional; `createMeta` hanya menyisipkan `pagination` kalau diberikan, jadi `collectionResponse`/`resourceResponse` tetap menghasilkan `meta.timestamp` saja.

- [x] **Task 40**: `GET /api/cv` paginated (offset + probe + meta)
  - Acceptance: tanpa param → limit 10 + page 1 + `hasNext` akurat; `?limit=3` → maks 3 baris; `?page=2&limit=10` → offset 10; urut `createdAt DESC, id DESC`; probe `limit+1` dibuang; 401 tanpa sesi; 400 param invalid tanpa `db.select`; hanya CV milik user
  - Verify: `pnpm test -- app/api/cv/route.spec.ts`; `curl 'localhost:3000/api/cv?page=2&limit=5'` → 200
  - Files: `app/api/cv/route.ts`, `app/api/cv/route.spec.ts`
  - Scope: M. Dependencies: Task 38, 39
  - Catatan: `limit(limit + 1)` + `offset((page - 1) * limit)`, lalu `buildPaginationMeta` memotong probe. Spec mock chain jadi `orderBy → limit → offset`; assertion urutan memakai `PgDialect.sqlToQuery` (`"cvs"."created_at" desc`, `"cvs"."id" desc`) karena argumen `orderBy` berupa `SQL`, bukan kolom mentah.

- [x] **Task 41**: `useCvList` — state halaman + meta
  - Acceptance: `useCvList()` → `/api/cv`; `useCvList({ limit: 3 })` → `/api/cv?limit=3` (assertion existing lulus); `{ page: 2, limit: 10 }` → `/api/cv?limit=10&page=2`; expose `page`, `hasNext`, `goToPage`; `hasNext` default false; `updateStatus` optimistic tetap jalan
  - Verify: `pnpm test -- hooks/use-cv-list.spec.tsx`
  - Files: `hooks/use-cv-list.tsx`, `hooks/use-cv-list.spec.tsx`, `config/http-client.ts`, `config/http-client.spec.ts`
  - Scope: M. Dependencies: Task 40
  - Catatan: `swrFetcher` membuang `meta` (unwrap `data.data`), jadi ditambah `swrEnvelopeFetcher` + tipe `ApiEnvelope`/`EnvelopeMeta` — dideklarasikan sekali di `schema/envelope.ts`, di-re-export `config/http-client.ts` untuk pemakaian client. Hook memakai envelop fetcher; `updateStatus` membangun `{ data: { cvs }, meta }` agar `hasNext` tidak hilang saat optimistic update. `buildCollectionKey` (`utils/collection-page.ts`) menghilangkan `page=1` supaya key dashboard (`/api/cv?limit=3`) tidak berubah.

- [x] **Task 42**: CV list page — Prev/Next + indikator halaman
  - Acceptance: "Sebelumnya" disabled saat `page === 1`; "Berikutnya" disabled saat `!hasNext`; klik → `goToPage` halaman benar; dropdown/badge/download per row tetap; loading/empty/error tetap; tombol ≥44px + accessible name
  - Verify: `pnpm test -- app/dashboard/cv/page.spec.tsx`; manual >10 CV → navigasi 1↔2 tanpa baris duplikat
  - Files: `app/dashboard/cv/page.tsx`, `app/dashboard/cv/page.spec.tsx`
  - Scope: M. Dependencies: Task 41
  - Catatan: tombol `variant="outline"` + `min-h-11` (44px) karena `size="default"` hanya 40px; `min-height` menang atas `h-10`. Bungkus `<nav aria-label="Navigasi halaman CV">`, indikator `aria-live="polite"`. Kontrol disembunyikan saat halaman 1 kosong (hindari tombol mati); halaman >1 kosong → copy "Halaman ini kosong." + kontrol tetap ada.

### Checkpoint H: CV list paginated

- [x] `GET /api/cv` default limit 10, `hasNext` akurat, urutan stabil, 400/401 sesuai kontrak
- [x] Dashboard `{ limit: 3 }` tetap 3 CV terbaru tanpa perubahan perilaku
- [x] Navigasi halaman CV list jalan; focused specs + `app/dashboard/page.spec.tsx` hijau
- [ ] Review manusia sebelum lanjut

- [x] **Task 43**: `GET /api/credit/history` paginated (kontrak server)
  - Acceptance: tanpa param → maks 10 baris + `meta.pagination`; `?page=2&limit=5` → offset 5; urut `createdAt DESC, id DESC`; 401 tanpa sesi; 400 param invalid; balance `/api/credit` tetap `SUM` seluruh ledger (bukan hasil halaman)
  - Verify: `pnpm test -- app/api/credit/history/route.spec.ts app/api/credit/route.spec.ts`
  - Files: `app/api/credit/history/route.ts`, `app/api/credit/history/route.spec.ts`
  - Scope: M. Dependencies: Task 38, 39
  - Catatan: route kini identik polanya dengan `GET /api/cv` (`paginationQuerySchema` → probe `limit+1` → `buildPaginationMeta` → `paginatedCollectionResponse`). Spec lama `orderBy` yang resolve langsung diganti mock chain `orderBy → limit → offset`; assertion urutan pakai `PgDialect.sqlToQuery` (`"credit_ledger"."created_at" desc`, `"credit_ledger"."id" desc`). `/api/credit` tidak disentuh — balance tetap `SUM` seluruh ledger, dibuktikan spec-nya tetap hijau.
  - Review: Task 43 sempat bikin histori terpotong 10 baris **tanpa** kontrol halaman (regresi sementara). Ditutup dengan mengeksekusi Task 44 + 45 di changeset yang sama, bukan ditunda. Dua temuan struktural lain juga dibereskan: parse pagination diekstrak (F2) dan `collectionResponse` yang jadi dead code dihapus (F3).

- [x] **Task 44**: `useCreditHistory` — parameter halaman + meta
  - Acceptance: `useCreditHistory()` → `/api/credit/history`; `{ page: 2, limit: 10 }` → `/api/credit/history?page=2&limit=10`; expose `page`, `hasNext`, `goToPage`; error → `history: []`, `hasNext: false`
  - Verify: `pnpm test -- hooks/use-credit.spec.tsx`
  - Files: `hooks/use-credit.tsx`, `hooks/use-credit.spec.tsx`
  - Scope: S. Dependencies: Task 43
  - Catatan: mengikuti bentuk `useCvList` — filter bernama `initialPage` (bukan `page`) supaya kedua hook identik, dan `page=1` dihilangkan dari key agar key lama `/api/credit/history` tidak berubah. Urutan param mengikuti konvensi hook CV (`?limit=10&page=2`). Pakai `swrEnvelopeFetcher` supaya `meta.pagination` tidak dibuang. Tambahan di luar acceptance: `refreshFirstPage()` — reset ke halaman 1 **dan** revalidasi key halaman 1 (bound `mutate` hanya menyasar halaman yang sedang tampil, jadi topup dari halaman 2 tidak akan pernah memunculkan entri baru di halaman 1).

- [x] **Task 45**: Billing page — kontrol halaman histori
  - Acceptance: Prev/Next di kartu Histori; disabled sesuai `page`/`hasNext`; setelah topup sukses halaman kembali ke 1 dan entri baru tampil; `credit-balance` tetap `SUM` penuh; empty state tetap
  - Verify: `pnpm test -- app/dashboard/billing/page.spec.tsx`; manual topup sandbox → histori halaman 1 memuat entri baru
  - Files: `app/dashboard/billing/page.tsx`, `app/dashboard/billing/page.spec.tsx`
  - Scope: M. Dependencies: Task 44
  - Catatan: `onSuccess` topup kini `mutate()` (balance) + `refreshFirstPage()` (histori). Kontrol halaman pakai komponen bersama `PaginationControls` (diekstrak dari `app/dashboard/cv/page.tsx`) supaya markup nav tidak diduplikasi; spec lama halaman CV tetap hijau tanpa diubah, jadi ekstraksinya terbukti behaviour-preserving. Halaman kosong di page >1 → copy "Halaman ini kosong." dan kontrol tetap tampil (mitigasi risiko Phase 11).

- [x] **Task 46**: Sweep akhir + dokumentasi scope
  - Acceptance: semua endpoint koleksi dipastikan punya default limit; endpoint resource tunggal & biner diverifikasi tidak mengembalikan array tak terbatas; tabel audit di `plan.md` diperbarui jadi status akhir; `useCvList({ limit: 3 })` dashboard tetap hijau
  - Verify: `pnpm test`; `pnpm lint`; `pnpm format:check`; `pnpm build`
  - Files: `.docs/plan.md`, `.docs/todo.md`
  - Scope: S. Dependencies: Task 42, 45
  - Catatan: sweep baca-saja atas 11 file route (13 handler) di `app/api/**/route.ts` — 2 koleksi, keduanya lewat `parsePaginationQuery` → probe `limit+1` → `buildPaginationMeta` → `paginatedCollectionResponse`; 10 objek/skalar; 1 stream PDF. Tanpa perubahan kode, jadi tanpa spec baru — bukti default limit sudah ada di spec `applies the default limit when no params are given` pada kedua route koleksi. Array bersarang dibatasi Zod di `schema/cv.ts` & `schema/profile.ts`. Residual: `GET /api/credit` masih `SUM` seluruh ledger di JS (payload skalar) — dicatat di Open Questions `plan.md`.

### Checkpoint I: Complete

- [x] Semua endpoint koleksi punya `limit` (default 10, maks 30) + `page` + `meta.pagination.hasNext`
- [x] Tidak ada endpoint yang bisa mengembalikan koleksi unbounded
- [x] `pnpm test` (500/500), `pnpm lint`, `pnpm format:check`, `pnpm build` hijau
- [ ] Review manusia atas branch `feat/pagination-limit` sebelum merge

### Risiko Phase 11

- Offset drift saat insert bersamaan → tiebreak `id DESC`; cursor ditunda.
- Probe `limit+1` bikin mock chain spec lama gagal → Task 40/43 update mock `orderBy → limit → offset` sekaligus.
- Halaman di luar range (`?page=99`) → `data: []` + `hasNext: false`, UI tampilkan "Halaman ini kosong".

## Phase 12: Onboarding — Jalur Cepat ke Profil Pertama (`.docs/ideas/jalur-cepat-profil-pertama.md`)

> Modul `onboarding` dari SPEC.md. Membantu user baru tanpa profil untuk segera memiliki profil pertama yang berguna setelah registrasi/login, dengan 3 opsi: Unggah CV (AI extraction), Isi Manual, atau Lewati Dulu.

### Task List (Phase 12)

- [ ] **Task 47**: Helper kelengkapan profil ramah fresh graduate & hook status onboarding
  - Evaluasi status profil di helper client: `isProfileComplete` (fullName + salah satu dari pengalaman, pendidikan, atau skill), `isProfileEmpty`.
  - Pastikan fresh graduate dengan pendidikan/skill tidak keliru dianggap incomplete jika sudah ada data.
  - Verify: `pnpm test -- hooks/use-profile.spec.tsx`
  - Files: `hooks/use-profile.tsx`, `hooks/use-profile.spec.tsx`, `schema/profile.ts`
  - Scope: S. Dependencies: none

- [ ] **Task 48**: Halaman Onboarding `/dashboard/onboarding` (3 opsi tindakan)
  - Tampilkan 3 card opsi: Unggah CV (jalur cepat AI), Isi Manual (form esensial), Lewati Dulu (link/button ke `/dashboard`).
  - Guard redirect: jika profil user sudah ada / lengkap, redirect otomatis ke `/dashboard`.
  - Styling mengikuti `DESIGN.md`: Card radius 16px, pill buttons, Sky Blue highlight pada opsi unggah CV, responsive $\ge 360$px.
  - Verify: `pnpm test -- app/dashboard/onboarding/page.spec.tsx`
  - Files: `app/dashboard/onboarding/page.tsx`, `app/dashboard/onboarding/page.spec.tsx`
  - Scope: M. Dependencies: Task 47

- [ ] **Task 49**: Integrasi flow Upload CV ke Onboarding (`app/dashboard/profile/upload/page.tsx`)
  - Pastikan flow upload & parse CV (`POST /api/profile/parse`) menyediakan preview & review form yang jelas sebelum simpan.
  - Pasca-simpan berhasil: redirect langsung ke `/dashboard` dengan feedback status tersimpan.
  - Sediakan tombol "Kembali ke pilihan onboarding" atau "Batal" yang jelas.
  - Verify: `pnpm test -- app/dashboard/profile/upload/page.spec.tsx`
  - Files: `app/dashboard/profile/upload/page.tsx`, `app/dashboard/profile/upload/page.spec.tsx`
  - Scope: S. Dependencies: Task 48

- [ ] **Task 50**: Integrasi Dashboard Prompt & Navigasi
  - Update banner profil di `/dashboard` agar link mengarah ke opsi onboarding atau profil dengan copy yang ramah fresh graduate.
  - Sediakan entry point yang jelas bagi user yang sebelumnya memilih "Lewati Dulu".
  - Verify: `pnpm test -- app/dashboard/page.spec.tsx`
  - Files: `app/dashboard/page.tsx`, `app/dashboard/page.spec.tsx`
  - Scope: S. Dependencies: Task 48, 49

- [ ] **Task 51**: Verifikasi & Boundary Sweep Phase 12
  - Audit boundaries: opsi "Lewati Dulu" berfungsi tanpa blocking, tidak ada simpan PDF di storage, tidak ada analitik isi CV.
  - Test suite penuh, lint, format check, dan build.
  - Verify: `pnpm lint && pnpm format:check && pnpm test && pnpm build`
  - Files: `.docs/plan.md`, `.docs/todo.md`
  - Scope: S. Dependencies: Task 47-50

### Checkpoint L: Onboarding Complete

- [ ] User baru tanpa profil disajikan 3 opsi jelas (Unggah CV, Isi Manual, Lewati Dulu) di `/dashboard/onboarding`
- [ ] Opsi "Lewati Dulu" mengantar ke `/dashboard` tanpa halangan (no hard lock)
- [ ] Fresh graduate dengan pendidikan/skill diakomodasi tanpa warning palsu
- [ ] Upload CV → parse LLM → review → simpan profil → dashboard berfungsi mulus
- [ ] Semua test suite (`pnpm test`), lint (`pnpm lint`), format (`pnpm format:check`), build (`pnpm build`) lulus 100%

### Risks and Mitigations (Phase 12)

| Risk                                                          | Impact             | Mitigation                                                                                                                          |
| ------------------------------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| User drop-off karena onboarding terasa wajib/memaksa          | Konversi drop      | Opsi "Lewati Dulu" selalu terlihat jelas dan dapat diklik kapan saja tanpa blocking                                                 |
| Ekstraksi LLM salah atau parser gagal                         | Data profil rusak  | Selalu tampilkan review form agar user dapat mengoreksi sebelum submit `POST /api/profile`                                          |
| Fresh graduate tanpa pengalaman kerja dianggap incomplete     | Friction / bingung | Helper kelengkapan menganggap profil valid jika `fullName` + (`experience` ATAU `education` ATAU `skills`) terisi                   |
| Loop redirect antara `/dashboard` dan `/dashboard/onboarding` | Halaman macet      | Guard hanya redirect ke onboarding jika profil null dan user belum pernah memilih lewati di sesi aktif / atau rute diakses langsung |
