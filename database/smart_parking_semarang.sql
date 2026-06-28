CREATE DATABASE IF NOT EXISTS smart_parking_semarang CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smart_parking_semarang;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS hardware_devices;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS parking_slots;
DROP TABLE IF EXISTS parking_locations;
DROP TABLE IF EXISTS partners;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  phone VARCHAR(30) NULL,
  password VARCHAR(120) NOT NULL,
  role ENUM('user','admin','partner','owner') NOT NULL DEFAULT 'user',
  partner_id VARCHAR(20) NULL,
  vehicle_plate VARCHAR(20) DEFAULT 'H 1234 RD',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE partners (
  id VARCHAR(20) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  contact VARCHAR(120) NOT NULL,
  revenue INT NOT NULL DEFAULT 0,
  split INT NOT NULL DEFAULT 20,
  slots INT NOT NULL DEFAULT 0,
  status ENUM('Aktif','Non-Aktif') NOT NULL DEFAULT 'Aktif',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE parking_locations (
  id VARCHAR(50) PRIMARY KEY,
  partner_id VARCHAR(20) NOT NULL,
  name VARCHAR(120) NOT NULL,
  address VARCHAR(255) NULL,
  lat DECIMAL(10,7) NOT NULL,
  lng DECIMAL(10,7) NOT NULL,
  distance_km DECIMAL(4,1) NOT NULL DEFAULT 0.0,
  image TEXT NULL,
  hourly_rate INT NOT NULL DEFAULT 5000,
  rating DECIMAL(2,1) NOT NULL DEFAULT 4.8,
  is_open_24h TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_locations_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE parking_slots (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  location_id VARCHAR(50) NOT NULL,
  code VARCHAR(20) NOT NULL,
  zone VARCHAR(10) NOT NULL,
  status ENUM('Kosong','Terisi','Dipesan','Rusak') NOT NULL DEFAULT 'Kosong',
  user_id INT UNSIGNED NULL,
  plate_number VARCHAR(20) NULL,
  check_in_time DATETIME NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_slot_per_location (location_id, code),
  CONSTRAINT fk_slots_location FOREIGN KEY (location_id) REFERENCES parking_locations(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_slots_user FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE bookings (
  id VARCHAR(30) PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  location_id VARCHAR(50) NOT NULL,
  slot_id INT UNSIGNED NOT NULL,
  slot_code VARCHAR(20) NOT NULL,
  status ENUM('Dipesan','Berjalan','Belum Bayar','Selesai','Dibatalkan') NOT NULL DEFAULT 'Dipesan',
  start_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  end_time DATETIME NULL,
  amount INT NOT NULL DEFAULT 0,
  payment_method VARCHAR(30) NULL,
  entry_qr_token VARCHAR(100) NULL,
  exit_qr_token VARCHAR(100) NULL,
  booking_expired_at DATETIME NULL,
  checked_in_at DATETIME NULL,
  checked_out_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_bookings_location FOREIGN KEY (location_id) REFERENCES parking_locations(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_bookings_slot FOREIGN KEY (slot_id) REFERENCES parking_slots(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE transactions (
  id VARCHAR(30) PRIMARY KEY,
  booking_id VARCHAR(30) NULL,
  user_id INT UNSIGNED NULL,
  partner_id VARCHAR(20) NOT NULL,
  location_id VARCHAR(50) NOT NULL,
  user_name VARCHAR(100) NOT NULL,
  user_email VARCHAR(120) NULL,
  slot_code VARCHAR(20) NOT NULL,
  type ENUM('Parkir','Pendapatan Kotor','Settlement Mitra') NOT NULL DEFAULT 'Parkir',
  amount INT NOT NULL DEFAULT 0,
  status ENUM('Berlangsung','Belum Bayar','Selesai','Diproses','Dibatalkan') NOT NULL DEFAULT 'Berlangsung',
  payment_method VARCHAR(30) NULL,
  midtrans_order_id VARCHAR(80) NULL,
  midtrans_token VARCHAR(120) NULL,
  midtrans_redirect_url TEXT NULL,
  midtrans_expired_at DATETIME NULL,
  payment_code VARCHAR(80) NULL,
  time_in DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  time_out DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_transactions_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_transactions_user FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_transactions_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_transactions_location FOREIGN KEY (location_id) REFERENCES parking_locations(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE hardware_devices (
  id VARCHAR(30) PRIMARY KEY,
  location_id VARCHAR(50) NOT NULL,
  device_name VARCHAR(80) NOT NULL,
  type ENUM('Sensor Ultrasonik','ESP32','Kamera','Gate Scanner') NOT NULL,
  status ENUM('Online','Offline','Maintenance') NOT NULL DEFAULT 'Online',
  battery INT NOT NULL DEFAULT 100,
  signal_strength INT NOT NULL DEFAULT 100,
  last_ping DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_hardware_location FOREIGN KEY (location_id) REFERENCES parking_locations(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE notifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO users (name, email, phone, password, role, partner_id, vehicle_plate) VALUES
('Ronan Dinar', 'user@gmail.com', '081234567890', '123456', 'user', NULL, 'H 1234 RD'),
('Admin Smart Parking', 'admin@gmail.com', '081111111111', '123456', 'admin', NULL, 'H 0001 AD'),
('Mitra Simpang Lima', 'partner@gmail.com', '082222222222', '123456', 'partner', 'P-001', 'H 0002 MP'),
('Owner Smart Parking', 'owner@gmail.com', '083333333333', '123456', 'owner', NULL, 'H 0003 OW');

INSERT INTO partners (id, name, contact, revenue, split, slots, status) VALUES
('P-001', 'Simpang Lima Parking', 'Budi (0812345678)', 45000000, 20, 120, 'Aktif'),
('P-002', 'Lawang Sewu Area', 'Siti (0812987654)', 32000000, 20, 80, 'Aktif'),
('P-003', 'Balaikota', 'Agus (0856123412)', 15500000, 25, 40, 'Aktif'),
('P-004', 'Tugu Muda', 'Rina (0877555123)', 8200000, 20, 25, 'Non-Aktif');

INSERT INTO parking_locations (id, partner_id, name, address, lat, lng, distance_km, image, hourly_rate, rating, is_open_24h) VALUES
('simpang-lima', 'P-001', 'Parkir Simpang Lima', 'Jl. Simpang Lima, Semarang', -6.9904000, 110.4229000, 0.8, 'https://lh3.googleusercontent.com/aida-public/AB6AXuC1asBXIXm87CHq_sEnxyJu5H8AZS41BRVzChg001SqZHnKJ8tuIDH1FZnFf2bwKQjLK_3Aj6Lq8b0_93aI0i0jmFyE8n6U6eCknQNh8L76yjPFwMnj4-_Sfh3pBnNqwpM2Znt-zOmHL1atzIhvzQtykzsRa-ZvShNT8ym1omSt3y4ZWAY-VDCmZ3B4PoMGwkg9B8e48lmzRkC9meXzxo4wephj9n62QYP4WAlEifB2LLodQdMcmgxT69mulZSfi-MpTaEdkUItkq-0', 5000, 4.8, 1),
('lawang-sewu', 'P-002', 'Lawang Sewu', 'Jl. Pemuda, Semarang', -6.9839000, 110.4139000, 1.2, 'https://lh3.googleusercontent.com/aida-public/AB6AXuDPOHp6pcOSXXvxuoAj_Lpy2dCDPMCmh5Ps8cBsbFKAXcc9B7D38G7Tj-s7eLpT8s_ssIRP-58V5JWGVQhxedPB2OcT-Nts6ZRS_uiaVY1fATfXYqmg8ymjvKAj3a6tu74bfAm9JPmSJwsNLAhy_C9PK6a3V-gxBfo57B7vWnYRZfk0FILUkPmDgfOal8Yhq2QG2CRR2crY-pjAl_tzbtmJI9vO4NMGrM2wEVotrdQ4sPiHHscAlH6YHnc32mUV3qSA0TpS6P', 5000, 4.7, 1),
('tugu-muda', 'P-004', 'Tugu Muda', 'Kawasan Tugu Muda, Semarang', -6.9842000, 110.4133000, 1.5, 'https://lh3.googleusercontent.com/aida-public/AB6AXuD7plHVvK_DwQA7MjPKEeB9p6tKjFqayhdIFUTYIHmK8Z_-my2-nCjfE14wJiRKd8fyqpC84I-jb2vFvwYoygtwa6KVmjgkCj9h2H88GpdGRWHVc4LC10FPHnCUMPPFM8SL2xf_3jEpQFN0YIyz_5K9dKWzw6PIE5Vb6VxYrif1kMMuCJC4n9VPHEXC9_2Les_coXDoD-HhJsPTHGSd2vADmT-lbxCjEFluvQbxJNqchU9iHUGjKjP9Vji44AgpCJztHfYQL_WGXiQ5', 5000, 4.5, 1),
('kota-lama', 'P-003', 'Kota Lama', 'Kawasan Kota Lama, Semarang', -6.9682000, 110.4275000, 2.1, 'https://lh3.googleusercontent.com/aida-public/AB6AXuAw0ga38GPg6NA2I_MSgCicEa7toXcZx9_Y8ANdfDQC9Wp60L4_8eA9o2HwmmN7a5ubS9pXLvfjuiwIkE0HcQMW6OVH2KRhjx2g3wJQ7SBhb4OgcFZIKwdj6JYZsdxhae5xVd04uoV2yt5iXTD5saDuz9xK7pNyYXX5MWjYe6jSv-z3oFm6i2JFi2Q_moQCav2NX1r3g8YeKGjueEhXSnvnoY1QrarTMQeUg44Uo2IK7gJQkaFbs6OVhaODse2uu43eZwpVLQbmHp4l', 4000, 4.6, 1);

INSERT INTO parking_slots (location_id, code, zone, status, plate_number, check_in_time) VALUES
('simpang-lima','A01','A','Terisi','H 8877 BS', NOW() - INTERVAL 80 MINUTE),
('simpang-lima','A02','A','Kosong',NULL,NULL),
('simpang-lima','A03','A','Terisi','H 1020 SR', NOW() - INTERVAL 30 MINUTE),
('simpang-lima','A04','A','Terisi','H 1212 DM', NOW() - INTERVAL 40 MINUTE),
('simpang-lima','A05','A','Kosong',NULL,NULL),
('simpang-lima','A06','A','Terisi','H 2345 RN', NOW() - INTERVAL 50 MINUTE),
('simpang-lima','B01','B','Kosong',NULL,NULL),
('simpang-lima','B02','B','Kosong',NULL,NULL),
('simpang-lima','B03','B','Terisi','H 9021 AJ', NOW() - INTERVAL 90 MINUTE),
('simpang-lima','B04','B','Kosong',NULL,NULL),
('simpang-lima','B05','B','Terisi','H 7711 LK', NOW() - INTERVAL 60 MINUTE),
('simpang-lima','B06','B','Kosong',NULL,NULL),
('lawang-sewu','A01','A','Kosong',NULL,NULL),
('lawang-sewu','A02','A','Kosong',NULL,NULL),
('lawang-sewu','A03','A','Terisi','H 8899 LS', NOW() - INTERVAL 20 MINUTE),
('tugu-muda','A01','A','Terisi','H 1221 TM', NOW() - INTERVAL 120 MINUTE),
('tugu-muda','A02','A','Terisi','H 1331 TM', NOW() - INTERVAL 95 MINUTE),
('kota-lama','A01','A','Kosong',NULL,NULL),
('kota-lama','A02','A','Kosong',NULL,NULL),
('kota-lama','B01','B','Terisi','H 9090 KL', NOW() - INTERVAL 15 MINUTE);

INSERT INTO bookings (id, user_id, location_id, slot_id, slot_code, status, start_time, end_time, amount, payment_method)
SELECT 'BKG-DEMO1', 1, 'lawang-sewu', id, code, 'Selesai', NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY + INTERVAL 2 HOUR, 10000, 'qris'
FROM parking_slots WHERE location_id='lawang-sewu' AND code='A01' LIMIT 1;

INSERT INTO transactions (id, booking_id, user_id, partner_id, location_id, user_name, user_email, slot_code, type, amount, status, payment_method, time_in, time_out) VALUES
('TRX-001', 'BKG-DEMO1', 1, 'P-002', 'lawang-sewu', 'Ronan Dinar', 'user@gmail.com', 'A01', 'Parkir', 10000, 'Selesai', 'qris', NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY + INTERVAL 2 HOUR),
('TRX-1008', NULL, NULL, 'P-002', 'lawang-sewu', 'Sistem', NULL, '-', 'Pendapatan Kotor', 32000000, 'Selesai', NULL, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY),
('TRX-1009', NULL, NULL, 'P-002', 'lawang-sewu', 'Sistem', NULL, '-', 'Settlement Mitra', -25600000, 'Selesai', NULL, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY),
('TRX-1010', NULL, NULL, 'P-001', 'simpang-lima', 'Sistem', NULL, '-', 'Pendapatan Kotor', 45000000, 'Selesai', NULL, NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 1 DAY),
('TRX-1011', NULL, NULL, 'P-001', 'simpang-lima', 'Sistem', NULL, '-', 'Settlement Mitra', -36000000, 'Selesai', NULL, NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 1 DAY);

INSERT INTO hardware_devices (id, location_id, device_name, type, status, battery, signal_strength, last_ping) VALUES
('ND-P1-001','simpang-lima','Sensor Slot A01','Sensor Ultrasonik','Online',98,91,NOW() - INTERVAL 1 MINUTE),
('ND-P1-002','simpang-lima','ESP32 Gateway Lantai 1','ESP32','Online',87,89,NOW() - INTERVAL 2 MINUTE),
('ND-P2-118','simpang-lima','Sensor Slot B03','Sensor Ultrasonik','Offline',0,0,NOW() - INTERVAL 30 MINUTE),
('CAM-LS-01','lawang-sewu','Kamera Gerbang Lawang Sewu','Kamera','Online',100,95,NOW() - INTERVAL 1 MINUTE),
('GATE-KL-01','kota-lama','Gate Scanner Kota Lama','Gate Scanner','Maintenance',55,72,NOW() - INTERVAL 10 MINUTE);

INSERT INTO notifications (title, message) VALUES
('Promo Lawang Sewu', 'Diskon 20% khusus akhir pekan ini.'),
('Slot Simpang Lima tersedia', 'Tersedia beberapa slot kosong di area B.'),
('Perangkat offline', 'Node ND-P2-118 tidak mengirim data selama 30 menit.');
