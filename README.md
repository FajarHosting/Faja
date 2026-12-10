# FAJAR STORE

Starter storefront Next.js untuk toko akun dan produk digital premium.

## Menjalankan di GitHub Codespaces

```bash
npm install
cp .env.example .env.local
npm run dev
```

Buka tab **Ports**, lalu buka port `3000`.

## Isi paket

- Next.js + TypeScript + Tailwind CSS
- Storefront responsif
- Katalog contoh akun/akses digital
- Pencarian dan filter kategori
- Keranjang sementara di browser
- Tampilan QRIS FAJAR STORE dari gambar yang diberikan

## Penting

Data produk dan stok pada halaman masih contoh frontend. QRIS yang ditampilkan adalah gambar statis yang diberikan pemilik toko. Paket ini belum membuat order server-side, upload bukti pembayaran, verifikasi pembayaran, payment gateway, autentikasi, pengiriman akun, ataupun koneksi database. Jangan gunakan untuk menerima pesanan sungguhan sebelum alur backend dan verifikasi pembayaran diimplementasikan serta diuji.

Jangan commit `.env.local` atau secret ke repository.
