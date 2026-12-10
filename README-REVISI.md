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
