# FAJA STORE — UI & Worker Portal Update

## Yang ditambahkan
- Portal pekerja di `/worker/login` dan `/worker/dashboard`.
- Admin dapat membuat akun pekerja dari `/admin/workers`.
- Setiap pekerja mendapatkan kode referral dan tautan `/ref/KODE` pada domain yang sama.
- Pesanan yang dibuat menggunakan referral ditautkan ke pekerja oleh alur checkout yang sudah ada.
- Ringkasan pesanan referral ditampilkan di dashboard pekerja.
- Navigasi bawah untuk layar ponsel, tombol WhatsApp mengambang yang dapat digeser, serta manifest PWA dan ikon aplikasi.

## Environment
File `.env` berisi rahasia dan sengaja tidak disertakan dalam ZIP. Gunakan `.env.example` sebagai daftar nama variabel, lalu atur nilai rahasia di Vercel Project Settings → Environment Variables.

Minimal pastikan `MONGODB_URI` dan `SESSION_SECRET` tersedia. `SESSION_SECRET` harus berupa nilai acak minimal 32 karakter.

## Catatan fitur pekerja
- Akun pekerja dibuat oleh admin; pendaftaran publik tidak tersedia.
- Password pekerja di-hash menggunakan bcrypt.
- Referral mengatribusikan order pada pekerja. Komisi belum dihitung otomatis karena persentase/nominal komisi belum ditentukan.
- Dashboard pekerja bersifat read-only untuk data referral; pekerja tidak mendapat akses admin.
- Tombol WhatsApp mengarah ke nomor support yang sudah ada di project.

## Deploy
1. Upload isi ZIP ke repository GitHub (jangan upload `.env`).
2. Pastikan Environment Variables Production di Vercel terisi.
3. Deploy ulang.
4. Login admin → buka `/admin/workers` → buat akun pekerja.
5. Bagikan username, password sementara, dan link referral secara pribadi.
6. Untuk memasang seperti aplikasi di Android, buka domain di Chrome → menu → Add to Home screen / Install app.


## Pembaruan portal pekerja dan withdrawal
- Komisi referral dibuat satu kali ketika admin menyelesaikan order (`COMPLETED`), bukan saat bukti pembayaran baru diterima.
- Persentase komisi dibaca dari `StoreSettings` dengan key `worker_commission_percent`; nilai default 10% jika belum diatur. Nilai dibatasi 0–50%.
- Pekerja dapat mengajukan penarikan minimal Rp10.000 melalui transfer bank atau e-wallet.
- Admin meninjau pengajuan di `/admin/withdrawals` dan dapat memproses, menandai dibayar, atau menolak.
- Saldo yang sedang diajukan atau sudah dibayar tidak dapat diajukan ulang.

## Catatan validasi
Paket ini telah diperiksa struktur ZIP-nya. Build Next.js belum dapat dijalankan di lingkungan penyusunan karena instalasi dependency tidak selesai; jalankan `npm install`, `npm run typecheck`, `npm run lint`, dan `npm run build` sebelum deploy. Uji alur referral → order selesai → komisi → withdrawal di database staging terlebih dahulu.

## Perbaikan lanjutan (10 Desember 2026)
- Preview bukti transfer admin menormalisasi data file dari Mongoose/BSON sebelum dikirim, memvalidasi MIME type yang boleh ditampilkan, dan mengirim panjang konten yang tepat. Ini ditujukan untuk memperbaiki preview gambar/PDF yang sebelumnya tampil sebagai gambar rusak.
- Input stok memecah isi berdasarkan baris baru Windows maupun Unix (`CRLF`/`LF`). Setiap baris menjadi satu record stok terenkripsi; sebelumnya pemisah baris dapat terbaca keliru.
- Halaman pelacakan pesanan sudah menampilkan daftar produk, kuantitas, nilai item, status pembayaran, dan akses digital setelah pembayaran disetujui.
- Penyegaran gaya global: tipografi sistem lebih konsisten, latar belakang berlapis yang lebih halus, fokus keyboard terlihat, serta transisi kontrol yang lebih rapi dan tetap responsif.

## Batasan yang perlu diketahui
- Stok saat ini dipisahkan per record akun, tetapi model katalog belum memiliki entitas varian dengan harga/stok terpisah. Jangan menganggap variasi seperti 1 bulan/3 bulan sebagai stok terpisah sebelum fitur varian ditambahkan secara menyeluruh ke katalog, checkout, reservasi, dan pengiriman.
- Build belum berhasil diverifikasi di lingkungan ini karena `npm install` tidak selesai dalam batas waktu. Jalankan pemeriksaan build sebelum deploy dan uji preview bukti di staging.


## UX refinement update
- Navigasi bawah storefront kini menyediakan akses langsung ke Riwayat Pesanan.
- Checkout pada layar ponsel tampil sebagai bottom sheet yang dapat discroll, dengan ringkasan dan total tetap jelas.
- Portal pekerja mendapat navigasi cepat untuk dashboard, penarikan, dan pesanan referral.
- Penyempurnaan CSS global untuk input mobile (mencegah auto-zoom iOS), fokus aksesibilitas, reduced-motion, dan safe-area.
- Tidak ada perubahan pada skema database atau aturan pembayaran/stok pada pembaruan UI ini.


## Product variants and storefront refresh (11 Desember 2026)
- Produk baru dapat memiliki beberapa varian/paket, masing-masing dengan nama, durasi, dan harga sendiri.
- Stok akun disimpan berdasarkan pasangan produk + varian. Checkout memvalidasi harga dan ketersediaan dari database, lalu hanya mereservasi stok varian yang dipilih.
- Detail pesanan menyimpan nama varian dan harga saat checkout agar riwayat tetap konsisten meski harga katalog berubah.
- Produk lama tanpa varian tetap didukung sebagai paket standar; stok lama tanpa variantId tetap dapat dipakai melalui fallback kompatibilitas.
- Katalog menampilkan pilihan paket, harga, dan stok langsung pada kartu produk. Bila tidak ada gambar khusus, kartu menampilkan monogram brand otomatis dari nama produk (bukan logo merek resmi).
- Halaman manajemen produk menyediakan form varian dinamis dan input stok per varian. Dashboard admin/pekerja mendapat penyegaran visual.
- Jalankan typecheck/build dan uji checkout di staging sebelum production. Periksa data varian dan stok sebelum mengubah produk lama.
