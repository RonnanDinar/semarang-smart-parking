# Pembayaran Dummy Mirip Midtrans

Versi ini tidak memakai akun Midtrans asli. Sistem hanya membuat simulasi alur pembayaran seperti Midtrans Snap.

## Alur user

1. User booking slot parkir.
2. User masuk halaman **Status Parkir**.
3. Klik **Bayar dengan Midtrans Dummy**.
4. Pilih metode pembayaran:
   - QRIS
   - GoPay
   - DANA
   - ShopeePay
   - BCA Virtual Account
   - Mandiri Virtual Account
5. Sistem membuat transaksi dummy dengan format seperti Snap Token.
6. User klik **Saya Sudah Bayar / Simulasi Settlement**.
7. Status transaksi berubah menjadi **Selesai**.
8. QR keluar baru muncul.

## Endpoint yang ditambahkan

```text
POST /api/bookings/:id/midtrans/create
GET  /api/bookings/:id/midtrans/status
POST /api/bookings/:id/midtrans/settlement
```

## Status database

Saat Snap Dummy dibuat:

```text
bookings.status = Belum Bayar
transactions.status = Diproses
```

Saat settlement disimulasikan:

```text
bookings.status = Selesai
transactions.status = Selesai
parking_slots.status = Kosong
```

## Catatan

Fitur ini hanya untuk demo tugas. QR yang tampil bisa discan, tetapi isinya hanya data transaksi dummy, bukan pembayaran asli.
