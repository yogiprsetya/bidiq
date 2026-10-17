# Spec: Personalisasi CV (`bidiq`)

> Capability map disetujui: `identity` → `profile` → `cv` → `billing` → `cv-list`.
> Spec ini mencakup keenam area inti untuk seluruh inisiatif. Spec per modul menyusul sesuai dependency order.

## Objective

Membangun MVP `bidiq` — aplikasi web personalisasi CV untuk pencari kerja. User mengisi profil (upload CV di-parse LLM atau form CRUD), membuat CV tailored per lowongan (judul job, company, link, requirement), sistem generate teks LLM-ready (debit 1 credit), user download PDF on-the-fly (gratis). Topup credit via doitpay/sumopod sandbox (QRIS), IDR.

**User stories:**

- Sebagai pencari kerja, saya ingin mengisi profil sekali dan menghasilkan banyak versi CV tailored.
- Sebagai pencari kerja, saya ingin generate CV yang match job requirement tanpa menulis ulang dari nol.
- Sebagai pencari kerja, saya ingin topup credit dengan QRIS dan langsung dapat credit setelah bayar.
- Sebagai pencari kerja, saya ingin track status lamaran per CV (applied, interview, reject, ghosting) langsung dari daftar CV.

> Nota: aturan teknik (stack, commands, struktur folder, code style, testing) ada di `CLAUDE.md` — tidak diduplikasi di sini.

## Business Rules

- **Always:**
  - Debit credit dalam transaksi yang sama dengan generate LLM.
  - Render PDF on-the-fly, jangan simpan file.
  - Jangan simpan informasi pembayaran.
- **Ask first:**
  - Perubahan harga paket credit.
- **Never:**
  - Simpan file PDF di storage.
  - Simpan informasi pembayaran (no VA, e-wallet account, dll).

## Success Criteria (testable)

- User dapat sign in dengan Google dan sesi bertahan.
- User dapat mengisi profil via form CRUD dan data tersimpan.
- User dapat upload CV (PDF/DOCX) dan sistem mem-parse dengan LLM ke field profil.
- User dapat membuat CV dengan input judul job, company, link, requirement.
- Generate CV mendebit 1 credit; jika credit < 1, generate ditolak.
- Hasil generate dapat di-edit inline sebelum download.
- Download PDF berhasil tanpa file tersimpan di server.
- Daftar CV menampilkan semua CV user; download ulang gratis.
- Daftar CV berbentuk list dengan action area dropdown per row untuk ubah status (`draft | applied | interview | reject | ghosting`), optimistic update, gratis tanpa debit credit.
- Topup paket Rp25.000/6 credit via QRIS sandbox menambah 6 credit setelah callback sukses.
- Regen CV yang sama mendebit 1 credit lagi.

## Module: llm-prompt — Prompt Generate CV yang Dapat Dioptimasi

> Module id: `llm-prompt` | Depends on: `cv` | Build order: setelah `cv`

### Objective

Prompt generate CV harus dapat diubah (dioptimasi) dengan mudah tanpa mengubah output yang dikonsumsi sistem. Prompt dipisah dari kontrak output: prompt boleh berubah kapan pun, kontrak output (`CvGeneratedContent`) tidak boleh ikut berubah.

### Business Rules

- **Always:**
  - Prompt boleh diubah kapan pun tanpa mengubah kontrak output (`CvGeneratedContent`).
  - Setiap perubahan prompt menaikkan versi prompt (v1 → v2 → ...) untuk audit perbandingan hasil antar versi.
  - Prompt tidak mendefinisikan skema output sendiri — skema di-inject dari luar.
- **Ask first:**
  - Perubahan kontrak output (`CvGeneratedContent`) — ini bukan bagian optimasi prompt.
  - Penambahan field output baru (berdampak ke PDF + editor).
- **Never:**
  - Menyimpan prompt di DB atau config runtime.
  - Menyalin `headline` dari profil — LLM wajib generate baru setiap kali, tailored ke job.

### Success Criteria (testable)

- Perubahan copy/instruksi prompt tidak mengubah bentuk output yang dikonsumsi sistem.
- Setiap perubahan prompt tercatat dengan versi baru yang bisa dibandingkan hasil generate-nya.
- Setiap generate menghasilkan `headline` baru yang tailored ke job, bukan salinan dari profil.
- `headline` yang dihasilkan LLM lolos validasi Zod: string 1–32 karakter.

## Module: cv-list — Daftar CV + Status Lamaran

> Module id: `cv-list` | Depends on: `cv`, `identity` | Build order: setelah `cv`

Menambah daftar CV berbentuk list dengan action area untuk mengubah status lamaran per CV.

### Business Rules

- Default status saat CV dibuat = `draft`.
- Nilai status yang diizinkan: `draft | applied | interview | reject | ghosting`.
- Hanya owner yang dapat mengubah status CV miliknya; tanpa sesi ditolak; bukan owner dianggap tidak ditemukan.
- Status selain enum ditolak dengan error validasi.
- Ubah status gratis tanpa debit credit.
- List ter-update optimistically (langsung berubah, rollback saat gagal, revalidasi ke server).
- Filter by status ditunda.

### Success Criteria (testable)

- Daftar menampilkan semua CV user dengan badge status per row.
- Dropdown per row dapat mengubah status dan list ter-update optimistically.
- Ubah status tidak memotong credit.
- Download ulang PDF dari daftar gratis kapanpun.

## Module: landing — Landing Publik + Signin Polish

> Module id: `landing` | Depends on: — | Build order: sebelum `signin-polish`
> Module id: `signin-polish` | Depends on: `identity`, `landing` | Build order: setelah `landing`

### Objective

Landing publik di `/` menggantikan template create-next-app. Konversi visitor ads/sosial (all jobseekers, ID) ke generate CV pertama. Copy ID casual. Lean 4 section: hero, cara kerja (3 langkah), harga, final CTA. Polish `/signin` untuk kontinuitas visual.

User stories:

- Sebagai pencari kerja, saya paham value dalam <10s dan klik CTA ke signup.
- Sebagai pencari kerja, saya tahu alur: isi profil → tempel lowongan → download PDF.
- Sebagai pencari kerja, saya tahu harga Rp25.000/6 credit sebelum signup.

### Business Rules

- **Always:** visual mengikuti token `DESIGN.md`; CTA utama pill Sky Blue; copy ID casual.
- **Ask first:** perubahan copy di luar draft; perubahan metadata/SEO.
- **Never:** LLM call dari landing; analytics/tracker; simpan PDF/info pembayaran.
- Tanpa dependency baru, tanpa perubahan DB/auth.

### Success Criteria

- `/` render hero + 3 langkah + harga + final CTA, tanpa konten template.
- Semua CTA primer → `/signin`; `/signin` Google → `/dashboard`.
- Harga tertulis Rp25.000/6 credit, regen 1 credit, re-download PDF gratis.
- Mobile reflow, tanpa overflow horizontal di 360px.

### Open Questions (landing)

- Hero input: dekoratif murni atau prefill `/dashboard/cv/new` pasca-login?
- Approval headline final ID-casual.
- Copy metadata title/description ID.

## Module: onboarding — Jalur Cepat ke Profil Pertama

> Module id: `onboarding` | Depends on: `identity`, `profile` | Build order: setelah `profile`

### Objective

Membantu user baru yang baru mendaftar (Google OAuth) untuk segera memiliki profil pertama yang berguna tanpa friksi form panjang atau rasa dipaksa. Menyediakan antarmuka onboarding dengan 3 opsi jelas:

1. **Unggah CV** — parse dengan LLM (`/api/profile/parse`), tinjau & edit hasil sebelum simpan.
2. **Isi Manual** — arahkan ke form profil esensial (`/dashboard/profile`).
3. **Lewati Dulu** — langsung ke `/dashboard` tanpa halangan; peringatan profil tetap tersedia di dashboard.

**User stories:**

- Sebagai user baru tanpa profil, saya disajikan pilihan cara membuat profil (Unggah CV vs Isi Manual vs Lewati Dulu) agar cepat mulai.
- Sebagai user yang memilih "Unggah CV", saya dapat mengunggah file CV, melihat hasil parsing LLM, mengoreksi data jika perlu, lalu menyimpannya ke profil saya.
- Sebagai user yang memilih "Isi Manual", saya diarahkan ke form profil esensial.
- Sebagai user yang belum siap mengisi, saya bisa klik "Lewati dulu" dan langsung masuk ke dashboard dengan opsi melengkapi profil nanti.

### Business Rules

- **Always:**
  - Tampilkan opsi "Lewati dulu" agar tidak menjadi hard gate atau blocker navigasi.
  - Tinjau dan izinkan edit hasil parsing CV sebelum menyimpan data ke `POST /api/profile`.
  - Gunakan endpoint parser yang sudah ada (`POST /api/profile/parse`).
  - Responsif mobile (tanpa overflow horizontal di 360px).
- **Never:**
  - Jangan memblokir atau memaksa user mengisi profil sebelum bisa melihat dashboard.
  - Jangan simpan file CV yang diunggah ke storage permanen.
  - Jangan log isi CV atau data profil ke event analitik.

### Success Criteria (testable)

- Komponen/halaman onboarding menampilkan 3 opsi (Unggah CV, Isi Manual, Lewati Dulu).
- Flow "Unggah CV" mengarahkan ke upload & parse dengan review/edit sebelum simpan.
- Flow "Isi Manual" mengarahkan ke `/dashboard/profile`.
- Flow "Lewati Dulu" mengarahkan ke `/dashboard`.
- User yang sudah punya profil lengkap tidak terganggu/terjebak onboarding loop.
- Test coverage untuk navigasi & rendering onboarding flow.
- `pnpm lint`, `pnpm format:check`, `pnpm test` lulus.

## Module: profile-redirect — Redirect User Tanpa Profil di DB ke Onboarding

> Module id: `profile-redirect` | Depends on: `identity`, `profile`, `onboarding` | Build order: setelah `onboarding`

### 1. Objective

Mengarahkan pengguna yang telah terautentikasi namun belum memiliki data profil di database (`profilesTable` kosong / `profile === null`) secara otomatis ke halaman onboarding (`/dashboard/onboarding`) untuk membuat profil pertama kali. Halaman pembuatan profil (`/dashboard/onboarding`, `/dashboard/profile`, `/dashboard/profile/upload`) dikecualikan dari pengalihan agar tidak terjadi loop navigasi.

**User stories:**

- Sebagai pengguna baru yang belum memiliki data profil di DB, ketika mengakses dashboard atau fitur CV, saya otomatis dialihkan ke `/dashboard/onboarding` agar terpandu membuat profil terlebih dahulu.
- Sebagai pengguna yang sudah memiliki record profil di DB, saya dapat langsung mengakses seluruh halaman dashboard tanpa pengalihan.
- Sebagai pengguna yang sedang berada di halaman pembuatan profil (`/dashboard/onboarding`, `/dashboard/profile`, `/dashboard/profile/upload`), saya tidak mengalami infinite redirect loop.

### 2. Commands

- Dev: `pnpm dev`
- Test: `pnpm test` (`vitest run`)
- Test watch: `pnpm test:watch`
- Lint: `pnpm lint`
- Lint fix: `pnpm lint:fix`
- Build: `pnpm build`

### 3. Project Structure

```
app/
  dashboard/
    layout.tsx                      # Dashboard layout
    page.tsx                        # Dashboard home
    onboarding/
      page.tsx                      # Onboarding destination page
      page.spec.tsx
    profile/
      page.tsx                      # Manual profile edit (bypass redirect)
      upload/
        page.tsx                    # CV upload (bypass redirect)
components/
  guard/
    profile-guard.tsx               # Client-side guard logic / component
    profile-guard.spec.tsx
hooks/
  use-profile.tsx                   # SWR profile hook
  use-profile.spec.tsx
```

### 4. Code Style & Conventions

- Named exports only (tanpa default exports), kecuali halaman Next.js (`page.tsx`/`layout.tsx`) dan `components/ui/*`.
- Early return pattern di hooks dan komponen.
- Path aliases: `~/...`.
- Client-side evaluation menggunakan `useProfile()` dan `useRouter()` / `usePathname()`.
- Menggunakan `router.replace('/dashboard/onboarding')` agar riwayat navigasi bersih.

### 5. Testing Strategy

- Unit & integration tests dengan Vitest + `@testing-library/react`.
- Test cases:
  1. Profile `isLoading: true` → guard tidak memicu redirect dan tetap menampilkan loading state / children.
  2. Profile `null` (belum ada di DB) & route `/dashboard` → memanggil `router.replace('/dashboard/onboarding')`.
  3. Profile `null` & route `/dashboard/onboarding` / `/dashboard/profile` / `/dashboard/profile/upload` → TIDAK memicu redirect (mencegah loop).
  4. Profile `exists` (ada di DB) → merender konten anak normal tanpa redirect.

### 6. Boundaries

- **Always:**
  - Tunggu `isLoading === false` sebelum mengevaluasi pengalihan.
  - Kecualikan whitelist rute pembuatan profil (`/dashboard/onboarding`, `/dashboard/profile`, `/dashboard/profile/upload`).
  - Gunakan `replace` bukan `push` untuk pengalihan guard.
- **Ask first:**
  - Menambah rute pengecualian baru di luar flow pembuatan profil.
  - Mengubah kriteria deteksi profil (misal: beralih dari cek record DB ke cek field spesifik).
- **Never:**
  - Melakukan redirect saat state profil masih loading.
  - Memblokir akses ke rute onboarding / pengisian profil itu sendiri.
  - Menyimpan flag profil di localStorage yang rentan desinkronisasi dengan DB.

## Module: profile-links — Heading Links di Profil + CV Preview

> Module id: `profile-links` | Depends on: `profile`, `cv` (preview), `llm-prompt` | Build order: setelah `profile-redirect`

### 1. Objective

Memungkinkan user menyimpan hingga **3 heading link** (personal web, LinkedIn, GitHub, dll) di profil, masing-masing berformat `{ link, label }`, dan menampilkannya di heading CV preview/print jika tersedia.

Saat ini `ProfileContact.links?: string[]` (max 2, URL polos) sudah ada di tipe, Zod schema, CV preview, dan prompt LLM, tetapi **form `/dashboard/profile` tidak punya input untuk menambahkannya**, sehingga user tidak bisa mengisi link. Modul ini mengganti `links` menjadi `{ link, label }[]` (max 3) dan menambahkan UI input-nya di profile form.

**User stories:**

- Sebagai user, saya ingin menambah sampai 3 link (mis. label "LinkedIn", url `https://linkedin.com/in/...`) di halaman profil.
- Sebagai user, saya ingin link tersebut tampil di heading CV preview dan hasil print/PDF jika sudah diisi; jika kosong, tidak ada elemen kosong yang dirender.
- Sebagai user lama dengan `links` berupa `string[]`, data saya tetap terbaca tanpa kehilangan (dinormalisasi saat dibaca).

**Keputusan (dikonfirmasi):**

- Ganti `contact.links` (bukan field/kolom baru); tidak ada DDL migration karena kolom `profiles.contact` sudah `jsonb`.
- Data lama dinormalisasi saat baca: string → `{ link: url, label: hostname }`, hanya 3 pertama dipertahankan.
- `label` wajib, max 50 karakter. `link` wajib, URL `http(s)`.

**Data shape:**

```ts
export type ProfileLink = { link: string; label: string };

export type ProfileContact = {
  email?: string;
  phone?: string;
  location?: string;
  links?: ProfileLink[]; // max 3
};
```

### 2. Commands

- Dev: `pnpm dev`
- Test: `pnpm test` (`vitest run`), single: `pnpm vitest run schema/profile.spec.ts`
- Lint: `pnpm lint` | Format check: `pnpm format:check`
- Build: `pnpm build`

### 3. Project Structure (file yang disentuh)

```
db/schema.ts                         # ProfileContact.links -> ProfileLink[] (tipe saja, tanpa migration)
schema/profile.ts                    # profileLinkSchema, max(3), preprocess legacy string[]
schema/profile.spec.ts
components/common/profile-form.tsx   # field array links (link + label, add/remove, max 3)
components/common/profile-form.spec.tsx
components/common/cv-preview.tsx     # render heading links (edit + print), hidden bila kosong
components/common/cv-preview.spec.tsx
utils/llm/generate-cv-prompt.ts      # formatContact: "label: url"
utils/llm/generate-cv-prompt.spec.ts
utils/profile-links.ts               # normalizeLinks (legacy string -> {link,label}, max 3)
utils/llm/profile-sanitize.ts        # cleanContact memakai normalizeLinks
utils/llm/parse-cv.ts                # prompt + normalisasi output parser
app/api/cv/[id]/pdf/route.ts         # render label di contact line PDF
hooks/use-profile.tsx                # cek kelengkapan kontak
app/api/profile/route.ts             # (tidak berubah; Zod schema sudah dipakai) - verifikasi saja
```

### 4. Code Style & Conventions

Ikuti `CLAUDE.md` (named exports, arrow component block body, early return, Zod di route handler, `.spec.*` colocated).

```ts
export const profileLinkSchema = z.object({
  label: z.string().trim().min(1, 'Label is required').max(50),
  link: z
    .string()
    .trim()
    .url()
    .refine((v) => /^https?:\/\//.test(v), 'Must be http(s)'),
});

const legacyLinkToObject = (value: unknown) =>
  typeof value === 'string' ? { link: value, label: new URL(value).hostname } : value;
```

### 5. Testing Strategy

- Unit (`schema/profile.spec.ts`): >3 link ditolak; label kosong ditolak; non-http(s) ditolak; legacy `string[]` dinormalisasi ke `{link,label}`; legacy >3 dipotong ke 3; legacy URL invalid tidak melempar (dibuang).
- Component (`profile-form.spec.tsx`): tambah link, hapus link, tombol tambah disembunyikan/disabled pada 3, submit mengirim payload `{link,label}[]`.
- Component (`cv-preview.spec.tsx`): link tampil di heading & print jika ada; tidak merender container saat kosong/undefined.
- Unit (`generate-cv-prompt.spec.ts`): kontak memuat `label: url`.
- DB mocked JSON (tanpa Postgres nyata).

### 6. Boundaries

- **Always:**
  - Validasi `links` dengan Zod di route handler (`PUT /api/profile`) dan di form.
  - Render link `<a>` dengan `target="_blank" rel="noopener noreferrer"`; hanya skema `http(s)`.
  - Jalankan `pnpm lint` dan `pnpm format:check` sebelum commit.
- **Ask first:**
  - Kolom/migration baru di `profiles` (tidak diperlukan dalam rencana ini).
  - Data migration SQL untuk menulis ulang row lama (saat ini: normalisasi saat baca).
  - Menaikkan batas dari 3 link.
- **Never:**
  - Menyimpan link non-http(s) (`javascript:`, `data:`).
  - Menghapus data link lama tanpa normalisasi.
  - Auto-commit / auto-push.

### 7. Success Criteria

- [ ] Di `/dashboard/profile` user bisa menambah, mengubah, menghapus link; maksimal 3.
- [ ] Setiap link tersimpan sebagai `{ link, label }` di `profiles.contact.links`.
- [ ] CV preview dan print menampilkan link sebagai anchor berlabel bila ada; tidak ada elemen kosong bila tidak ada.
- [ ] Profil lama dengan `links: string[]` tetap terbaca dan dapat disimpan ulang dalam format baru.
- [ ] Prompt LLM memuat `label: url`.
- [ ] `pnpm test`, `pnpm lint`, `pnpm format:check`, `pnpm build` lolos.

### 8. Open Questions

- ~~Upload-CV parser~~ — terjawab: `parse-cv.ts` sudah mengekstrak `contact.links`, jadi ikut diubah ke `{ link, label }` (Task 56).
- Tampilan di PDF/print: dipisah `·` seperti sekarang atau satu baris terpisah dari email/phone? (default: tetap satu baris dipisah `·`.)

## Open Questions

- Spesifikasi API sandbox sumopod (create invoice, callback URL, signature verification)?
- Model OpenAI-compatible spesifik untuk parse vs generate (beda model bisa beda biaya)?
- Template PDF ATS-friendly tunggal untuk MVP cukup, atau perlu beberapa preset?
- Batas ukuran file upload CV dan format yang didukung (PDF saja, atau DOCX)?
