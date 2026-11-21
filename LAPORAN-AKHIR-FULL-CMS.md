# Laporan Akhir — FULL CMS KSPM UNIPI

Tanggal penyusunan: 21 November 2026
Lingkungan verifikasi: pengembangan lokal (Windows, Node.js 24), dev server port 3100, database MongoDB Atlas proyek.

> Laporan ini tidak memuat password, API secret, connection string, atau token. Status deploy produksi tidak diklaim telah diverifikasi.

---

## 1. Ringkasan eksekutif

FULL CMS KSPM UNIPI telah diselesaikan dari TAHAP 1 sampai TAHAP 10. Website publik tetap memakai identitas visual navy/royal/gold, intro animation, Navbar, dan Footer yang sama, tetapi kini seluruh konten, navigasi, tema, dan metadata SEO dikelola dari dashboard admin berbasis MongoDB.

Hasil verifikasi terakhir:

- `npm run typecheck` berhasil tanpa error.
- `npm run build` berhasil (App Router, ISR 5 menit, halaman detail SSG).
- 203 pemeriksaan smoke lintas 9 suite berhasil.
- Tidak ada regresi yang terdeteksi pada halaman publik, navigasi, JSON-LD, sitemap, maupun robots.

---

## 2. Ruang lingkup dan status TAHAP 1–10

| Tahap | Fokus | Status |
| --- | --- | --- |
| 1 | Fondasi website publik, desain, komponen, halaman | Selesai (dipertahankan) |
| 2 | Lapisan data, MongoDB, skema, seed, repository fallback | Selesai |
| 3 | Autentikasi, RBAC, rate limit, audit, reset password | Selesai |
| 4 | Dashboard admin, statistik, grafik, pencarian | Selesai |
| 5 | CRUD 10 modul konten, workflow, revisi/restore | Selesai |
| 6 | Media manager Cloudinary | Selesai |
| 7 | Website builder halaman & section terdaftar | Selesai |
| 8 | Tema, identitas, navigasi, SEO dinamis, sitemap | Selesai |
| 9 | Integrasi website publik, ISR, revalidate, fallback | Selesai |
| 10 | Manajemen pengguna, log aktivitas, hardening, dokumentasi deploy | Selesai |

---

## 3. Arsitektur aplikasi

- Next.js 15 App Router dengan React 19 dan TypeScript.
- Root layout async membaca pengaturan situs, navigasi, tema, dan SEO global dari database.
- Repository CMS memakai `cache()` per request untuk menghindari query berulang.
- Halaman publik memakai ISR (`revalidate = 300`) dan dapat dipaksa segar melalui endpoint revalidasi bertanda rahasia.
- Dashboard admin sepenuhnya dinamis dan dilindungi middleware + pengecekan izin per halaman/API.
- Validasi server memakai Zod; error dikembalikan dalam format field errors yang konsisten.
- Audit log dipisahkan dari aksi utama sehingga kegagalan pencatatan tidak menggagalkan operasi.

---

## 4. Database dan model

Koleksi utama: admins, activity_logs, articles, events, programs, leadership, testimonials, galleries, banners, pages, page_sections, navigation, site_settings, themes, media, revisions.

Prinsip yang diterapkan:

- Tidak ada database baru; seluruh data memakai database proyek yang sudah ada.
- Seed idempotent mengisi data awal dari folder `CONTENT/`.
- Fallback ke `CONTENT/` hanya ketika koleksi benar-benar kosong; jika koleksi berisi data, hasil filter kosong tetap ditampilkan sebagai kosong.
- Soft delete (`deletedAt`) dipakai untuk konten; tidak ada migrasi destruktif.
- Revisi menyimpan snapshot perubahan dan dapat dipulihkan.

---

## 5. Autentikasi, role, dan keamanan sesi

- NextAuth v5 Credentials dengan hash bcrypt (12 rounds).
- Empat role: Super Admin, Admin, Editor, Viewer, dengan izin granular.
- Sesi JWT memuat `tokenVersion`; perubahan role, email, status aktif, atau reset password menaikkan versi sehingga sesi lama langsung tidak berlaku.
- Rate limit login: 5 kegagalan per email atau 25 per IP dalam 15 menit.
- Permintaan mutasi mewajibkan origin yang sama (proteksi CSRF).
- Reset password memakai token acak 32 byte, disimpan sebagai hash SHA-256, berlaku 1 jam.
- Akun nonaktif tidak dapat login dan tidak dapat dipulihkan sesinya tanpa aktivasi ulang.
- Super Admin terakhir tidak dapat dinonaktifkan atau diturunkan role-nya.
- Password, token, hash, URI, dan secret dilarang masuk log audit; metadata disanitasi berlapis.

---

## 6. Dashboard admin

- Ringkasan jumlah konten per modul, status workflow, grafik artikel per bulan, dan sparkline aktivitas.
- Antrian review, distribusi konten, admin paling aktif, serta aktivitas terbaru.
- Pencarian global admin.
- Sidebar sadar-izin: menu hanya muncul bila role memiliki izin.
- Halaman pengguna dan aktivitas tersedia pada menu Sistem/Ringkasan.

---

## 7. CRUD konten, workflow, dan revisi

Modul: Artikel, Kegiatan, Program Kerja, Pengurus, Galeri, Testimoni, Banner, Halaman, Navigasi, serta Media.

- Workflow: draft → review → published → archived, dengan transisi tidak valid ditolak.
- Artikel tersinkron dengan website publik melalui flag `published`.
- Setiap create/update/delete/restore/revert dicatat sebagai revisi dan audit.
- Halaman publik otomatis direvalidasi setelah perubahan.
- Navigasi selalu memakai kunci `main` dan urutan item dinormalisasi.
- Banner yang dipublikasikan dirender di website publik pada slot `hero`, `homepage`, `global`, atau halaman tertentu (`pageSlug`), dengan filter status, aktif, dan rentang tanggal.
- Tautan banner dibatasi ke path internal (`/...`) atau URL `http(s)`; `javascript:` dan `//host` ditolak oleh validasi server maupun renderer.
- Perbaikan penting: PATCH parsial pada Halaman tidak lagi mengosongkan `content` karena default skema hanya berlaku saat pembuatan.

---

## 8. Media Cloudinary

- Unggah bertanda tangan dilakukan di server; API secret tidak pernah ke browser.
- Dukungan folder, pencarian, alt/caption, dan metadata aset.
- Referensi aset diperiksa sebelum penghapusan; aset yang dipakai konten ditolak (409) dengan daftar referensi.
- Hapus paksa hanya setelah konfirmasi eksplisit.
- Hanya tipe gambar yang diizinkan; berkas non-gambar ditolak (415).

---

## 9. Website builder

- Builder hanya menerima tipe section yang terdaftar; tidak ada HTML/JavaScript bebas.
- Section dapat ditambah, diubah, diterbitkan, diurutkan ulang, dan dihapus.
- Urutan dengan ID asing atau tipe tidak dikenal ditolak server.
- Builder tidak mengubah komponen publik inti dan tidak menghapus intro animation.

---

## 10. Tema, navigasi, dan SEO dinamis

- Tema aktif disimpan di database dan diterapkan sebagai CSS variable pada `<html>`.
- Token warna memakai kanal RGB sehingga modifier opacity Tailwind tetap bekerja.
- Identitas navy/royal/gold, tipografi, radius, dan shadow tetap konsisten.
- Navigasi navbar dan CTA sepenuhnya berasal dari database.
- SEO global, SEO per halaman, Open Graph, dan robots per halaman didukung.
- JSON-LD Organization, Article, dan Event memakai URL absolut serta escaping `<`.
- Judul halaman memakai `absolute` bila metadata CMS sudah memuat nama situs, sehingga tidak muncul duplikasi “— KSPM UNIPI”.
- `sitemap.xml` dan `robots.txt` dihasilkan dari data nyata.

---

## 11. Integrasi website publik

- Beranda, Tentang, Program Kerja, Pengurus, Galeri, Artikel, Kegiatan, Kontak, Bergabung, dan halaman 404 memakai data CMS.
- Data pengaturan, label tombol, dan nomor WhatsApp dapat diubah dari dashboard tanpa mengubah kode.
- ISR 5 menit untuk halaman publik; endpoint `POST /api/revalidate` menerima secret dengan perbandingan waktu-konstan.
- Tanpa secret valid, endpoint menolak; tanpa `REVALIDATE_SECRET` (minimal 16 karakter), endpoint mengembalikan 503.
- Bila database gagal dihubungi, repository dapat kembali ke konten lokal agar halaman publik tetap tampil.

---

## 12. Manajemen pengguna dan log aktivitas

Menu **Pengguna**:

- Daftar dengan pencarian, filter role, filter status, dan paginasi.
- Tambah pengguna dengan password awal yang divalidasi (minimal 12 karakter, huruf kecil, huruf besar, angka).
- Edit nama, email, role, dan status aktif.
- Nonaktifkan/aktifkan akun; akun sendiri tidak dapat dinonaktifkan.
- Super Admin tidak dapat dikelola oleh role di bawahnya.
- Tautan reset kata sandi dibuat sekali tampil, disimpan sebagai hash, dan tidak pernah dicatat di log.
- Respons API tidak pernah memuat hash password atau token reset.

Menu **Aktivitas**:

- Ringkasan aktivitas hari ini, 7 hari, admin aktif 30 hari, dan login gagal.
- Filter kata kunci, aksi, dan modul.
- Metadata dapat dilihat, tetapi kunci sensitif disaring.
- Viewer dan Editor tidak dapat membuka halaman atau API ini.

---

## 13. Pengujian dan hasil verifikasi

Perintah yang dijalankan:

```bash
npm run typecheck
npm run build
npx tsx scripts/smoke-auth.ts
npx tsx scripts/smoke-dashboard.ts
npx tsx scripts/smoke-content.ts
npx tsx scripts/smoke-media.ts
npx tsx scripts/smoke-builder.ts
npx tsx scripts/smoke-settings.ts
npx tsx scripts/smoke-public.ts
npx tsx scripts/smoke-users.ts
npx tsx scripts/smoke-banners.ts
```

Hasil:

| Suite | Pemeriksaan | Hasil |
| --- | ---: | --- |
| Autentikasi | 6 | Lulus |
| Dashboard | 7 | Lulus |
| CRUD konten & revisi | 24 | Lulus |
| Media Cloudinary | 23 | Lulus |
| Website builder | 22 | Lulus |
| Pengaturan, tema, SEO | 28 | Lulus |
| Integrasi publik & revalidate | 26 | Lulus |
| Pengguna & aktivitas | 28 | Lulus |
| Banner publik & validasi tautan | 39 | Lulus |
| **Total** | **203** | **Lulus** |

Cakupan penting yang diverifikasi:

- Login, sesi, role, dan penolakan tanpa sesi.
- Validasi server, cross-origin rejection, dan error 409/422.
- Perubahan pengaturan/tema/navigasi benar-benar muncul di HTML publik lalu dipulihkan.
- `noindex` per halaman bekerja dan dapat dikembalikan.
- JSON-LD Article dan Event muncul pada halaman detail.
- Media diunggah ke CDN Cloudinary dan referensi konten terdeteksi.
- Pengguna baru dapat login, lalu tidak dapat login setelah dinonaktifkan.
- Log aktivitas tidak memuat token atau hash.
- Banner admin baru tampil di publik setelah dipublikasikan, sembunyi saat draft/nonaktif/di luar jadwal, dan hilang lagi setelah dihapus.
- Tautan banner berbahaya (`javascript:`, `//host`) ditolak dengan 422; tautan internal dan eksternal dirender dengan atribut aman.

Verifikasi visual browser menyeluruh (desktop/mobile) tetap disarankan sebelum rilis produksi; smoke test memeriksa HTML dan API, bukan regresi visual.

---

## 14. Deployment, environment, backup, dan login pertama

Panduan lengkap: `NETLIFY-DEPLOYMENT-GUIDE.md`. Ringkasan:

Environment server yang wajib/disarankan: `MONGODB_URI`, `MONGODB_DB`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `NEXT_PUBLIC_SITE_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `REVALIDATE_SECRET`, opsional `RESEND_API_KEY` dan `EMAIL_FROM`.

Urutan singkat:

1. Isi environment di Netlify dan Atlas network access.
2. Deploy dengan build command `npm run build`.
3. Jalankan `npm run seed` bila koleksi masih kosong.
4. Buat Super Admin pertama dengan `npm run admin:create`.
5. Verifikasi login, halaman publik, media, dan sitemap.
6. Aktifkan backup Atlas dan simpan ekspor berkala.

**Login pertama Super Admin:** tidak ada password default. Jalankan `npm run admin:create` di mesin yang memiliki akses ke database, lalu tentukan password sendiri saat diminta. Bila memakai `ADMIN_EMAIL`/`ADMIN_PASSWORD` untuk bootstrap non-interaktif, hapus keduanya dari environment setelah akun dibuat. Buat minimal dua Super Admin aktif.

Keamanan header yang ditambahkan: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, serta `poweredByHeader` dimatikan.

---

## 15. Keterbatasan dan rekomendasi

1. Deploy ke Netlify, MongoDB Atlas produksi, dan Cloudinary produksi tidak dijalankan/diverifikasi dari lingkungan ini; status produksi perlu dicek manual.
2. Pengiriman email reset password memerlukan `RESEND_API_KEY` dan `EMAIL_FROM`. Tanpa itu, gunakan tautan reset dari menu Pengguna.
3. Tidak ada penghapusan permanen pengguna; akun dinonaktifkan agar jejak audit tetap utuh. Ini keputusan desain, bukan kekurangan fungsional.
4. Media hanya bekerja bila kredensial Cloudinary tersedia.
5. Fallback `CONTENT/` dapat menampilkan konten lokal yang lebih lama saat database tidak dapat dihubungi; database tetap menjadi sumber kebenaran.
6. Belum ada pengujian otomatis visual/E2E di browser; disarankan menambahkan Playwright untuk alur login, CRUD, unggah media, dan builder sebelum rilis besar berikutnya.
7. Rotasi `NEXTAUTH_SECRET` dan kredensial Cloudinary/Atlas sebaiknya dijadwalkan secara berkala.
8. Tidak ada banner contoh yang di-seed secara sengaja. Slot banner publik kosong sampai admin membuat dan mempublikasikan banner pertama, sehingga tidak ada data dummy yang mengubah tampilan situs.
