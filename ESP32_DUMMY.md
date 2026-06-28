# ESP32 Dummy ParkSmart

Fitur ini dipakai untuk simulasi ESP32 tanpa board fisik dan tanpa sensor.

## Cara menjalankan

1. Import database `database/smart_parking_semarang.sql` ke phpMyAdmin.
2. Jalankan aplikasi:

```powershell
npm install --registry=https://registry.npmjs.org/
npm run dev
```

3. Buka halaman:

```text
http://localhost:3000/admin/esp32-dummy
```

4. Pilih lokasi parkir, pilih slot, lalu klik status yang ingin dikirim.

## Status yang tersedia

- Kosong
- Terisi
- Dipesan
- Rusak

## Alur data

```text
Halaman ESP32 Dummy
    ↓
/api/dummy/slot-status
    ↓
parking_slots
    ↓
Tampilan user, admin, mitra, owner ikut berubah
```

## Mode otomatis

Tombol `Aktifkan Simulasi Otomatis` akan mengubah slot terpilih secara bergantian antara `Kosong` dan `Terisi` setiap beberapa detik.
