# Personalisasi CV

## Problem Statement

How Might We membantu pencari kerja menghasilkan CV yang tailored per lowongan tanpa menulis ulang dari nol, dengan biaya generate yang menjaga margin tetap sehat?

## Recommended Direction

Arah A + E: Tailoring-first dengan profil ramping, plus edit inline pasca-generate.

Profil hanya menyimpan field esensial (pengalaman, skill, pendidikan) agar prompt pendek dan biaya token rendah. Generate fokus pada rewrite bullet point dan ringkasan agar match job requirement (judul, company, link, requirement). Setelah generate, user dapat mengedit teks secara inline sebelum download PDF on-the-fly, sehingga kebutuhan regen berkurang dan margin membaik.

Job-scoring (match score + gap analysis) ditunda ke iterasi berikutnya setelah data konversi topup tersedia.

## Key Assumptions to Validate

- [ ] 1x generate LLM < Rp4.167 (Rp25rb / 6 credit) — uji dengan prompt profil ramping di provider OpenAI-compatible
- [ ] User mau mengisi profil ramping vs profil kaya — uji via onboarding, ukur completion rate
- [ ] Edit inline mengurangi regen rate — ukur regen per user sebelum/sesudah fitur edit

## MVP Scope

In:

- Profil tunggal: upload CV di-parse LLM + form CRUD (react-hook-form + Zod)
- Create CV: judul job, company, link terkait, job requirement
- Generate teks LLM-ready, debit 1 credit per generate (regen kena lagi)
- Download PDF on-the-fly, gratis, tanpa simpan file
- Daftar CV + download ulang gratis, berbetuk list dan terdapat action area untuk mengubah status (applied, interview, reject, ghosting)
- Topup credit via doitpay/sumopod sandbox (QRIS/VA/E-wallet), IDR
- Auth Google via NextAuth.js v4, Postgres + Drizzle, deploy VPS

Out:

- Ubah status lamaran, multi-currency, offline penuh

## Not Doing (and Why)

- Ubah status (terkirim, ghosting, interview, reject) — di luar scope yang disepakati
- Job-scoring / match score — butuh 2x LLM call, menekan margin; tunda hingga unit economics valid
- Template library luas — diferensiasi lemah, kompetitor sudah banyak; fokus ke tailoring
- Profil kaya + pilihan tone — token mahal, risiko margin negatif di harga Rp25rb/6
- Simpan PDF / info pembayaran — constraint eksplisit

## Open Questions

- Spesifikasi API sandbox doitpay/sumopod (create invoice, callback, metode QRIS/VA/E-wallet)?
- Batas token dan model OpenAI-compatible yang dipakai untuk parse vs generate?
- Template PDF ATS-friendly tunggal untuk MVP sudah cukup?
