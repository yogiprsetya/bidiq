# Implementation Plan: Personalisasi CV (`bidiq`)

## Overview

Membangun MVP `bidiq` sesuai SPEC.md. Lima modul: `identity` (sudah ada parsial), `profile`, `cv`, `billing`, `cv-list`. Slice vertikal per modul: schema → API route → hook → UI → verifikasi.

## Phase 12: Onboarding — Jalur Cepat ke Profil Pertama (`.docs/ideas/jalur-cepat-profil-pertama.md`)

> Modul `onboarding` dari SPEC.md. Membantu user baru tanpa profil untuk segera memiliki profil pertama yang berguna setelah registrasi/login, dengan 3 opsi: Unggah CV (AI extraction), Isi Manual, atau Lewati Dulu.

### Task List (Phase 12)

- [ ] **Task 47**: Helper kelengkapan profil ramah fresh graduate & hook status onboarding
  - Evaluasi status profil di helper client: `isProfileComplete` (fullName + salah satu dari pengalaman, pendidikan, atau skill), `isProfileEmpty`.
  - Pastikan fresh graduate dengan pendidikan/skill tidak keliru dianggap incomplete jika sudah ada data.
  - Verify: `pnpm test -- hooks/use-profile.spec.tsx`
  - Files: `hooks/use-profile.tsx`, `hooks/use-profile.spec.tsx`, `schema/profile.ts`
  - Scope: S. Dependencies: none

- [x] **Task 48**: Halaman Onboarding `/dashboard/onboarding` (3 opsi tindakan)
  - Tampilkan 3 card opsi: Unggah CV (jalur cepat AI), Isi Manual (form esensial), Lewati Dulu (link/button ke `/dashboard`).
  - Guard redirect: jika profil user sudah ada / lengkap, redirect otomatis ke `/dashboard`.
  - Styling mengikuti `DESIGN.md`: Card radius 16px, pill buttons, Sky Blue highlight pada opsi unggah CV, responsive $\ge 360$px.
  - Verify: `pnpm test -- app/dashboard/onboarding/page.spec.tsx`
  - Files: `app/dashboard/onboarding/page.tsx`, `app/dashboard/onboarding/page.spec.tsx`
  - Scope: M. Dependencies: Task 47

- [x] **Task 49**: Integrasi flow Upload CV ke Onboarding (`app/dashboard/profile/upload/page.tsx`)
  - Pastikan flow upload & parse CV (`POST /api/profile/parse`) menyediakan preview & review form yang jelas sebelum simpan.
  - Pasca-simpan berhasil: redirect langsung ke `/dashboard` dengan feedback status tersimpan.
  - Sediakan tombol "Kembali ke pilihan onboarding" atau "Batal" yang jelas.
  - Verify: `pnpm test -- app/dashboard/profile/upload/page.spec.tsx`
  - Files: `app/dashboard/profile/upload/page.tsx`, `app/dashboard/profile/upload/page.spec.tsx`
  - Scope: S. Dependencies: Task 48

- [x] **Task 50**: Integrasi Dashboard Prompt & Navigasi
  - Update banner profil di `/dashboard` agar link mengarah ke opsi onboarding atau profil dengan copy yang ramah fresh graduate.
  - Sediakan entry point yang jelas bagi user yang sebelumnya memilih "Lewati Dulu".
  - Verify: `pnpm test -- app/dashboard/page.spec.tsx`
  - Files: `app/dashboard/page.tsx`, `app/dashboard/page.spec.tsx`
  - Scope: S. Dependencies: Task 48, 49

- [x] **Task 51**: Verifikasi & Boundary Sweep Phase 12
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

## Phase 13: Profile Redirect Guard — Redirect User Tanpa Profil di DB ke Onboarding

> Modul `profile-redirect` dari SPEC.md. Otomatis mengarahkan user yang belum memiliki record profil (`profile === null`) ke `/dashboard/onboarding` saat membuka dashboard / rute kerja, dengan pengecualian untuk rute pembuatan profil agar tidak terjadi loop.

### Task List (Phase 13)

- [x] **Task 52: Buat Client-side Profile Guard Component & Test**
  - Implementasi komponen guard atau hook evaluator yang memeriksa apakah profile `null` setelah loading selesai.
  - Whitelist rute aman: `/dashboard/onboarding`, `/dashboard/profile`, `/dashboard/profile/upload`.
  - Trigger `router.replace('/dashboard/onboarding')` jika `!isLoading && profile === null` dan pathname bukan salah satu whitelist.
  - Verify: `pnpm test -- components/guard/profile-guard.spec.tsx`
  - Files: `components/guard/profile-guard.tsx`, `components/guard/profile-guard.spec.tsx`
  - Scope: S. Dependencies: none

- [x] **Task 53: Integrasikan Profile Guard ke Client Area / Dashboard Layout & Test Dashboard Flow**
  - Pasang guard pada layout dashboard (`app/dashboard/layout.tsx`) atau bungkus konten utama dashboard.
  - Pastikan halaman onboarding dan dashboard page berjalan mulus dengan navigasi terintegrasi.
  - Verify: `pnpm test -- app/dashboard/layout.spec.tsx app/dashboard/page.spec.tsx`
  - Files: `app/dashboard/layout.tsx`, `app/dashboard/layout.spec.tsx`, `app/dashboard/page.tsx`, `app/dashboard/page.spec.tsx`
  - Scope: S. Dependencies: Task 52

- [x] **Task 54: Verifikasi Kualitas & Boundary Check Phase 13**
  - Verifikasi: tidak ada redirect loop, tidak ada flash redirect saat loading, rute whitelist tidak terblokir.
  - Jalankan linting, format check, full test suite, dan build.
  - Verify: `pnpm lint && pnpm format:check && pnpm test && pnpm build`
  - Files: `.docs/plan.md`, `.docs/todo.md`
  - Scope: S. Dependencies: Task 52-53

### Checkpoint M: Profile Redirect Complete

- [x] User terautentikasi tanpa profile di DB langsung diarahkan ke `/dashboard/onboarding` saat mengunjungi `/dashboard`
- [x] User dengan profile di DB tetap dapat mengakses `/dashboard` tanpa redirect
- [x] Rute onboarding (`/dashboard/onboarding`), profile edit (`/dashboard/profile`), dan upload (`/dashboard/profile/upload`) dapat diakses tanpa infinite loop
- [x] Full test suite (`pnpm test`), lint (`pnpm lint`), format (`pnpm format:check`), build (`pnpm build`) lulus 100%

### Risks and Mitigations (Phase 13)

| Risk                                                     | Impact                   | Mitigation                                                                                                                                                 |
| -------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Infinite redirect loop pada halaman onboarding / profile | Halaman crash / freeze   | Evaluasi pathname saat ini terhadap whitelist (`/dashboard/onboarding`, `/dashboard/profile`, `/dashboard/profile/upload`) sebelum memicu `router.replace` |
| Flash redirect / glitch sebelum profile dimuat dari DB   | UX buruk / kedipan layar | Guard hanya mengevaluasi kondisi redirect ketika `isLoading === false`                                                                                     |
| User yang sudah isi profil ter-redirect ulang            | Navigasi rusak           | Hanya redirect jika `profile === null` (belum ada record DB sama sekali), bukan berbasis form kelengkapan                                                  |

## Phase 14: Profile Links — Heading Links di Profil + CV Preview

> Modul `profile-links` dari SPEC.md. Mengganti `contact.links: string[]` (max 2) dengan `{ link, label }[]` (max 3), menambah input di profile form, dan merender di CV preview/print/PDF. Tanpa DDL migration (kolom `contact` sudah jsonb); data lama dinormalisasi saat baca.

### Dependency Graph

```
Task 55 (tipe + normalizer + Zod)
   ├── Task 56 (consumer server: sanitize, parse-cv, prompt, PDF, hook)
   ├── Task 57 (profile form UI)
   └── Task 58 (CV preview)
            └── Task 59 (verifikasi)
```

Task 56, 57, 58 independen satu sama lain setelah Task 55.

### Task List (Phase 14)

- [x] **Task 55: Tipe `ProfileLink`, normalizer legacy, dan Zod schema**
  - `ProfileContact.links?: ProfileLink[]` di `db/schema.ts` (tipe saja, tanpa migration).
  - `utils/profile-links.ts`: `normalizeLinks(value: unknown): ProfileLink[]` — string → `{ link, label: hostname }`, objek valid dipertahankan, entri invalid/non-http(s) dibuang, dipotong ke 3.
  - `profileLinkSchema` + `links: z.preprocess(normalizeLinks, z.array(profileLinkSchema).max(3))` di `schema/profile.ts`.
  - Acceptance: >3 ditolak pada input objek (via schema langsung); label kosong ditolak; `javascript:`/`data:` ditolak; legacy `string[]` terbaca sebagai objek.
  - Verify: `pnpm vitest run schema/profile.spec.ts utils/profile-links.spec.ts`
  - Files: `db/schema.ts`, `schema/profile.ts`, `schema/profile.spec.ts`, `utils/profile-links.ts`, `utils/profile-links.spec.ts`
  - Scope: S. Dependencies: none

- [x] **Task 56: Konsumen server-side dan hook**
  - `utils/llm/profile-sanitize.ts`: `cleanHttpLinks` → pakai `normalizeLinks`.
  - `utils/llm/parse-cv.ts`: prompt schema `links?: [{ link, label }]` (max 3, LinkedIn → GitHub → web), normalisasi hasil LLM via `normalizeLinks`.
  - `utils/llm/generate-cv-prompt.ts`: `formatContact` memuat `label: url`.
  - `app/api/cv/[id]/pdf/route.ts`: tipe `links` baru; render `label` (fallback `displayLink`) di contact line.
  - `hooks/use-profile.tsx`: cek kelengkapan kontak tetap benar untuk shape baru.
  - Acceptance: tidak ada pemakaian `links` sebagai `string[]` tersisa; `pnpm tsc --noEmit` bersih.
  - Verify: `pnpm vitest run utils/llm hooks/use-profile.spec.tsx "app/api/cv" app/api/profile`
  - Files: `utils/llm/profile-sanitize.ts(+spec)`, `utils/llm/parse-cv.ts(+spec)`, `utils/llm/generate-cv-prompt.ts(+spec)`, `app/api/cv/[id]/pdf/route.ts(+spec)`, `hooks/use-profile.tsx(+spec)`
  - Scope: M (>5 file; pecah jadi 56a sanitize+parse-cv dan 56b prompt+PDF+hook jika perlu). Dependencies: Task 55

- [x] **Task 57: Input links di profile form**
  - Ganti state `links: string` (comma-joined) dengan field array `{ link, label }`; tombol tambah (disembunyikan di 3) dan hapus; legacy `string[]` di-load lewat `normalizeLinks`.
  - Acceptance: user dapat menambah/menghapus link di `/dashboard/profile`; payload `PUT /api/profile` berisi `{ link, label }[]`.
  - Verify: `pnpm vitest run components/common/profile-form.spec.tsx`
  - Files: `components/common/profile-form.tsx`, `components/common/profile-form.spec.tsx`
  - Scope: S. Dependencies: Task 55

- [x] **Task 58: Render heading links di CV preview**
  - Edit mode: input label+link per entri (max 3) menggantikan input string saat ini; print mode: anchor `<a target="_blank" rel="noopener noreferrer">` berlabel dalam baris `cv-contact-print`.
  - Tidak merender container jika `links` kosong/undefined.
  - Verify: `pnpm vitest run components/common/cv-preview.spec.tsx`
  - Files: `components/common/cv-preview.tsx`, `components/common/cv-preview.spec.tsx`
  - Scope: S. Dependencies: Task 55

- [ ] **Task 59: Verifikasi kualitas Phase 14**
  - Cek manual: tambah 3 link di `/dashboard/profile`, buka CV preview + print, unduh PDF; profil legacy tetap terbaca.
  - Verify: `pnpm lint && pnpm format:check && pnpm test && pnpm build`
  - Files: `.docs/plan.md`, `.docs/todo.md`
  - Scope: S. Dependencies: Task 56-58

### Checkpoint N: Profile Links Complete

- [ ] User bisa menambah/mengubah/menghapus hingga 3 link `{ link, label }` di `/dashboard/profile`
- [ ] Link tampil di CV preview, print, dan PDF jika ada; tidak ada elemen kosong jika tidak ada
- [ ] Profil lama dengan `links: string[]` tetap terbaca dan tersimpan ulang dalam format baru
- [x] Prompt generate CV dan parser upload memakai shape baru
- [x] `pnpm test`, `pnpm lint`, `pnpm format:check`, `pnpm build` lulus

### Risks and Mitigations (Phase 14)

| Risk                                                           | Impact                   | Mitigation                                                                                    |
| -------------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------- |
| Row lama `links: string[]` rusak saat dibaca konsumen          | Crash / link hilang      | Satu `normalizeLinks` dipakai semua konsumen (schema, sanitize, PDF, form); tanpa cast manual |
| Konsumen yang terlewat masih menganggap `links` sebagai string | Render `[object Object]` | Perubahan tipe di Task 55 membuat `tsc` gagal di konsumen; Task 56 menutup semuanya           |
| Output LLM parser berupa string atau >3 entri                  | Validasi `PUT` gagal     | Normalisasi + potong ke 3 di `parse-cv.ts` sebelum sampai ke review form                      |
| URL berbahaya (`javascript:`)                                  | XSS lewat anchor         | Hanya `http(s)` di normalizer dan Zod; `rel="noopener noreferrer"`                            |
