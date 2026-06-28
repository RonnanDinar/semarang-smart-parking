# Panduan ESP32 Tanpa Sensor

Folder ESP32:

```text
esp32/esp32_manual_slot_control/esp32_manual_slot_control.ino
```

Kode ini dipakai ketika ESP32 sudah ada, tetapi sensor ultrasonik belum ada. ESP32 akan membuat halaman kontrol sederhana. Dari halaman itu, status slot bisa diubah menjadi:

- Kosong
- Terisi
- Dipesan
- Rusak

Setiap perubahan dikirim ke backend aplikasi dan langsung mengubah tabel `parking_slots`.

## 1. Jalankan project

```powershell
npm install --registry=https://registry.npmjs.org/
npm run dev
```

Server berjalan di:

```text
http://localhost:3000
```

Server sudah listen ke `0.0.0.0`, jadi ESP32 bisa mengakses lewat IP laptop.

## 2. Cari IP laptop

Di PowerShell:

```powershell
ipconfig
```

Cari bagian WiFi, ambil IPv4 Address. Contoh:

```text
192.168.1.10
```

## 3. Edit kode ESP32

Buka file `.ino`, lalu ganti:

```cpp
const char* ssid = "NAMA_WIFI_KAMU";
const char* password = "PASSWORD_WIFI_KAMU";
const char* backendUrl = "http://192.168.1.10:3000/api/dummy/slot-status";
```

Jangan pakai `localhost`, karena di ESP32 `localhost` berarti ESP32 itu sendiri.

Sesuaikan slot:

```cpp
const char* deviceId = "ESP32-A01";
const char* locationId = "lawang-sewu";
const char* slotCode = "A01";
```

Nilai `locationId` dan `slotCode` harus sama dengan tabel `parking_slots`.

Contoh data awal yang tersedia:

```text
locationId: lawang-sewu, slotCode: A01
locationId: lawang-sewu, slotCode: A02
locationId: simpang-lima, slotCode: A02
locationId: simpang-lima, slotCode: B01
```

## 4. Upload ke ESP32

Di Arduino IDE:

1. Pilih board ESP32 Dev Module.
2. Pilih port ESP32.
3. Upload file `.ino`.
4. Buka Serial Monitor pada baudrate 115200.
5. Lihat IP ESP32, contoh:

```text
IP ESP32: 192.168.1.25
```

## 5. Buka kontrol ESP32

Di browser laptop atau HP yang satu WiFi:

```text
http://192.168.1.25
```

Klik tombol Kosong, Terisi, Dipesan, atau Rusak.

## 6. Cek hasil di aplikasi

Buka aplikasi:

```text
http://localhost:3000
```

Lihat halaman:

- User: slot tersedia atau penuh berubah.
- Mitra: halaman Manajemen Slot Parkir berubah.
- Admin: hardware ESP32 muncul/last ping berubah.

## 7. Jika ESP32 gagal terhubung

Periksa ini:

1. ESP32 dan laptop harus satu WiFi.
2. Backend harus memakai IP laptop, bukan localhost.
3. Windows Firewall jangan memblokir port 3000.
4. `npm run dev` harus masih berjalan.
5. `locationId` dan `slotCode` harus sesuai database.
