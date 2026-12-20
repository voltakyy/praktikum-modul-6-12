# Praktikum Python — Modul 06–10 (v2)

Buku praktikum Python interaktif untuk Modul 06 sampai 10: tipe data dan operator, pengulangan dan keputusan, fungsi dan modul, pemrosesan berkas, serta komunikasi jaringan (soket TCP).

## Buka secara lokal

Cukup buka `index.html` dengan peramban yang mendukung JavaScript. Tidak ada proses build, dependensi, atau server yang diperlukan.

Jika ingin menyajikan lewat server lokal (disarankan agar semua aset termuat konsisten):

```powershell
python -m http.server 8000
```

Lalu buka <http://localhost:8000>.

## Situs daring (GitHub Pages)

Versi daring diterbitkan otomatis dari branch `main` melalui GitHub Actions setiap kali ada push:

**https://voltakyy.github.io/praktikum-modul-6-10-v2/**

Berkas yang diterbitkan: `index.html`, `app.js`, `styles.css`, `favicon.svg`, `art/`, dan `fonts/`. Konfigurasi penerbitan ada di `.github/workflows/pages.yml`.

## Struktur

```
index.html      # seluruh halaman dan materi
styles.css      # tema, tata letak, animasi
app.js          # navigasi, pencarian, simulasi, evaluasi
art/            # ilustrasi beranda dan kartu modul (WebP)
fonts/          # tiga font lokal + lisensi OFL
```

## Navigasi

- Beranda menampilkan modul, pencarian, filter jenis materi, dan akses cepat. Gunakan panah di desktop atau geser deretan modul di ponsel. Tombol Lanjut belajar membuka unit terakhir yang dikunjungi.
- Modul memuat 24 unit. Pilih ikon penanda pada kartu untuk menambahkan atau menghapus modul dari Tersimpan. Penanda dan unit terakhir tersimpan di peramban yang sama jika penyimpanan lokal tersedia.
- Pada bacaan desktop, gunakan panel kiri untuk berpindah unit dan panel kanan untuk menuju bagian tertentu. Pada ponsel, ketuk nomor modul dan nama unit di bagian atas untuk daftar unit. Buka “Di halaman ini” untuk daftar bagian.
- Pusat latihan memuat 15 simulasi, 5 praktikum, dan 5 evaluasi. Contoh tautan langsung untuk simulasi pengulangan adalah `#m7-2/while`. Untuk bagian terakhir penjelasan operator gunakan `#m6-4/bagian-5`.
- Setiap evaluasi memuat dua soal. Cuplikan tersedia sebelum kolom jawaban. Tulis draf dahulu untuk membuka pembahasan. Salin jawaban sebelum memuat ulang karena draf tidak disimpan secara permanen.

## Cakupan

Isi 24 unit mengikuti versi Studio Kertas, termasuk langkah berpoin dan catatan koreksi dalam materi. Simulasi mengikuti contoh yang sudah ditentukan. Gunakan Python untuk menjalankan kode mandiri. Aplikasi tidak mengirim jawaban atau menjalankan koneksi jaringan dari simulasi.

Tiga font lokal memakai lisensi OFL yang disertakan dalam `fonts/`. Ilustrasi beranda dan kartu modul dirender khusus untuk buku ini. Hanya tautan Hub Matkul yang memerlukan akses internet.
