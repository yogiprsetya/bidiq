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

- [ ] **Task 53: Integrasikan Profile Guard ke Client Area / Dashboard Layout & Test Dashboard Flow**
  - Pasang guard pada layout dashboard (`app/dashboard/layout.tsx`) atau bungkus konten utama dashboard.
  - Pastikan halaman onboarding dan dashboard page berjalan mulus dengan navigasi terintegrasi.
  - Verify: `pnpm test -- app/dashboard/layout.spec.tsx app/dashboard/page.spec.tsx`
  - Files: `app/dashboard/layout.tsx`, `app/dashboard/layout.spec.tsx`, `app/dashboard/page.tsx`, `app/dashboard/page.spec.tsx`
  - Scope: S. Dependencies: Task 52

- [ ] **Task 54: Verifikasi Kualitas & Boundary Check Phase 13**
  - Verifikasi: tidak ada redirect loop, tidak ada flash redirect saat loading, rute whitelist tidak terblokir.
  - Jalankan linting, format check, full test suite, dan build.
  - Verify: `pnpm lint && pnpm format:check && pnpm test && pnpm build`
  - Files: `.docs/plan.md`, `.docs/todo.md`
  - Scope: S. Dependencies: Task 52-53

### Checkpoint M: Profile Redirect Complete

- [ ] User terautentikasi tanpa profile di DB langsung diarahkan ke `/dashboard/onboarding` saat mengunjungi `/dashboard`
- [ ] User dengan profile di DB tetap dapat mengakses `/dashboard` tanpa redirect
- [ ] Rute onboarding (`/dashboard/onboarding`), profile edit (`/dashboard/profile`), dan upload (`/dashboard/profile/upload`) dapat diakses tanpa infinite loop
- [ ] Full test suite (`pnpm test`), lint (`pnpm lint`), format (`pnpm format:check`), build (`pnpm build`) lulus 100%

### Risks and Mitigations (Phase 13)

| Risk                                                     | Impact                   | Mitigation                                                                                                                                                 |
| -------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Infinite redirect loop pada halaman onboarding / profile | Halaman crash / freeze   | Evaluasi pathname saat ini terhadap whitelist (`/dashboard/onboarding`, `/dashboard/profile`, `/dashboard/profile/upload`) sebelum memicu `router.replace` |
| Flash redirect / glitch sebelum profile dimuat dari DB   | UX buruk / kedipan layar | Guard hanya mengevaluasi kondisi redirect ketika `isLoading === false`                                                                                     |
| User yang sudah isi profil ter-redirect ulang            | Navigasi rusak           | Hanya redirect jika `profile === null` (belum ada record DB sama sekali), bukan berbasis form kelengkapan                                                  |
