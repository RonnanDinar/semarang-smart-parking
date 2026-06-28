# Semarang Smart Parking - Siap Pakai Database + ESP32 Dummy

Project ini sudah tersambung ke database MySQL dan sudah disiapkan untuk demo ESP32 walaupun sensor ultrasonik belum ada.

## Fitur utama

- Login user, admin, mitra, owner.
- Data parkir dari database MySQL.
- Booking slot parkir.
- Pembayaran dan QR keluar.
- Tombol batal pesanan sebelum bayar.
- QR masuk dan QR keluar memakai QR asli.
- Deteksi lokasi pengguna dengan titik biru di peta.
- Halaman Admin, Mitra, Owner rapi dengan logout.
- Endpoint ESP32 dummy untuk mengubah status slot tanpa sensor.
- File Arduino ESP32 sudah tersedia di folder `esp32/`.

## Cara menjalankan

1. Aktifkan Apache dan MySQL di XAMPP.
2. Import database:

```text
database/smart_parking_semarang.sql
```

3. Pastikan `.env` seperti ini:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_DATABASE=smart_parking_semarang
PORT=3000
```

4. Install package:

```powershell
npm install --registry=https://registry.npmjs.org/
```

5. Jalankan project:

```powershell
npm run dev
```

6. Buka aplikasi:

```text
http://localhost:3000
```

## Akun demo

| Role | Email | Password |
|---|---|---|
| User | user@gmail.com | 123456 |
| Admin | admin@gmail.com | 123456 |
| Mitra | partner@gmail.com | 123456 |
| Owner | owner@gmail.com | 123456 |

## ESP32 tanpa sensor

Kode Arduino ada di:

```text
esp32/esp32_manual_slot_control/esp32_manual_slot_control.ino
```

Panduan lengkap ada di:

```text
ESP32_TANPA_SENSOR.md
```

ESP32 akan membuat halaman web lokal. Kamu bisa klik tombol:

- Kosong
- Terisi
- Dipesan
- Rusak

Setiap tombol akan mengirim data ke backend:

```text
POST /api/dummy/slot-status
```

Endpoint juga menerima:

```text
PATCH /api/dummy/slot-status
POST /api/iot/manual-slot-status
```

Contoh test manual dari PowerShell:

```powershell
Invoke-RestMethod `
  -Uri "http://localhost:3000/api/dummy/slot-status" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"deviceId":"ESP32-A01","locationId":"lawang-sewu","slotCode":"A01","status":"Terisi"}'
```

Ubah menjadi kosong:

```powershell
Invoke-RestMethod `
  -Uri "http://localhost:3000/api/dummy/slot-status" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"deviceId":"ESP32-A01","locationId":"lawang-sewu","slotCode":"A01","status":"Kosong"}'
```

## Catatan ESP32

ESP32 tidak bisa memakai `localhost`. Gunakan IP laptop, misalnya:

```text
http://192.168.1.10:3000/api/dummy/slot-status
```

Cari IP laptop dengan:

```powershell
ipconfig
```


## Mode ESP32 Dummy

Versi ini bisa dipakai tanpa ESP32 fisik dan tanpa sensor. Buka halaman berikut setelah menjalankan aplikasi:

```text
http://localhost:3000/admin/esp32-dummy
```

Pada halaman tersebut kamu bisa memilih lokasi parkir, slot, lalu mengubah status menjadi `Kosong`, `Terisi`, `Dipesan`, atau `Rusak`. Perubahan akan masuk ke database `parking_slots` lewat endpoint:

```text
/api/dummy/slot-status
```

Halaman ini berguna untuk simulasi alat IoT sebelum ESP32 dan sensor asli dipasang.

## Pembayaran Dummy Mirip Midtrans

Panduan pembayaran dummy tersedia di `MIDTRANS_DUMMY.md`.
