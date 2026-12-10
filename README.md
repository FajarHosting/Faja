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

Jangan commit `.env`, `.env.local`, atau secret apa pun. `.env.example` hanya template. File `.env` berisi konfigurasi/secrets koneksi aplikasi, bukan katalog atau isi produk website; data produk, stok, dan akun disimpan di MongoDB.

## Admin

- Login: `/admin/login`
- Dashboard: `/admin/dashboard`
- Produk & stok: `/admin/products`
- Verifikasi pembayaran: `/admin/payments`
- Payment settings: `/admin/settings/payments`

Admin pertama dibuat secara interaktif melalui `npm run create-admin`. Script menggunakan model `User` aplikasi, bcrypt cost 12, dan menolak duplikasi admin/email/username. Password hanya diterima dari terminal TTY dengan input tersembunyi. Mode non-interaktif ditolak agar password tidak tercetak ke log. Jika admin sudah ada, script berhenti tanpa membuat akun baru.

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
- Setelah admin memverifikasi pembayaran, order masuk PROCESSING dan stok reservasi menjadi SOLD. Admin tetap harus mengirim akses melalui kanal operasional yang disetujui, lalu menandai order COMPLETED. Setelah itu customer yang memiliki token akses dapat melihat kredensial melalui endpoint privat. Token dikirim pada Authorization header, bukan URL; token disimpan di sessionStorage browser selama sesi aktif.
- Worker dashboard, payroll, withdrawal, customer login/history, refund, kupon, upload gambar produk, edit/delete produk, serta konfigurasi notifikasi belum termasuk MVP ini.
- Bukti pembayaran tersimpan sebagai Buffer di MongoDB. Untuk skala lebih besar, pindahkan ke object storage privat dengan signed access.
- Rate limiting terdistribusi belum diterapkan; deploy multi-instance memerlukan Redis/provider rate limiter. Jangan membuka operasional publik tanpa perlindungan abuse tambahan.
- Session cookie admin MVP; belum ada MFA atau session revocation store. Cookie memakai HTTP-only, SameSite=Lax, Secure di production. Tambahkan pemeriksaan Origin/CSRF dan rate limiting terdistribusi sebelum trafik publik.
- Expired reservation dibersihkan saat checkout berikutnya. Untuk production, pasang scheduled worker/cron.
- Backup Atlas harus dikonfigurasi pada Atlas atau backup provider terpisah; aplikasi tidak mengklaim backup otomatis telah aktif.

## Environment variables

| Variable | Keterangan |
|---|---|
| `MONGODB_URI` | URI MongoDB Atlas existing |
| `SESSION_SECRET` | HMAC session signing secret, min. 32 karakter |
| `APP_URL` | Base URL deployment |
| `ACCOUNT_ENCRYPTION_KEY` | 32-byte AES key dalam 64 karakter hex |
| `PAYMENT_PROOF_MAX_BYTES` | Batas upload (default API: 4 MiB) |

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


## Vercel deployment

1. Import repository ke Vercel dan pilih framework Next.js.
2. Atur Node.js runtime ke 20.x atau lebih baru.
3. Tambahkan environment variables pada masing-masing scope Preview dan Production. Gunakan database staging untuk Preview dan URI database existing untuk Production.
4. Required at runtime:
   - `MONGODB_URI`
   - `SESSION_SECRET`
   - `ACCOUNT_ENCRYPTION_KEY`
   - `APP_URL`
   - `PAYMENT_PROOF_MAX_BYTES` (opsional; dibatasi maksimal 4 MiB oleh endpoint)
5. Tidak ada environment variable secret yang dibutuhkan saat build; koneksi Atlas dilakukan ketika route runtime dipanggil.
6. Deploy ulang setelah environment variables disimpan.

`npm run create-admin` dijalankan manual dari Codespaces/terminal dengan URI database Production yang benar, bukan dari build/deploy Vercel.

## Secret recovery

ZIP source yang diterima mengandung file `.env`. File tersebut tidak disertakan dalam paket recovery dan tidak boleh di-commit. Karena tidak tersedia metadata Git di ZIP, status apakah `.env` pernah masuk Git tracking/history tidak dapat dipastikan.

Jika file itu pernah di-push ke remote, segera:
- Rotasi password/user MongoDB Atlas dan buat URI baru.
- Ganti `SESSION_SECRET`.
- Ganti `ACCOUNT_ENCRYPTION_KEY` hanya setelah merencanakan re-enkripsi seluruh credential inventory lama; mengganti key begitu saja akan membuat data lama tidak dapat didekripsi.
- Hapus `.env` dari index dengan `git rm --cached .env` dan bersihkan history memakai `git filter-repo` sebelum force-push terkoordinasi.
- Pastikan `.env.example` tetap berisi placeholder, bukan nilai asli.

Jangan menjalankan bootstrap atau pengujian destruktif terhadap database production. Validasi koneksi, index, transaksi, dan checkout terlebih dahulu pada database staging/cluster yang sama-sama mendukung replica set.


## Repository secret incident checklist

The uploaded archive contained a `.env` file. This recovery copy removes that file and includes only `.env.example`. The archive does not contain `.git`, so Git tracking/history cannot be inspected or rewritten from this ZIP. The repository owner must run these commands in the actual clone:

```bash
git ls-files .env .env.local
git rm --cached --ignore-unmatch .env .env.local
git add .gitignore .env.example
git commit -m "Remove environment secrets from tracking"
```

If `.env` was ever pushed to a remote, removing it from the latest commit is not enough. Rotate affected credentials first. To purge history, coordinate a `git filter-repo` rewrite and force-push with all collaborators; this rewrites commit IDs and requires everyone to re-clone or carefully reset. Do not paste secret values into issue reports or logs.

Required Vercel runtime variables:
- `MONGODB_URI`
- `SESSION_SECRET`
- `APP_URL`
- `ACCOUNT_ENCRYPTION_KEY`
- `PAYMENT_PROOF_MAX_BYTES` (optional; default 5 MiB)

No secret is required during static compilation by design; routes read secrets at runtime. Configure Preview and Production separately. Preview should use a staging database, not the live store database.

`ACCOUNT_ENCRYPTION_KEY` rotation is a data migration, not a routine secret refresh. Keep the old key available to a controlled migration process, decrypt and re-encrypt each inventory credential, verify decryption with the new key, then switch runtime configuration. Never replace the key before a verified migration.


## Build recovery note (2026-12-10)

The source was updated to replace explicit `any` annotations with DTO/interface types in the reported storefront, admin, and delivery areas, and internal route navigation uses `next/link`. Obvious unused imports in the storefront and product page were removed.

A `package-lock.json` could not be generated in this environment: the online package-lock generation timed out while resolving the npm registry, and offline generation failed with `ENOTCACHED`. Do not hand-author a fake lockfile. In GitHub Codespaces, run:

```bash
npm install --no-audit --no-fund
npm ci
npm run typecheck
npm run lint
npm run build
```

`npm ci` requires a committed lockfile. The local typecheck attempt could parse the edited TS/TSX files after syntax fixes, but could not complete semantic validation because dependencies and Node type declarations were not installed. ESLint and Next.js build could not run because their executables were absent. A successful Vercel deployment has not been verified.

The supplied ZIP has no `.git` metadata, so this recovery cannot inspect or modify the repository index/history. In the actual GitHub Codespace, check tracking with `git ls-files .env .env.local`; if listed, untrack them using `git rm --cached --ignore-unmatch .env .env.local` and commit. If secrets were pushed, rotate them and coordinate a history rewrite (`git filter-repo` followed by force-push) with collaborators.


## Final ESLint / deployment recovery notes

This source snapshot's last reported ESLint issue was the customer field access in `src/app/page.tsx`. Customer fields are now modeled as `Customer`, and the checkout inputs are rendered from a `CustomerField[]` whose `key` is `keyof Customer`. `updateCustomer` is generic over that key type, so updating one field preserves the others and the checkout request still sends the complete `customer` object.

Unused `QUICK_ITEMS` and `DeliveryInventory` declarations were removed. Delivery decryption and authorization logic were left intact.

### Environment file recovery

The supplied ZIP included a `.env` file. It was deliberately excluded from this sanitized recovery package; no secret values are copied into this package. `.env.example` contains blank placeholders only. `.gitignore` excludes `.env` and `.env.*` while allowing `.env.example`.

The ZIP does not include `.git`, so it is impossible to inspect the Git index or rewrite remote history from this archive. The GitHub repository screenshot shows `.env` in the repository file listing, so treat its contents as exposed and rotate relevant credentials. In the real Codespace clone, preserve the local file while removing it from tracking:

```bash
git ls-files --error-unmatch .env
git rm --cached --ignore-unmatch .env
git add .gitignore .env.example
git commit -m "Stop tracking environment secrets"
git push
```

If `.env` appeared in earlier commits, a normal commit does not remove it from history. After rotating exposed credentials, coordinate a history rewrite with all collaborators:

```bash
git filter-repo --path .env --invert-paths
git push --force --all
git push --force --tags
```

Force-push is required only for the history rewrite, not for a normal untracking commit. Coordinate it first because it rewrites commit IDs and collaborators must re-clone or reset. Never paste the old or new secret values into chat, logs, or tickets.

Do not rotate `ACCOUNT_ENCRYPTION_KEY` as a routine secret reset. Existing encrypted inventory can become permanently unreadable. If it is confirmed exposed, first build a controlled migration that can decrypt with the old key and re-encrypt with a new key, verify every record, and only then switch the application key. Preserve a protected backup of the old key until migration verification is complete.

### Lockfile and verification status for this archive

The uploaded archive did not contain `package-lock.json`. An attempt to generate it could not reach the npm registry in this execution environment, and the npm cache contains no cached dependency metadata. A lockfile must not be fabricated by hand. Generate and commit it in GitHub Codespaces or another environment with registry access:

```bash
npm install --package-lock-only --ignore-scripts --no-audit --no-fund
npm ci
npm run typecheck
npm run lint
npm run build
```

The source-only scan after the targeted fixes found no explicit `any` annotations and no `eslint-disable` directives. The full TypeScript, ESLint, and Next.js production checks remain unverified because the ZIP has no installed dependencies and registry access timed out. A Vercel deployment is not claimed as successful.


## Vercel build follow-up (a5124b8)

The latest Vercel log reported two source issues:
- `src/app/admin/dashboard/page.tsx`: the empty-object fallback for `stats` caused TypeScript to infer `{}`. It now uses an explicitly typed `DashboardStats` fallback with zero values.
- `src/app/page.tsx`: `setCustomer` was unused because the `updateCustomer` helper was missing from the deployed source. The helper has been added and updates one typed `keyof Customer` field while preserving the other customer fields.

`.env.example` is supplied with blank placeholders. The `.env` file from the uploaded archive was excluded from this recovery ZIP. The uploaded archive did not include `package-lock.json`; lockfile generation could not complete because npm registry resolution timed out in this environment. Therefore `npm ci`, `npm run typecheck`, `npm run lint`, and `npm run build` have not been verified here. Run them in Codespaces after npm registry access is available.
