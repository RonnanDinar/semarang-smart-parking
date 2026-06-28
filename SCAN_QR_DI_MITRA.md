# Scan QR Parkir Dipindahkan ke Mitra/Partner

Fitur scan QR parkir sekarang diletakkan di panel mitra, bukan admin pusat.

## Halaman utama

```text
/partner/scan-qr
```

Alias:

```text
/partner/gate-scanner
```

Route lama admin:

```text
/admin/scan-qr
/admin/gate-scanner
```

akan diarahkan otomatis ke halaman mitra.

## Alur demo

1. User booking slot.
2. User mendapat QR Masuk.
3. Mitra buka menu **Scan QR Parkir**.
4. Mitra pilih booking user atau tempel isi QR.
5. Mitra klik **Scan QR Dummy**.
6. Sistem menampilkan lokasi dan slot booking.
7. Mitra klik **Konfirmasi Masuk**.
8. User baru bisa bayar.
9. Setelah pembayaran selesai, QR Keluar muncul.
10. Mitra scan QR Keluar dan klik **Konfirmasi Keluar**.
11. Slot kembali kosong.

Admin tetap dapat melihat data monitoring, transaksi, hardware, user, dan ESP32 Dummy, tetapi tidak digunakan untuk scan QR parkir.
