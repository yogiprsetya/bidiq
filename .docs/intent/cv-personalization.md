# Intent: Personalisasi CV

> Konfirmasi intent dari sesi interview-me. Tanggal: 2026-09-06.

## Outcome

MVP `bidiq` — aplikasi personalisasi CV untuk pencari kerja:

1. **Primary business flow**
   - User isi data diri (2 metode: upload CV di-parse LLM, atau isi form CRUD)
   - System simpan data user sebagai informasi profil tunggal
   - User create CV → masukkan judul job, company, link terkait, job requirement
   - System generate teks berbasis data LLM-ready
   - User download CV sebagai PDF (generate on-the-fly)
   - System debit credit saat generate teks

2. **Payment flow**
   - User topup paket credit
   - Pembayaran via gateway **doitpay/sumopod** (sandbox untuk testing) — QRIS/VA/E-wallet
   - System tambahkan credit sesuai paket terbayar

3. **Secondary business flow** (tanpa ubah status)
   - User melihat daftar CV job dari primary flow
   - Daftar CV berbetuk list dan terdapat action area untuk mengubah status (applied, interview, reject, ghosting)
   - Download ulang kapanpun, gratis

## User

Pencari kerja.

## Why now

Validasi MVP langsung di repo ini untuk menaikkan interview rate.

## Success

- Generate teks mendebit 1 credit (regen kena 1 credit lagi)
- PDF berhasil di-download
- Credit bertambah setelah pembayaran sukses
- Target akhir: interview rate naik

## Constraint

- 1 CV = 1 credit
- Paket mulai Rp25.000 untuk 6 credit
- Single currency: IDR (v1)
- Sistem tidak menyimpan file PDF (generate on-the-fly)
- Sistem tidak menyimpan informasi pembayaran
- Pembayaran "to-go" (QRIS, VA, e-wallet)
- Deploy target: VPS
- Offline strategy: dapat melihat data terbaru (cache)

## Tech stack

- LLM provider: OpenAI-compatible (OpenAI / Gemini)
- Framework: Next.js 16.3.4 (App Router)
- UI: React 19.2.8, TypeScript 5, Tailwind CSS 4
- Components: shadcn/ui dengan Base UI primitives (`@base-ui/react`)
- Icons: Remix Icon (`@remixicon/react`)
- Auth: Google OAuth via NextAuth.js v4
- Database: PostgreSQL + Drizzle ORM
- Validasi: Zod
- Form: react-hook-form + @hookform/resolvers/zod
- Test database: mocking json
- Package manager: pnpm 10.34.1

## Out of scope

- Ubah status lamaran (terkirim, ghosting, interview, reject)
- Multi-currency
- Offline penuh
