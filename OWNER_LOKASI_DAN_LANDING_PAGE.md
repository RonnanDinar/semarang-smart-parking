# Revisi Owner Per Lokasi dan Halaman Index Promosi

## Halaman awal promosi

Halaman index sekarang berada di:

```text
/
```

Halaman ini berisi promosi ParkSmart, fitur utama, lokasi demo, dan tombol masuk ke aplikasi.

Login dan daftar tetap berada di:

```text
/onboarding
```

## Owner dipisah setiap lokasi

Menu owner sekarang terdiri dari:

```text
/owner/dashboard
/owner/locations
/owner/locations/:id
/owner/partners
/owner/finance
```

### 1. Ringkasan Owner

```text
/owner/dashboard
```

Berisi ringkasan semua lokasi dan filter lokasi. Owner bisa memilih:

```text
Semua Lokasi
Parkir Simpang Lima
Lawang Sewu
Tugu Muda
Kota Lama
```

### 2. Laporan Setiap Lokasi

```text
/owner/locations
```

Berisi kartu setiap lokasi dengan data:

- total slot
- slot kosong
- slot terisi
- slot dipesan
- pendapatan lokasi
- mitra pemilik lokasi
- tarif per jam

### 3. Detail Lokasi

```text
/owner/locations/:id
```

Berisi detail khusus satu lokasi:

- status slot
- daftar slot
- pendapatan total
- pendapatan bulan ini
- bagian owner
- riwayat transaksi lokasi tersebut

### 4. Keuangan Per Lokasi

```text
/owner/finance
```

Keuangan sekarang bisa difilter per lokasi. Pendapatan tidak lagi tercampur semua.

## API baru

Backend menambahkan endpoint:

```text
GET /api/owner/locations
GET /api/owner/locations/:id
```

Endpoint ini memakai tabel yang sudah ada di database:

- parking_locations
- parking_slots
- bookings
- transactions
- partners

Tidak perlu membuat database baru karena SQL tetap ada di:

```text
database/smart_parking_semarang.sql
```
