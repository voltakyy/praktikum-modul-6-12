# Praktikum Python: Modul 06-10

Buku praktikum Python interaktif untuk Modul 06 sampai 10: tipe data dan operator, pengulangan dan keputusan, fungsi dan modul, pemrosesan berkas, komunikasi jaringan (soket TCP), serta **Mode Siap H-1** untuk latihan 100% live coding closed-book.

## Buka secara lokal

Cukup buka `index.html` dengan peramban yang mendukung JavaScript. Tidak ada proses build untuk membaca materi dan menjalankan simulasi statis. Untuk fitur Live Coding & Sandbox (Pyodide), disarankan menyajikan lewat server lokal agar modul Python termuat konsisten:

```powershell
python -m http.server 8000
```

Lalu buka <http://localhost:8000>.

## Situs daring (GitHub Pages)

Versi daring diterbitkan otomatis dari branch `main` melalui GitHub Actions setiap kali ada push:

**https://voltakyy.github.io/praktikum-modul-6-10-v2/**

Berkas yang diterbitkan: `index.html`, `app.js`, `motion.js`, `styles.css`, `motion.css`, `trainer.css`, `trainer-data.js`, `py-runner.js`, `trainer.js`, `favicon.svg`, `README.md`, `art/`, dan `fonts/`. Konfigurasi penerbitan ada di `.github/workflows/pages.yml`.

## Struktur

```
index.html      # seluruh halaman, materi modul 06-10, dan shell #h1
styles.css      # tema, tata letak, animasi dasar
motion.css      # intro pembuka, ambient & animasi UI
trainer.css     # gaya Mode Siap H-1
app.js          # navigasi, pencarian, simulasi, evaluasi, event pp:route
motion.js       # mesin gerak: intro, transisi halaman, reveal, progres
trainer-data.js # bank pola wajib, parsons, hafalan, bug, soal live coding & ujian
py-runner.js    # runner Python lazy-loaded (Pyodide v0.27.3) + mock socket
trainer.js      # antarmuka dan state lokal Mode Siap H-1
art/            # ilustrasi beranda dan kartu modul (WebP)
fonts/          # tiga font lokal + lisensi OFL
```

## Mode Siap H-1 (100% Live Coding Closed-Book)

Akses melalui tab **Siap H-1** (`#h1`), tombol **Mode Siap H-1** di beranda, atau kartu pertama **Akses cepat**. Dirancang khusus untuk persiapan cepat ujian praktik live coding tanpa membuka catatan:

- **Pola Wajib:** template dan kerangka kode inti yang sering muncul dari Modul 06-10.
- **Susun Kode (Faded Parsons):** menyusun potongan kode dengan bagian kosong yang diisi sendiri.
- **Hafalan Sintaks:** latihan mengingat sintaks penting Python, berkas, `shelve`, dan soket TCP.
- **Cari Bug:** menemukan dan memperbaiki kesalahan logika, sintaks, atau tipe data pada cuplikan kode.
- **Live Coding & Sandbox:** editor Python di peramban menggunakan Pyodide v0.27.3 (dimuat secara *lazy* saat pertama dijalankan) lengkap dengan mock `socket` untuk menguji pola klien-server TCP tanpa jaringan asli.
- **Mode Ujian Tertutup:** simulasi ujian tertutup berfokus penuh pada live coding.
- **Log Kesalahan:** catatan lokal kesalahan yang pernah muncul selama latihan untuk ditinjau ulang.

## Animasi

- **Intro pembuka:** tiga pecahan logo (ubin biru, tanda perintah, titik kuning) muncul terpisah, mengambang sebentar, lalu menyatu ke tengah menjadi logo utuh; setelah itu halaman masuk dengan animasi bertahap. Intro tampil sekali per sesi tab. Untuk memutar ulang, buka dengan `?intro=1` atau tekan tombol keyboard apa pun untuk melewatinya.
- **Semua halaman hidup:** latar bergradasi bergerak pelan, banner dan judul artikel berpendar, ikon berdenyut, kartu terangkat saat hover, tab memakai indikator geser, tombol utama punya sapuan cahaya berulang.
- **Perpindahan halaman:** setiap navigasi antarhalaman memakai transisi masuk; elemen daftar, langkah materi, kartu, dan soal muncul bergiliran saat digulir.
- **Bacaan & simulasi:** baris kode aktif berpendar, langkah aktif berdenyut, chip/papan simulasi muncul halus tiap langkah, status berubah dengan animasi, dan bilah progres baca mengikuti posisi gulir.
- Semua animasi otomatis dimatikan bila sistem pengguna mengaktifkan **Reduce motion**.

## Navigasi

- Beranda menampilkan modul, pencarian, filter jenis materi, tombol **Mode Siap H-1**, dan akses cepat. Gunakan tombol **Sebelumnya**/**Berikutnya** di desktop atau geser deretan modul di ponsel. Tombol **Lanjut belajar** membuka unit terakhir yang dikunjungi.
- Modul memuat 24 unit. Pilih ikon penanda pada kartu untuk menambahkan atau menghapus modul dari Tersimpan. Penanda, progres latihan, dan unit terakhir tersimpan di peramban yang sama jika penyimpanan lokal tersedia.
- Pada bacaan desktop, gunakan panel kiri untuk berpindah unit dan panel kanan untuk menuju bagian tertentu. Pada ponsel, ketuk nomor modul dan nama unit di bagian atas untuk daftar unit. Buka "Di halaman ini" untuk daftar bagian.
- Pusat latihan memuat 15 simulasi, 5 praktikum, dan 5 evaluasi. Contoh tautan langsung untuk simulasi pengulangan adalah `#m7-2/while`. Untuk bagian terakhir penjelasan operator gunakan `#m6-4/bagian-5`.
- Setiap evaluasi pada buku utama memuat dua soal latihan mandiri dengan pembahasan. Salin jawaban sebelum memuat ulang karena draf tidak disimpan secara permanen.

## Cakupan

Isi 24 unit mengikuti versi Studio Kertas, termasuk langkah berpoin dan catatan koreksi dalam materi. Simulasi buku mengikuti contoh yang sudah ditentukan, sedangkan eksekusi kode mandiri tersedia di **Mode Siap H-1** melalui Pyodide v0.27.3 (memerlukan koneksi internet saat pertama kali memuat runtime Pyodide dari CDN).

Tiga font lokal memakai lisensi OFL yang disertakan dalam `fonts/`. Ilustrasi beranda dan kartu modul dirender khusus untuk buku ini. Tautan Hub Matkul dan pemuatan awal Pyodide memerlukan akses internet.
