# Implementasi MVP dan tindak lanjut

## Sudah dibangun pada paket ini
1. Storefront baru dengan katalog live dari MongoDB.
2. MongoDB models dan koneksi.
3. Admin bootstrap, login, logout, dan protected API.
4. Produk create/list dan inventory encrypted stock insert.
5. Checkout server-side dengan server pricing, unique order, access token, payment record, expiry, referral attribution, inventory reservation dalam MongoDB transaction.
6. QRIS manual dan transfer bank settings.
7. Bukti pembayaran privat di MongoDB dengan validation.
8. Admin payment review, stock sold transition, commission ledger idempotency, audit log.
9. Admin dashboard metrics.

## Belum production-ready / next
- Fulfillment portal yang mengirim kredensial terenkripsi ke customer hanya setelah payment paid.
- Worker management, worker dashboard, payroll, withdrawal.
- Admin product update/delete, customer management, order state management, refunds.
- Midtrans/Xendit adapter konkret dan webhook signature.
- Rate limit shared store, CSRF token, MFA, revocable server-side sessions.
- Background job expiry, notification delivery, offsite backup/restore drill.
- Automated test suite dan browser/mobile E2E.

## Quality gates
Jalankan `npm run typecheck`, `npm run lint`, `npm run build` setelah dependency terpasang. Lakukan checkout dan review test di Atlas staging sebelum menerima uang sungguhan.
