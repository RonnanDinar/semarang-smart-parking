# Alur Scan QR Dummy Mitra Parkir

Versi ini diperbaiki dari file Midtrans Dummy yang sebelumnya sudah jalan.

## Alur User

1. User pilih lokasi dan slot parkir.
2. Saat klik booking, muncul konfirmasi pemesanan.
3. Setelah konfirmasi, user langsung diarahkan ke halaman Status Parkir:
   `/user-status?bookingId=...`
4. QR Masuk langsung tampil walaupun belum bayar.
5. QR Masuk berlaku 15 menit.
6. QR tidak berubah tiap detik karena token QR disimpan di database.
7. User menunjukkan QR Masuk ke mitra parkir.
8. Setelah mitra konfirmasi masuk, status booking menjadi `Berjalan` dan slot menjadi `Terisi`.
9. User melakukan pembayaran Midtrans Dummy.
10. Setelah pembayaran settlement dummy, QR Keluar aktif.
11. User menunjukkan QR Keluar ke mitra/petugas parkir.
12. Mitra konfirmasi keluar, booking menjadi `Selesai` dan slot kembali `Kosong`.

## Alur Mitra

Buka halaman:

```text
/partner/scan-qr
```

atau:

```text
/partner/gate-scanner
```

Mitra bisa:

- memilih booking aktif dari dropdown,
- klik QR Masuk atau QR Keluar,
- klik Scan QR Dummy,
- melihat detail user, lokasi, dan slot,
- klik Konfirmasi Masuk,
- klik Konfirmasi Keluar.

## Catatan Database

Database SQL ada di:

```text
database/smart_parking_semarang.sql
```

Kolom QR yang ditambahkan di tabel bookings:

- `entry_qr_token`
- `exit_qr_token`
- `booking_expired_at`
- `checked_in_at`
- `checked_out_at`

Kalau database lama sudah terlanjur dipakai, server akan mencoba menambahkan kolom tersebut otomatis saat `npm run dev` dijalankan.

## Cara Menjalankan

```powershell
npm install --registry=https://registry.npmjs.org/
npm run dev
```

Jika masih ada data lama yang membuat status kacau, import ulang file SQL dari folder database.
