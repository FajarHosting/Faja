# FAJAR STORE — Commerce MVP

Next.js 15, React 19, TypeScript, Tailwind CSS, MongoDB Atlas, Mongoose.

## Prasyarat

- Node.js 20+
- MongoDB Atlas (cluster dengan replica set untuk transaksi multi-document)
- `MONGODB_URI`
- `SESSION_SECRET` minimal 32 karakter
- `ACCOUNT_ENCRYPTION_KEY` tepat 64 karakter hex (32 byte)

Generate key:
```bash
openssl rand -hex 32
```

## Setup

```bash
npm install
cp .env.example .env
# isi MONGODB_URI, SESSION_SECRET, ACCOUNT_ENCRYPTION_KEY di .env
npm run create-admin
npm run dev
```

Jangan commit `.env`, `.env.local`, atau secret apa pun. `.env.example` hanya template.

## Admin

- Login: `/admin/login`
- Dashboard: `/admin/dashboard`
- Produk & stok: `/admin/products`
- Verifikasi pembayaran: `/admin/payments`
- Payment settings: `/admin/settings/payments`

Admin pertama dibuat secara interaktif melalui `npm run create-admin`. Script menggunakan model `User` aplikasi, bcrypt cost 12, dan menolak duplikasi admin/email/username. Password dimasukkan tanpa echo pada terminal interaktif. Jika admin sudah ada, script berhenti tanpa membuat akun baru.

## MVP yang diimplementasikan

- Storefront responsif dengan katalog yang dibaca dari MongoDB.
- Pencarian dan filter kategori.
- Keranjang dan checkout.
- Harga dihitung ulang dari Product di server.
- Order unik, token akses order, expiry, dan reservasi stok atomik dalam transaksi MongoDB.
- Pembayaran QRIS manual menggunakan aset `public/qris-fajar-store.jpg`.
- Transfer bank manual dapat dikonfigurasi dari payment settings.
- Upload bukti pembayaran privat ke MongoDB, validasi ukuran, MIME, dan signature file.
- Admin login menggunakan cookie HTTP-only bertanda HMAC.
- Dashboard statistik dari MongoDB.
- CRUD produk (create/list), penambahan stok akun terenkripsi AES-256-GCM.
- Review pembayaran manual, audit log, ledger komisi referral Rp500 dengan unique order.
- Referral melalui `/ref/KODE`.

## Status / batasan yang diketahui

- Pembayaran QRIS dan transfer masih manual. Tidak ada verifikasi otomatis terhadap rekening/merchant.
- Payment gateway Midtrans/Xendit belum terhubung; belum ada API credentials/webhook provider.
- Delivery kredensial kepada customer belum diimplementasikan sebagai portal aman. Saat pembayaran disetujui, stok reserved ditandai sold; admin masih perlu mengirim akses melalui prosedur operasional terpisah. Jangan menandai order selesai sebelum akses benar-benar dikirim.
- Worker dashboard, payroll, withdrawal, customer login/history, refund, kupon, upload gambar produk, edit/delete produk, serta konfigurasi notifikasi belum termasuk MVP ini.
- Bukti pembayaran tersimpan sebagai Buffer di MongoDB. Untuk skala lebih besar, pindahkan ke object storage privat dengan signed access.
- Rate limiting saat ini belum memakai shared store; deploy multi-instance memerlukan Redis/provider rate limiter.
- Session cookie admin MVP; belum ada MFA, session revocation store, atau CSRF token khusus. SameSite=Lax dan cookie HTTP-only/secure digunakan.
- Expired reservation dibersihkan saat checkout berikutnya. Untuk production, pasang scheduled worker/cron.
- Backup Atlas harus dikonfigurasi pada Atlas atau backup provider terpisah; aplikasi tidak mengklaim backup otomatis telah aktif.

## Environment variables

| Variable | Keterangan |
|---|---|
| `MONGODB_URI` | URI MongoDB Atlas existing |
| `SESSION_SECRET` | HMAC session signing secret, min. 32 karakter |
| `APP_URL` | Base URL deployment |
| `ACCOUNT_ENCRYPTION_KEY` | 32-byte AES key dalam 64 karakter hex |
| `PAYMENT_PROOF_MAX_BYTES` | Batas upload (default API: 5 MB) |

## Catatan database

Aplikasi tidak menghapus database atau collection existing. Mongoose memakai collection dengan nama model standar dan membuat index melalui schema. Pastikan URI menunjuk database existing yang benar. Transaksi checkout membutuhkan deployment MongoDB yang mendukung transaction (Atlas replica set).

## Operasional

```bash
npm run dev
npm run typecheck
npm run lint
npm run build
```

QRIS original tetap disimpan di `public/qris-fajar-store.jpg`.
