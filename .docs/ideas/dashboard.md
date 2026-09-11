# Dashboard Generate-First

## Problem Statement

How Might We membantu pencari kerja mencapai generate CV tailored pertama mereka dalam hitungan menit setelah sign-in, tanpa tersesat di antara profil / CV / billing?

## Recommended Direction

Generate-first command center. Dashboard adalah halaman aksi, bukan halaman laporan.

Satu CTA dominan: "Buat CV tailored" (`/dashboard/cv/new`). Sekunder: 3 CV terbaru dengan status badge (reuse pola `CvListPage`), credit balance inline, dan satu peringatan profil inline (bukan section terpisah). Tanpa chart, tanpa feed, tanpa checklist multi-langkah.

Logika: setiap elemen yang tidak mendorong generate dihapus. User dengan 0 CV melihat empty state dengan CTA tunggal — bukan statistik kosong yang membuat minder. User dengan credit 0 tetap melihat CTA generate; klik mengarah ke billing, bukan dead-end.

Komposisi hook existing: `useProfile` (peringatan profil), `useCvList` (3 CV terbaru), `useCredit` (balance inline). Tanpa API baru, tanpa migrasi DB. UI mengikuti `DESIGN.md`: `Card` 16px radius, `Badge` variant konsisten dengan halaman CV, pill button untuk CTA, Sky Blue hanya untuk CTA utama, `max-w-6xl`.

## Key Assumptions to Validate

- [ ] Mengurangi pilihan di dashboard menaikkan generate rate — ukur CTR CTA "Buat CV tailored" vs baseline setelah rilis
- [ ] Peringatan profil inline cukup untuk mendorong kelengkapan profil sebelum generate — ukur % generate dengan profil lengkap
- [ ] Tampilan credit balance memicu topup, bukan drop-off — ukur topup conversion dari dashboard vs halaman billing
- [ ] Daftar 3 CV terbaru memicu regen / CV baru — ukur regen rate dari dashboard

## MVP Scope

In:

- CTA utama "Buat CV tailored" → `/dashboard/cv/new` (pill button, Sky Blue)
- 3 CV terbaru: `jobTitle`, `company`, status `Badge` (variant sama dengan `CvListPage`), link download PDF
- Credit balance inline + link ke billing
- Peringatan profil inline satu baris (mis. "Lengkapi profil untuk hasil generate lebih baik") → `/dashboard/profile`
- Empty state 0 CV: CTA tunggal + copy motivasi, tanpa statistik
- Loading skeleton, error state per section
- Test: `app/dashboard/page.spec.tsx` (render CTA, recent CVs, balance, empty state, loading, error)

Out:

- Checklist multi-langkah, pipeline tracker, chart, filter status, notifikasi

## Not Doing (and Why)

- Checklist funnel — terasa seperti PR untuk user baru; berguna untuk onboarding panjang, bukan MVP konversi
- Pipeline tracker (draft/applied/interview counts) — memotivasi returning user, tapi menyedihkan untuk user 0-1 CV; bertentangan dengan tujuan generate rate
- Redirect otomatis ke `/dashboard/cv` — kehilangan home untuk credit + CTA topup; paling murah tapi menyia-nyiakan peluang konversi
- Next-best-action card dinamis — copy dan rules rawan terasa bossy; logika sederhana sekarang, kompleks saat scale
- Chart / analytics — user tunggal pencari kerja, bukan recruiter; data belum cukup untuk insight bermakna
- API baru / agregasi server-side — komposisi 3 hook client-side cukup; hindari endpoint baru sebelum ada bukti kebutuhan

## Open Questions

- Copy CTA dan empty state: bahasa apa yang paling mendorong generate? (ID formal vs casual)
- Apakah 3 CV terbaru cukup, atau perlu 5? (validasi via scroll depth / klik)
- Urutan section: CTA di atas atau credit balance di atas? (A/B test pasca-MVP)
