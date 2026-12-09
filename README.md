# SIM BANSER JATIM
Website profil publik BANSER Jawa Timur
Banser Jawa Timur
==================

Website profil publik dan dashboard administrasi kaderisasi Banser wilayah Jawa Timur.

Menjalankan secara lokal
------------------------

PHP dapat dipakai untuk melihat profil publik secara lokal:

```powershell
php -S 127.0.0.1:8080
```

Buka `http://127.0.0.1:8080/index.html`. File admin PHP yang tersisa adalah prototipe lama; modul SIM terbaru berjalan melalui Cloudflare Pages Functions dan D1.

Deployment Cloudflare
---------------------

Versi operasional menggunakan Cloudflare Pages Functions dan D1. Berkas PHP yang tersisa adalah prototipe lokal lama dan belum mencakup modul SIM terbaru.

Katalog satuan khusus
---------------------

Profil publik menampilkan katalog dari endpoint `/api/catalog` dan banner bergerak berisi agenda mendatang dari `/api/upcoming-trainings`. Agenda yang dimasukkan admin pada modul kegiatan akan tampil di banner selama tanggal mulainya belum lewat. Migrasi `0003_special_units.sql` menyimpan nama satuan, kategori diklat, keterangan, dan jalur logo di tabel D1 `special_units`. Berkas logo disajikan dari `assets/special-units/`. Semua satuan pada katalog ini berada di bawah DIKLATSUS; CPB ditampilkan sebagai **Corp Provost Banser**.

Migrasi `0004_training_programs.sql` menyimpan tiga program wilayah beserta deskripsi, label, dan jalur logo di tabel `training_programs`. Berkas logo program disajikan dari `assets/training-programs/`.

Dashboard admin terpisah dari katalog publik. Route `/dashboard` menampilkan ringkasan operasional; modul anggota, kegiatan diklat, surat tugas/struktur SKOLAT, dan presensi tersedia melalui `/admin/members`, `/admin/trainings`, `/admin/skolat`, dan `/admin/attendance`. Peserta mendaftar secara mandiri melalui `/pendaftaran`; daftar masuk ke screening administrasi pada kartu kegiatan masing-masing. Database anggota menampilkan peserta yang lolos screening. Presensi peserta hanya menerima peserta yang terdaftar dan lolos screening untuk kegiatan terkait, lalu dicatat saat kegiatan berlangsung per materi. Setiap materi yang dihadiri bernilai 10 poin; 22 materi bernilai 220 poin atau 100%, dan menjadi acuan kelulusan. Presensi SKOLAT tetap memilih data anggota yang tersedia. Migrasi `0005_admin_operations.sql` menambahkan tabel operasional tanpa membuat data anggota atau kegiatan contoh.

Nama kegiatan diklat mengikuti program yang dipilih, dengan nomor angkatan disimpan terpisah. Migrasi `0006_training_cohorts.sql` menambahkan kolom angkatan tanpa mengasumsikan angkatan untuk kegiatan lama. Migrasi `0007_training_participants.sql` menambahkan hubungan peserta-kegiatan dan status screening, serta mempertahankan peserta dari presensi lama sebagai peserta yang sudah lolos screening. Migrasi `0008_training_participant_special_units.sql` menyimpan pilihan Satuan Khusus pada pendaftaran peserta DIKLATSUS. Migrasi `0009_training_participant_details.sql` menyimpan data utusan dan administrasi peserta; data NIK dan identitas pribadi hanya ditampilkan pada halaman admin yang dilindungi autentikasi. Migrasi `0010_training_material_attendance.sql` menyimpan presensi dan nilai setiap materi secara terpisah untuk menghitung kelulusan peserta.

1. Masuk ke Cloudflare Dashboard.
2. Buka **My Profile > API Tokens > Create Token**.
3. Pilih template **Edit Cloudflare Workers** atau buat Custom Token dengan izin:
   - Account: `D1:Edit`
   - Account: `Workers Scripts:Edit`
   - Account: `Pages:Edit`
   - Account Resources: akun yang digunakan
4. Buat token dan simpan nilainya.
5. Di terminal Windows PowerShell, terapkan migrasi ke D1 produksi lalu deploy:

```powershell
$env:CLOUDFLARE_API_TOKEN="ISI_TOKEN_DISINI"
npx.cmd --yes wrangler@latest d1 migrations apply banser-admin --remote
npx.cmd --yes wrangler@latest pages deploy . --project-name banser-jatim
```

Deployment produksi saat ini tersedia di `https://banser-jatim.pages.dev/`. Proyek lama tetap dipertahankan sementara sebagai fallback di `sim-banser-profile.pages.dev`. Pastikan binding D1 bernama `DB` tersedia pada environment Production Pages. Setelah deployment, kunjungi `/setup` untuk membuat admin pertama jika belum ada.
