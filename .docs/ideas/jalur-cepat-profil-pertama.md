# Jalur Cepat ke Profil Pertama

## Problem Statement

Bagaimana membantu setiap user baru menyimpan profil pertama yang berguna setelah mendaftar, tanpa membuat mereka menghadapi form panjang atau merasa dipaksa?

## Recommended Direction

Uji onboarding yang menawarkan dua cara memulai secara jelas: **unggah CV untuk mengisi profil** atau **isi manual**. Setelah daftar dengan Google, user baru tanpa profil melihat pilihan ini lebih awal daripada harus menemukannya dari dashboard. Tetap sediakan **“Lewati dulu”** agar proses tidak menjadi gerbang yang justru menambah drop-off.

Pertahankan user tetap memegang kendali: hasil ekstraksi CV dapat ditinjau dan diedit sebelum disimpan; isian manual mulai dari informasi inti, sementara detail lain dapat dilengkapi kemudian. Ukur funnel daftar → pilih jalur → mulai → profil tersimpan untuk menguji apakah friksi form memang penyebab utama. Jangan simpulkan keberhasilan dari dua user; gunakan data awal untuk membangun baseline dan menetapkan target konversi.

## Key Assumptions to Validate

- [ ] Mengisi data terasa terlalu berat atau tidak jelas setelah daftar — cek funnel dan wawancarai beberapa user yang berhenti.
- [ ] Unggah CV mengurangi waktu/usaha dibanding mengisi manual — ukur pemilihan jalur, keberhasilan parsing, koreksi, dan penyimpanan.
- [ ] User baru bersedia mengisi profil jika cara mulai dan manfaatnya jelas — amati proporsi yang memulai dan menyimpan profil.

## MVP Scope

- Tampilkan pilihan **unggah CV** atau **isi manual** kepada user baru tanpa profil setelah autentikasi.
- Gunakan alur parsing CV yang sudah ada; tampilkan hasil untuk ditinjau sebelum disimpan.
- Buat jalur manual terasa ringan dengan menjadikan detail yang tidak esensial opsional.
- Izinkan user melewati onboarding dan kembali melengkapi profil dari dashboard.
- Ukur tahap funnel secara agregat; jangan memasukkan isi CV atau data profil ke event analitik.
- Definisikan “profil pertama yang berguna” secara eksplisit sebelum membandingkan konversi. Saat ini dashboard menganggap profil belum lengkap jika belum ada pengalaman kerja; pastikan kriteria itu tidak keliru untuk fresh graduate.

## Not Doing (and Why)

- **Memblokir dashboard sampai profil tersimpan** — belum ada bukti paksaan mengurangi drop-off total.
- **Pengingat otomatis** — fokus dulu pada friksi di sesi awal dan validasi izin kanal pengingat.
- **Redesign seluruh proses login atau pricing** — belum ada bukti keduanya penyebab masalah.
- **Menetapkan target persentase tanpa baseline** — ukur kondisi awal terlebih dahulu.

## Open Questions

- Apakah profil dengan nama, pendidikan, dan skill tetapi tanpa pengalaman kerja sudah dianggap “berguna” bagi fresh graduate?
- Berapa baseline dan target penyelesaian profil setelah periode pengukuran awal?
