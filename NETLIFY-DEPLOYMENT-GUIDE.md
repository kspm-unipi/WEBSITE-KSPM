# Panduan Deploy FULL CMS KSPM UNIPI ke Netlify

Panduan ini menjelaskan cara menyiapkan environment, melakukan build, menghubungkan ke Netlify, menjalankan seed, membuat Super Admin pertama, dan merawat operasional dashboard CMS KSPM UNIPI.

> **Status dokumen:** panduan konfigurasi. Proses deploy ke akun Netlify dan MongoDB Atlas produksi tidak dijalankan dari lingkungan pengembangan ini, sehingga status "berhasil di produksi" harus diverifikasi sendiri setelah deploy.

---

## 1. Arsitektur singkat

| Lapisan | Teknologi |
| --- | --- |
| Framework | Next.js 15 App Router (React 19) |
| Styling | Tailwind CSS 3.4 dengan CSS variables tema |
| Database | MongoDB Atlas + Mongoose |
| Autentikasi | NextAuth v5 (Credentials), bcrypt, sesi JWT |
| Media | Cloudinary (unggah bertanda tangan dari server) |
| Hosting | Netlify (OpenNext adapter otomatis) |
| Revalidasi | ISR 5 menit + `POST /api/revalidate` (secret) |

Halaman publik memakai data database dengan fallback ke folder `CONTENT/` hanya bila koleksi masih kosong. Dashboard admin selalu membaca database dan berjalan dinamis.

---

## 2. Variabel environment

Isi di **Netlify → Site configuration → Environment variables**, atau `.env.local` untuk lokal. Semua nilai rahasia hanya boleh berada di server.

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `MONGODB_URI` | Ya | Connection string MongoDB Atlas. Tanpa prefix `NEXT_PUBLIC_`. |
| `MONGODB_DB` | Tidak | Nama database. Default `kspm_unipi`. |
| `NEXTAUTH_SECRET` | Ya | String acak minimal 32 karakter (`openssl rand -base64 32`). |
| `NEXTAUTH_URL` | Ya | URL dasar situs, mis. `https://domain-anda.com`. |
| `NEXT_PUBLIC_SITE_URL` | Disarankan | URL publik untuk sitemap, JSON-LD, dan tautan reset. |
| `CLOUDINARY_CLOUD_NAME` | Ya untuk media | Nama cloud Cloudinary. |
| `CLOUDINARY_API_KEY` | Ya untuk media | API key Cloudinary. |
| `CLOUDINARY_API_SECRET` | Ya untuk media | API secret Cloudinary (server saja). |
| `REVALIDATE_SECRET` | Disarankan | Minimal 16 karakter untuk `POST /api/revalidate`. |
| `RESEND_API_KEY` | Tidak | Email reset password otomatis. |
| `EMAIL_FROM` | Tidak | Pengirim email, mis. `KSPM UNIPI <no-reply@domain.com>`. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Hanya bootstrap | Dipakai CLI `npm run admin:create`. Hapus setelah akun dibuat. |

Lihat `.env.example` untuk komentar lengkap. Jangan pernah menaruh nilai rahasia di `NEXT_PUBLIC_*`, dokumentasi, atau commit git.

### Secrets Scanning Netlify

Netlify memindai build output untuk nilai setiap environment variable. Nama cloud Cloudinary bersifat publik karena muncul di setiap URL gambar yang disajikan, sehingga kemunculannya di HTML statis bukan kebocoran. Karena itu `netlify.toml` mengecualikan **hanya** variabel tersebut:

```toml
[build.environment]
  SECRETS_SCAN_OMIT_KEYS = "CLOUDINARY_CLOUD_NAME"
```

Jangan menonaktifkan Secrets Scanning (`SECRETS_SCAN_ENABLED = "false"`) dan jangan mengecualikan `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `MONGODB_URI`, `NEXTAUTH_SECRET`, atau `ADMIN_PASSWORD`. Bila dashboard Netlify menimpa `netlify.toml`, isi `SECRETS_SCAN_OMIT_KEYS` dengan nilai yang sama di **Site configuration → Build & deploy → Environment variables**.

---

## 3. Persiapan MongoDB Atlas

1. Buat cluster gratis/berbayar di <https://cloud.mongodb.com>.
2. Buat database user khusus aplikasi dengan hak baca-tulis pada database `kspm_unipi`.
3. Di **Network Access**, izinkan akses dari Netlify. Untuk produksi, gunakan opsi yang paling ketat yang didukung paket Anda. `0.0.0.0/0` hanya boleh dipakai sementara untuk uji.
4. Salin connection string ke `MONGODB_URI`.
5. Aktifkan backup harian sesuai paket Atlas. Untuk paket gratis, ekspor manual berkala dengan `mongodump` atau MongoDB Compass.

Jangan menjalankan seed pada database yang sudah berisi data produksi tanpa memeriksa mode idempotent seed terlebih dahulu.

---

## 4. Cloudinary

1. Buat akun di <https://cloudinary.com>.
2. Salin **Cloud name**, **API Key**, dan **API Secret** dari dashboard.
3. Simpan di environment server. API Secret tidak boleh dikirim ke browser.
4. Folder media CMS dibuat otomatis saat unggah. Penghapusan aset yang masih dipakai konten akan ditolak dengan kode 409 sampai referensi dilepas atau konfirmasi hapus paksa diberikan.

---

## 5. Build lokal

```bash
npm install
npm run typecheck
npm run build
```

`npm run build` memvalidasi route App Router, ISR, dan CSS variable tema. Jika build berhasil secara lokal, konfigurasi dasar siap dipakai Netlify.

Menjalankan lokal:

```bash
npm run dev
```

Dashboard: <http://localhost:3000/admin/login>.

> Catatan: `NEXTAUTH_URL` lokal harus sama dengan URL dev server. Jika memakai port lain, jalankan mis. `NEXTAUTH_URL=http://localhost:3100 npx next dev -p 3100`.

---

## 6. Seed data awal

Seed bersifat idempotent dan mengisi koleksi dari folder `CONTENT/`:

```bash
npm run seed
```

Periksa hasilnya:

```bash
npm run db:report
```

Seed tidak menimpa konten yang sudah diubah admin. Halaman publik tetap memiliki fallback ke `CONTENT/` selama koleksi masih kosong.

---

## 7. Membuat Super Admin pertama

Tidak ada password default yang dipublikasikan. Buat akun melalui CLI:

```bash
npm run admin:create
```

CLI meminta nama, email, dan password minimal 12 karakter (huruf kecil, huruf besar, angka), lalu menyimpan hash bcrypt. Setelah akun dibuat, login di `/admin/login`.

Untuk bootstrap non-interaktif, isi `ADMIN_EMAIL` dan `ADMIN_PASSWORD` sementara, jalankan CLI, lalu hapus kedua variabel tersebut dari environment.

Segera setelah login pertama:

1. Buat akun Admin/Editor lain melalui menu **Pengguna**.
2. Buat tautan reset untuk akun Anda bila ingin mengganti password bootstrap.
3. Pastikan minimal ada dua Super Admin aktif agar tidak terkunci saat satu akun dinonaktifkan.

---

## 8. Deploy ke Netlify

### A. Repository GitHub

```bash
git init
git add .
git commit -m "FULL CMS KSPM UNIPI"
git branch -M main
git remote add origin https://github.com/USERNAME/repo.git
git push -u origin main
```

`.env`, `.next`, dan `node_modules` sudah diabaikan `.gitignore`.

### B. Hubungkan Netlify

1. **Add new site → Import an existing project → Deploy with GitHub**.
2. Pilih repository.
3. Build command: `npm run build`.
4. Publish directory: biarkan Netlify mengisi otomatis (OpenNext).
5. Tambahkan seluruh environment variabel dari bagian 2.
6. Deploy.

`netlify.toml` mengatur Node.js 22. Jangan menambahkan plugin Next.js versi lama secara manual.

### C. Setelah deploy pertama

1. Buka `/admin/login` dan pastikan sesi dapat dibuat.
2. Jalankan seed dari mesin lokal yang terhubung ke database produksi (opsional, hanya bila koleksi kosong).
3. Buat Super Admin produksi melalui CLI dengan `MONGODB_URI` produksi.
4. Buka satu halaman publik, cek gambar Cloudinary, navigasi, dan sitemap.
5. Kirim `POST /api/revalidate` setelah mengubah konten bila ingin publikasi instan:

```bash
curl -X POST https://domain-anda.com/api/revalidate \
  -H "content-type: application/json" \
  -H "x-revalidate-secret: <REVALIDATE_SECRET>" \
  -d '{"paths":["/"]}'
```

Tanpa secret yang benar endpoint menolak. Tanpa pemanggilan ini, halaman publik diperbarui paling lambat sekitar 5 menit.

---

## 9. Alur konten harian

- **Artikel/Kegiatan/Program/Pengurus/Galeri/Testimoni/Banner**: menu Konten → tambah/edit → simpan draft → ajukan review → terbitkan.
- **Halaman**: konten visual per halaman tersedia melalui editor halaman; metadata SEO per halaman diatur di modul Halaman.
- **Navigasi**: ubah label/tautan/tombol CTA. Perubahan langsung dipakai root layout.
- **Tampilan**: ubah palet, radius, dan bayangan. Tema aktif dipakai sebagai CSS variable tanpa memutus identitas navy/royal/gold.
- **Pengaturan**: identitas situs, kontak, sosial, dan SEO global.
- **Media**: unggah ke Cloudinary, atur alt, cek referensi sebelum menghapus.
- **Pengguna**: kelola role, status aktif, dan tautan reset kata sandi.
- **Aktivitas**: telusuri audit log dengan filter aksi dan modul.

Semua mutasi divalidasi di server (Zod), dilindungi CSRF origin check, dan dicatat ke audit log tanpa password/token.

---

## 10. Keamanan operasional

- Rotasi `NEXTAUTH_SECRET` akan mengakhiri semua sesi login.
- Menonaktifkan akun atau mengubah role/email menaikkan `tokenVersion` sehingga sesi lama langsung tidak berlaku.
- Rate limit login: 5 kegagalan per email atau 25 per IP dalam 15 menit.
- Jangan menonaktifkan Super Admin terakhir; server menolak dengan kode 409.
- Batasi akses jaringan Atlas dan gunakan password unik.
- Jangan mengunggah file `.env` atau kredensial ke repository.

---

## 11. Backup dan pemulihan

1. Aktifkan backup Atlas bila tersedia.
2. Ekspor berkala:
   ```bash
   mongodump --uri="<MONGODB_URI>" --db=kspm_unipi --out=backup-YYYYMMDD
   ```
3. Simpan salinan media Cloudinary melalui fitur backup/ekspor Cloudinary atau unduh aset penting.
4. Uji pemulihan di database terpisah sebelum diperlukan.
5. Jangan menjalankan operasi yang menghapus koleksi pada database produksi.

---

## 12. Verifikasi dan pengujian

Dengan dev server berjalan dan kredensial admin tersedia:

```bash
npx tsx scripts/smoke-auth.ts
npx tsx scripts/smoke-dashboard.ts
npx tsx scripts/smoke-content.ts
npx tsx scripts/smoke-media.ts
npx tsx scripts/smoke-builder.ts
npx tsx scripts/smoke-settings.ts
npx tsx scripts/smoke-public.ts
npx tsx scripts/smoke-users.ts
```

Script smoke menggunakan `SMOKE_BASE_URL` (default `http://localhost:3100`), `ADMIN_EMAIL`, dan `ADMIN_PASSWORD` dari environment lokal. Script membuat data uji lalu membersihkannya; jangan arahkan ke database produksi tanpa pemahaman konsekuensinya.

Pemeriksaan wajib sebelum rilis:

```bash
npm run typecheck
npm run build
```

---

## 13. Troubleshooting

| Gejala | Periksa |
| --- | --- |
| Build gagal karena MongoDB | `MONGODB_URI` belum diisi di Netlify, atau IP Netlify tidak diizinkan di Atlas. |
| Login berhasil lalu logout sendiri | `NEXTAUTH_URL`/`NEXT_PUBLIC_SITE_URL` tidak cocok dengan domain; `NEXTAUTH_SECRET` berubah. |
| Gambar Cloudinary tidak tampil | `res.cloudinary.com` diblokir di `next.config.mjs` atau kredensial Cloudinary salah. |
| Perubahan konten tidak langsung tampil | Tunggu ISR 5 menit atau panggil `/api/revalidate` dengan secret yang benar. |
| Unggah media 503 | Kredensial Cloudinary belum lengkap. |
| Reset password tidak mengirim email | `RESEND_API_KEY`/`EMAIL_FROM` kosong; gunakan tautan reset dari menu Pengguna. |
| Endpoint revalidate 503 | `REVALIDATE_SECRET` kosong atau kurang dari 16 karakter. |
| Semua halaman publik kosong | Koleksi kosong dan fallback `CONTENT/` tidak terbawa build; jalankan seed. |

---

## 14. Batasan yang perlu diketahui

- Pengiriman email reset password bergantung pada layanan eksternal (Resend).
- Latar belakang upload media dan build Netlify bergantung pada kuota layanan masing-masing.
- Panduan ini tidak menjamin konfigurasi akun Netlify/Atlas/Cloudinary tertentu; verifikasi manual tetap diperlukan.
