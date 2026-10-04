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

---

## Phase 11: Pagination + Limit untuk Semua Endpoint (append-only — Task 1-37 di atas tidak diubah)

> Request: "all endpoint, must have pagination and limit".
> Checklist hidup: `.docs/todo.md` Phase 11.

### Overview

Semua endpoint koleksi wajib punya `limit` dan pagination eksplisit, dengan **default limit** sehingga tidak ada query unbounded yang bisa terjadi. Hasil audit: hanya 2 endpoint mengembalikan koleksi; sisanya resource tunggal. Sweep akhir (Task 46) memverifikasi ulang klaim ini per handler — lihat tabel di bawah.

### Audit endpoint (read-only, 2026-09-16) — status akhir setelah sweep Task 46

Diverifikasi ulang 2026-09-16 dengan membaca seluruh handler di `app/api/**/route.ts` dan mencocokkannya dengan bentuk respons yang benar-benar dikirim.

| Endpoint                      | Bentuk           | Kondisi awal                                              | Aksi         | Status akhir                                                          |
| ----------------------------- | ---------------- | --------------------------------------------------------- | ------------ | --------------------------------------------------------------------- |
| `GET /api/cv`                 | Koleksi          | `limit` opsional, tanpa default, tanpa offset, tanpa meta | **Paginate** | ✅ Default `limit=10` (maks 30) + `?page` + `meta.pagination.hasNext` |
| `GET /api/credit/history`     | Koleksi          | Tanpa parameter, unbounded                                | **Paginate** | ✅ Default `limit=10` (maks 30) + `?page` + `meta.pagination.hasNext` |
| `GET /api/credit`             | Resource tunggal | `{ balance }` hasil agregasi                              | N/A          | ✅ `data.balance` skalar — tidak ada array di payload                 |
| `GET /api/profile`            | Resource tunggal | `{ profile }` atau `null`                                 | N/A          | ✅ Objek tunggal / `null`                                             |
| `POST /api/profile` (`PATCH`) | Resource tunggal | upsert                                                    | N/A          | ✅ Objek tunggal                                                      |
| `POST /api/profile/parse`     | Resource tunggal | parse 1 file → 1 profil                                   | N/A          | ✅ Objek tunggal                                                      |
| `POST /api/cv`                | Resource tunggal | create 1 CV                                               | N/A          | ✅ Objek tunggal (`201`)                                              |
| `GET /api/cv/[id]`            | Resource tunggal | 1 CV                                                      | N/A          | ✅ Objek tunggal                                                      |
| `PATCH /api/cv/[id]`          | Resource tunggal | update 1 CV                                               | N/A          | ✅ Objek tunggal                                                      |
| `POST /api/cv/[id]/generate`  | Resource tunggal | generate 1 CV                                             | N/A          | ✅ Objek tunggal                                                      |
| `GET /api/cv/[id]/pdf`        | Biner (stream)   | 1 PDF                                                     | N/A          | ✅ `application/pdf` stream — bukan envelope JSON                     |
| `POST /api/topup`             | Resource tunggal | create 1 invoice                                          | N/A          | ✅ Objek tunggal (`201`)                                              |
| `POST /api/webhook/payment`   | Resource tunggal | callback                                                  | N/A          | ✅ Objek tunggal (`topup` / `webhook`)                                |

**Kesimpulan sweep:** hanya 2 handler yang mengembalikan koleksi, dan keduanya lewat `parsePaginationQuery` → probe `limit + 1` → `buildPaginationMeta` → `paginatedCollectionResponse`. Tidak ada handler yang bisa mengirim array tanpa batas. Bukti: `applies the default limit when no params are given` di `app/api/cv/route.spec.ts` dan `app/api/credit/history/route.spec.ts`.

Array bersarang yang ikut terkirim hanya yang sudah dibatasi Zod, jadi tidak butuh pagination sendiri:

- `cvs.generatedContent` — `experience.max(20)` (tiap `bullets.max(20)`) dan `skills.max(50)` di `schema/cv.ts`.
- `profiles` — `experience.max(20)`, `education.max(20)`, `skills.max(50)`, `contact.links.max(10)` di `schema/profile.ts`.

### Architecture Decisions

- **Offset + limit berbasis halaman**, bukan cursor. Skala data kecil (CV & ledger per user), UI berbentuk daftar dengan navigasi halaman, dan hook SWR existing sudah key-based sehingga tiap halaman otomatis punya cache sendiri.
- **Tanpa query `COUNT`.** Ambil `limit + 1` baris; kalau dapat lebih dari `limit`, buang kelebihan & set `hasNext: true`. Alasan: satu round-trip DB saja, dan mock chain di route spec tetap satu `select()` (kalau pakai `COUNT`, semua spec harus dimock dua kali).
- **Kontrak query seragam**: `?page=1&limit=10`.
  - `limit`: integer 1..30, **default 10** (memenuhi syarat "must have limit" — server tidak pernah mengembalikan seluruh tabel).
  - `page`: integer 1..`MAX_PAGE` (10_000), **default 1**.
  - Keduanya lewat `queryInt` — `z.preprocess` yang hanya menerima string digit murni (`/^\d+$/`, di-trim) lalu di-`Number()`, bukan `z.coerce.number()`. `coerce` menerima `'0x10'`, `'1e2'`, `''`, dan `true` sebagai angka; guard regex menolaknya 400 (lihat `schema/pagination.spec.ts`).
- **Urutan deterministik** `created_at DESC, id DESC`. Tiebreak `id` menyelesaikan risiko "order tak stabil" yang sudah tercatat di Phase 8 — tanpa itu, pagination offset bisa menampilkan baris duplikat/hilang.
- **Envelope koleksi tetap kompatibel.** `data.cvs` / `data.history` tidak berubah; pagination masuk ke `meta.pagination`. Dashboard yang memakai `useCvList({ limit: 3 })` tidak perlu berubah.
- **Navigasi UI: Prev/Next + indikator halaman**, bukan "Muat lebih banyak". Tanpa akumulasi state manual dan tanpa `useSWRInfinite`, sehingga mode fixed-limit dashboard tetap satu jalur kode. (Alternatif load-more dicatat di Open Questions.)
- **Backward compatible**: `?limit=3` tanpa `page` tetap valid → `page` default 1. `useCvList` hanya menambahkan `page` ke key kalau dipanggil, jadi assertion URL existing di `hooks/use-cv-list.spec.tsx` tetap lulus.

### Dependency Graph

```
schema/pagination.ts  (query schema + meta builder)
        │
        ├── utils/api-response.ts  (paginatedCollectionResponse)
        │
        ├── app/api/cv/route.ts ──────────► hooks/use-cv-list.tsx ──► app/dashboard/cv/page.tsx
        │
        └── app/api/credit/history/route.ts ► hooks/use-credit.tsx ──► app/dashboard/billing/page.tsx
                                                                        │
                                                        app/dashboard/page.tsx (fixed limit 3, tidak berubah)
```

`GET /api/cv` sudah memakai `paginationQuerySchema` (validasi + default `limit`) sejak Task 38; sisa pekerjaan Task 40 hanya `offset` + probe `limit+1` + `meta.pagination`. Tidak ada lagi schema query khusus CV — satu kontrak untuk semua endpoint koleksi.

### Kontrak final

```jsonc
// GET /api/cv?page=2&limit=10
{
  "success": true,
  "data": {
    "cvs": [/* max 10 baris */],
  },
  "meta": {
    "timestamp": "...",
    "pagination": { "page": 2, "limit": 10, "hasNext": true },
  },
}
```

Error tidak berubah: `?limit=0`, `?limit=31`, `?page=0`, `?page=abc` → `400 VALIDATION_ERROR` + `details.fieldErrors`.

### Task List

- [x] **Task 38**: Kontrak pagination bersama — `schema/pagination.ts` + spec + re-export
  - Acceptance: `paginationQuerySchema` default `{ page: 1, limit: 10 }`; `?limit=3` → `3`; `limit=0` / `limit=31` / `page=0` / `limit=abc` ditolak; `page` di luar safe integer ditolak; `buildPaginationMeta({ rows, page, limit })` membuang baris ke-`limit+1` dan set `hasNext`; `rows.length <= limit` → `hasNext: false`; `rows.length === 0` → `hasNext: false` dan data kosong
  - Verify: `pnpm test -- schema/pagination.spec.ts`; `npx tsc --noEmit`
  - Files: `schema/pagination.ts`, `schema/pagination.spec.ts`, `schema/index.ts`
  - Catatan: barrel hanya me-re-export schema + builder + tipe; konstanta default tidak masuk namespace `~/schema`. `schema/cv.ts` tidak lagi punya schema query sendiri — `app/api/cv/route.ts` memakai `paginationQuerySchema` langsung.
  - Scope: S. Dependencies: none

- [x] **Task 39**: Helper respons paginated — `utils/api-response.ts` + spec baru
  - Acceptance: `paginatedCollectionResponse('cvs', rows, meta)` menghasilkan `data.cvs` + `meta.pagination` dengan shape Task 38; `collectionResponse` existing tidak berubah perilakunya; `meta.timestamp` tetap ada
  - Verify: `pnpm test -- utils/api-response.spec.ts`
  - Files: `utils/api-response.ts`, `utils/api-response.spec.ts`
  - Scope: S. Dependencies: Task 38

- [x] **Task 40**: `GET /api/cv` paginated end-to-end (offset + probe + meta)
  - Acceptance: tanpa param → `limit` 10 default, `page` 1, `meta.pagination.hasNext` akurat; `?limit=3` → maks 3 baris; `?page=2&limit=10` → `offset` 10; urut `createdAt DESC, id DESC`; `limit+1` probe dibuang dari `data.cvs`; tanpa sesi → 401; param invalid → 400 dan `db.select` tidak dipanggil; hanya CV milik user
  - Verify: `pnpm test -- app/api/cv/route.spec.ts`; `curl 'localhost:3000/api/cv?page=2&limit=5'` → 200
  - Files: `app/api/cv/route.ts`, `app/api/cv/route.spec.ts`
  - Scope: M. Dependencies: Task 38, 39

- [x] **Task 41**: `useCvList` — state halaman + meta (`hasNext`, `goToPage`)
  - Acceptance: `useCvList()` tetap fetch `/api/cv`; `useCvList({ limit: 3 })` tetap fetch `/api/cv?limit=3` (assertion existing lulus); `useCvList({ limit: 10, initialPage: 2 })` → `/api/cv?limit=10&page=2`; expose `page`, `hasNext`, `goToPage`; `hasNext` default `false` saat data belum ada; `updateStatus` optimistic tetap jalan dan tidak menurunkan halaman saat revalidate
  - Verify: `pnpm test -- hooks/use-cv-list.spec.tsx`
  - Files: `hooks/use-cv-list.tsx`, `hooks/use-cv-list.spec.tsx`
  - Scope: M. Dependencies: Task 40

- [x] **Task 42**: CV list page — kontrol Prev/Next + indikator halaman
  - Acceptance: tombol "Sebelumnya" disabled saat `page === 1`; tombol "Berikutnya" disabled saat `!hasNext`; klik → `goToPage` terpanggil dengan halaman benar; dropdown status + badge + download link per row tetap; loading/empty/error state tetap; target tombol ≥44px dan punya accessible name
  - Verify: `pnpm test -- app/dashboard/cv/page.spec.tsx`; manual: buat >10 CV → navigasi halaman 1↔2, baris tidak duplikat
  - Files: `app/dashboard/cv/page.tsx`, `app/dashboard/cv/page.spec.tsx`
  - Scope: M. Dependencies: Task 41
  - Catatan: `size="default"` cuma 40px (`h-10`), jadi tombol dapat `min-h-11` (44px, `--spacing: .25rem`) — `min-height` menang atas `height`. Kontrol dibungkus `<nav aria-label="Navigasi halaman CV">` + indikator `aria-live="polite"`. Kontrol disembunyikan saat halaman 1 kosong supaya tidak ada tombol mati (C-2); halaman >1 yang kosong tetap menampilkan kontrol dengan copy "Halaman ini kosong." (mitigasi risiko Phase 11).

### Checkpoint H: CV list paginated

- [x] `GET /api/cv` default limit 10, `hasNext` akurat, urutan stabil, 400/401 sesuai kontrak
- [x] Dashboard `{ limit: 3 }` tetap menampilkan 3 CV terbaru tanpa perubahan perilaku
- [x] Navigasi halaman CV list jalan; `pnpm test -- app/api/cv/route.spec.ts hooks/use-cv-list.spec.tsx app/dashboard/cv/page.spec.tsx app/dashboard/page.spec.tsx` hijau
- [ ] Review manusia sebelum lanjut ke Phase berikutnya

- [x] **Task 43**: `GET /api/credit/history` paginated (kontrak server)
  - Acceptance: tanpa param → maks 10 baris + `meta.pagination`; `?page=2&limit=5` → `offset` 5; urut `createdAt DESC, id DESC`; tanpa sesi → 401; param invalid → 400; **kalkulasi balance di `/api/credit` tidak terpengaruh** (balance tetap `SUM` seluruh ledger, bukan hasil halaman)
  - Verify: `pnpm test -- app/api/credit/history/route.spec.ts app/api/credit/route.spec.ts`
  - Files: `app/api/credit/history/route.ts`, `app/api/credit/history/route.spec.ts`
  - Scope: M. Dependencies: Task 38, 39
  - Catatan: pola route kini identik dengan `GET /api/cv` — `paginationQuerySchema` → probe `limit + 1` → `buildPaginationMeta` → `paginatedCollectionResponse`. `/api/credit` tidak disentuh, jadi balance tetap `SUM` seluruh ledger (spec-nya tetap hijau).

- [x] **Task 44**: `useCreditHistory` — parameter halaman + meta
  - Acceptance: `useCreditHistory()` tetap fetch `/api/credit/history`; `useCreditHistory({ initialPage: 2, limit: 10 })` → `/api/credit/history?limit=10&page=2`; expose `page`, `hasNext`, `goToPage`; error → `history: []` dan `hasNext: false`
  - Verify: `pnpm test -- hooks/use-credit.spec.tsx`
  - Files: `hooks/use-credit.tsx`, `hooks/use-credit.spec.tsx`
  - Scope: S. Dependencies: Task 43
  - Catatan: bentuknya disamakan dengan `useCvList` — filter `initialPage` (bukan `page`), `page=1` dihilangkan dari key, dan `swrEnvelopeFetcher` dipakai agar `meta.pagination` ikut terbaca. Ditambah `refreshFirstPage()` untuk reset + revalidasi halaman 1, karena bound `mutate` hanya menyasar halaman yang sedang tampil.

- [x] **Task 45**: Billing page — kontrol halaman histori
  - Acceptance: Prev/Next pada kartu Histori; disabled sesuai `page`/`hasNext`; setelah topup sukses (`mutate()` + `mutateHistory()`) halaman kembali ke 1 dan entri baru tampil; `credit-balance` tetap `SUM` penuh; empty state tetap
  - Verify: `pnpm test -- app/dashboard/billing/page.spec.tsx`; manual topup sandbox → histori halaman 1 memuat entri baru
  - Files: `app/dashboard/billing/page.tsx`, `app/dashboard/billing/page.spec.tsx`
  - Scope: M. Dependencies: Task 44
  - Catatan: kontrol nav memakai komponen bersama `PaginationControls` (diekstrak dari halaman CV list) — spec lama halaman CV tetap hijau tanpa perubahan, jadi ekstraksinya terbukti tidak mengubah perilaku.

- [ ] **Task 46**: Sweep akhir + dokumentasi scope
  - Acceptance: semua endpoint koleksi dipastikan punya default limit; endpoint resource tunggal & biner diverifikasi tidak mengembalikan array tak terbatas; tabel audit di `plan.md` diperbarui jadi status akhir; `useCvList({ limit: 3 })` dashboard tetap hijau
  - Verify: `pnpm test`; `pnpm lint`; `pnpm format:check`; `pnpm build`
  - Files: `.docs/plan.md`, `.docs/todo.md`
  - Scope: S. Dependencies: Task 42, 45

### Checkpoint I: Complete

- [x] Semua endpoint koleksi punya `limit` (default 10, maks 30) + `page`, dengan `meta.pagination.hasNext`
- [x] Tidak ada endpoint yang bisa mengembalikan koleksi unbounded
- [x] `pnpm test` (520/520), `pnpm lint`, `pnpm format:check`, `pnpm build` hijau
- [ ] Review manusia + approval sebelum implementasi

### Review follow-up (code review Task 43, 2026-09-16)

Tiga temuan ditutup dalam changeset yang sama, bukan ditunda:

| #         | Temuan                                                                                                          | Perbaikan                                                                                                              |
| --------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| F1 (Imp.) | Histori terpotong 10 baris tanpa kontrol halaman setelah Task 43 mendarat sendirian                             | Task 44 + 45 dikerjakan sekaligus: `useCreditHistory` expose `page`/`hasNext`/`goToPage`, billing page dapat Prev/Next |
| F2 (Opt.) | Blok parse+validasi+offset pagination terduplikasi di `app/api/cv/route.ts` & `app/api/credit/history/route.ts` | Diekstrak ke `utils/pagination.ts` (`parsePaginationQuery`), dipakai kedua route                                       |
| F3 (Opt.) | `collectionResponse` di `utils/api-response.ts` jadi dead code (tanpa pemanggil produksi)                       | Dihapus, bersama test regresinya                                                                                       |

Konsekuensi tambahan: markup nav Prev/Next yang tadinya inline di halaman CV list diekstrak ke `components/common/pagination-controls.tsx`, karena sekarang dipakai dua halaman. Spec halaman CV lama tidak diubah dan tetap hijau, jadi ekstraksinya terbukti tidak mengubah perilaku.

### Review follow-up (code review branch `feat/pagination-limit` vs `master`, 2026-09-16)

Lima temuan ditutup dalam changeset yang sama:

| #         | Temuan                                                                                                                                 | Perbaikan                                                                                                                                                             |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1 (Req.) | Trigger tooltip di `download-pdf-button.tsx` tanpa accessible name (`aria-hidden` + tanpa teks) dan `aria-readonly` di `role="button"` | `aria-label="Info download PDF"` + buang `aria-readonly` + copy tooltip ke Bahasa Indonesia; ditambah `download-pdf-button.spec.tsx` (sebelumnya file ini tanpa spec) |
| R2 (Req.) | `buildKey`/`buildHistoryKey`, `Filter`/`HistoryFilter`, guard `goToPage`, dan baca `hasNext` terduplikasi di dua hook                  | Diekstrak ke `utils/collection-page.ts` (`buildCollectionKey`, `CollectionFilter`, `readPageMeta`) + spec                                                             |
| R3 (Opt.) | Label halaman bisa tidak cocok dengan baris yang tampil (state `page` sudah maju, baris masih halaman lama karena `keepPreviousData`)  | `readPageMeta` mengambil `page` dari `meta.pagination` server, jadi label dan baris selalu satu sumber                                                                |
| R4 (Opt.) | `isEmpty`/`isOutOfRange`/`showPagination` + copy `'Halaman ini kosong.'` disalin verbatim di dua halaman                               | `resolvePageState(count, page)` + `OUT_OF_RANGE_MESSAGE` di `utils/collection-page.ts`                                                                                |
| R5 (Opt.) | Commit `72ea630` mencampur perbaikan Task 20b (badge credit) dengan perubahan UI download/tooltip                                      | Tidak dipecah — sudah ter-commit di branch; dicatat di sini sebagai catatan scope                                                                                     |

Catatan teknis R2: `utils/pagination.ts` **tidak** bisa dipakai ulang untuk helper client — ia mengimpor `utils/api-response.ts` → `next/server`, jadi menariknya ke hook akan menyeret kode server ke bundle client. Karena itu helper client tinggal di modul terpisah dan hanya mengimpor _type_ (`schema/envelope.ts`), yang hilang saat kompilasi.

Konsekuensi R1: label `"Info download PDF"` membuat query lama `getByRole('button', { name: /download/i })` di `app/dashboard/cv/[id]/page.spec.tsx` jadi ambigu (dua match). Assertion dipersempit ke `/^download$/i` — regex longgar itu memang sudah rapuh, bukan test yang rusak karena regresi.

### Risks and Mitigations (Phase 11)

| Risk                                                  | Impact                              | Mitigation                                                                                                                        |
| ----------------------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Offset drift saat ada insert bersamaan                | Baris duplikat/hilang antar halaman | Tiebreak `id DESC` + dataset per user kecil; cursor ditunda (Open Questions)                                                      |
| `limit+1` probe bikin spec route lama gagal mock      | CI merah                            | Task 40/43 memperbarui mock chain `orderBy → limit → offset` sekaligus                                                            |
| Default limit 10 memotong data tanpa user sadar       | CV "hilang" dari list               | `hasNext: true` → tombol "Berikutnya" aktif + indikator halaman                                                                   |
| Halaman di luar range (`?page=99`)                    | Tabel kosong membingungkan          | Kembalikan `data: []` + `hasNext: false`; UI tampilkan "Halaman ini kosong"                                                       |
| `limit` maks turun 50 → 30                            | Client lama kirim `?limit=40` → 400 | Belum ada consumer eksternal (pra-launch); in-repo hanya `limit: 3`                                                               |
| `page` besar bikin offset melewati batas aman integer | 500, bukan halaman kosong           | Batas `MAX_PAGE = 10_000` di kontrak (`MAX_PAGE * MAX_LIMIT` jauh di bawah `Number.MAX_SAFE_INTEGER`) → `?page=10001` ditolak 400 |

### Open Questions (Phase 11)

- Cursor/keyset (`?cursor=<createdAt:id>`) sebagai pengganti offset — perlu sekarang atau tunda sampai data besar?
- Perlu `meta.pagination.total` (butuh query `COUNT` terpisah) untuk indikator "Halaman 2 dari 7"?
- UX "Muat lebih banyak" (append, pakai `useSWRInfinite`) vs Prev/Next halaman — mana yang lebih cocok untuk daftar CV?
- Ukuran halaman per layar berbeda (CV list vs histori) atau seragam `limit=10`? — saat ini seragam 10.
- Apakah filter status CV (`?status=applied`) masuk backlog yang sama?
- `GET /api/credit` membaca **seluruh** ledger user lalu menjumlahkannya di JS. Payload-nya tetap skalar (`data.balance`), jadi tidak melanggar kontrak "tidak ada koleksi unbounded", tapi read-nya O(ledger). Pindahkan ke agregat SQL (`SUM(delta)`) kalau ledger mulai panjang.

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
