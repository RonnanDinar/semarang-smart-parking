import express, { Request, Response } from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DB_HOST = process.env.DB_HOST || "127.0.0.1";
const DB_PORT = Number(process.env.DB_PORT || 3306);
const DB_USER = process.env.DB_USER || "root";
const DB_PASSWORD = process.env.DB_PASSWORD || "";
const DB_DATABASE = process.env.DB_DATABASE || "smart_parking_semarang";

let pool: mysql.Pool | null = null;

function sendError(res: Response, error: unknown, message = "Terjadi kesalahan server") {
  console.error(error);
  res.status(500).json({ message, detail: error instanceof Error ? error.message : String(error) });
}

function dateSql(date = new Date()) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function qrSafeToken(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

function entryQrValue(row: any) {
  return `PARKSMART_ENTRY|booking=${row.id}|token=${row.entry_qr_token || ""}`;
}

function exitQrValue(row: any) {
  return `PARKSMART_EXIT|booking=${row.id}|token=${row.exit_qr_token || ""}`;
}

function parseQrValue(value: unknown) {
  const text = cleanText(value);
  const kind = text.startsWith("PARKSMART_EXIT") ? "exit" : text.startsWith("PARKSMART_ENTRY") ? "entry" : "unknown";
  const bookingMatch = text.match(/booking=([^|]+)/);
  const tokenMatch = text.match(/token=([^|]+)/);
  return {
    kind,
    bookingId: bookingMatch?.[1] || "",
    token: tokenMatch?.[1] || "",
  };
}

function toNumber(value: unknown) {
  return Number(value || 0);
}

function localDate(value: unknown) {
  if (!value) return null;
  const text = String(value).replace(" ", "T");
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

function calculateDurationMinutes(startValue: unknown, endValue?: unknown) {
  const start = localDate(startValue);
  if (!start) return 0;
  const end = endValue ? localDate(endValue) || new Date() : new Date();
  const diff = end.getTime() - start.getTime();
  return Math.max(0, Math.floor(diff / 60000));
}

function calculateParkingAmount(durationMinutes: number, hourlyRate: number) {
  const rate = Math.max(0, Number(hourlyRate || 0));
  if (durationMinutes <= 0) return rate;
  return Math.max(1, Math.ceil(durationMinutes / 60)) * rate;
}

function formatTime(value: unknown) {
  if (!value) return "-";
  const date = new Date(value as string);
  return date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

function formatDate(value: unknown) {
  if (!value) return "-";
  const date = new Date(value as string);
  return date.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
}

function requireDb(res: Response) {
  if (!pool) {
    res.status(503).json({
      message: "Database belum tersambung. Pastikan MySQL/XAMPP aktif dan konfigurasi .env sudah benar.",
    });
    return null;
  }
  return pool;
}


async function ensureColumn(table: string, column: string, ddl: string) {
  if (!pool) return;
  const [rows] = await pool.query<mysql.RowDataPacket[]>(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1`,
    [DB_DATABASE, table, column]
  );

  if (rows.length === 0) {
    await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN ${ddl}`);
  }
}

async function ensureMidtransDummyColumns() {
  await ensureColumn("transactions", "midtrans_order_id", "midtrans_order_id VARCHAR(80) NULL AFTER payment_method");
  await ensureColumn("transactions", "midtrans_token", "midtrans_token VARCHAR(120) NULL AFTER midtrans_order_id");
  await ensureColumn("transactions", "midtrans_redirect_url", "midtrans_redirect_url TEXT NULL AFTER midtrans_token");
  await ensureColumn("transactions", "midtrans_expired_at", "midtrans_expired_at DATETIME NULL AFTER midtrans_redirect_url");
  await ensureColumn("transactions", "payment_code", "payment_code VARCHAR(80) NULL AFTER midtrans_expired_at");
}

async function ensureQrGateColumns() {
  await ensureColumn("bookings", "entry_qr_token", "entry_qr_token VARCHAR(100) NULL AFTER payment_method");
  await ensureColumn("bookings", "exit_qr_token", "exit_qr_token VARCHAR(100) NULL AFTER entry_qr_token");
  await ensureColumn("bookings", "booking_expired_at", "booking_expired_at DATETIME NULL AFTER exit_qr_token");
  await ensureColumn("bookings", "checked_in_at", "checked_in_at DATETIME NULL AFTER booking_expired_at");
  await ensureColumn("bookings", "checked_out_at", "checked_out_at DATETIME NULL AFTER checked_in_at");
}

function paymentMethodName(value: unknown) {
  const method = cleanText(value || "qris").toLowerCase();
  const labels: Record<string, string> = {
    qris: "QRIS",
    gopay: "GoPay",
    dana: "DANA",
    shopeepay: "ShopeePay",
    bca_va: "BCA Virtual Account",
    mandiri_va: "Mandiri Virtual Account",
    bri_va: "BRI Virtual Account",
  };
  return labels[method] ? method : "qris";
}

function paymentType(method: string) {
  if (method.includes("_va")) return "bank_transfer";
  if (method === "qris") return "qris";
  return "e_wallet";
}

function paymentCode(method: string, orderId: string) {
  const short = orderId.replace(/[^0-9]/g, "").slice(-10).padStart(10, "0");
  if (method === "bca_va") return `8808${short}`;
  if (method === "mandiri_va") return `70012${short}`;
  if (method === "bri_va") return `BRIVA${short}`;
  if (method === "gopay") return `GOPAY-${short}`;
  if (method === "dana") return `DANA-${short}`;
  if (method === "shopeepay") return `SPAY-${short}`;
  return `QRIS-${short}`;
}

function dummyToken(orderId: string) {
  return Buffer.from(`${orderId}|parksmart|dummy-midtrans`).toString("base64url").slice(0, 48);
}

function mapPaymentPayload(row: any, status = "pending") {
  const method = paymentMethodName(row.payment_method || "qris");
  const orderId = row.midtrans_order_id || `PS-${row.id || row.booking_id}-${Date.now()}`;
  const token = row.midtrans_token || dummyToken(orderId);
  const code = row.payment_code || paymentCode(method, orderId);
  const amount = toNumber(row.amount);
  const expiredAt = row.midtrans_expired_at || dateSql(new Date(Date.now() + 15 * 60 * 1000));

  return {
    orderId,
    transactionId: row.transaction_id || row.transactionId || row.id || "-",
    bookingId: row.booking_id || row.bookingId || row.id || "-",
    token,
    redirectUrl: row.midtrans_redirect_url || `/midtrans-dummy/snap?order_id=${orderId}&token=${token}`,
    amount,
    paymentMethod: method,
    paymentType: paymentType(method),
    paymentCode: code,
    qrisPayload: `MIDTRANS_DUMMY|merchant=ParkSmart|order_id=${orderId}|amount=${amount}|method=${method}|code=${code}|token=${token}`,
    expiredAt,
    transactionStatus: status,
    fraudStatus: "accept",
    merchantName: "ParkSmart Semarang",
    customerName: row.user_name || row.userName,
    customerEmail: row.user_email || row.userEmail,
  };
}

function mapBookingPayload(row: any, overrideStatus?: string) {
  const status = overrideStatus || row.status;
  const hourlyRate = toNumber(row.hourlyRate || row.hourly_rate || 5000);
  const hasEntered = Boolean(row.checked_in_at || row.checkedInAt || status === "Berjalan" || status === "Selesai");
  const timeStart = row.checked_in_at || row.checkedInAt || row.start_time;
  const rawMinutes = typeof row.durationMinutes !== "undefined"
    ? toNumber(row.durationMinutes)
    : calculateDurationMinutes(timeStart, row.end_time);
  const minutes = hasEntered ? Math.max(0, rawMinutes) : 0;
  const paidAmount = toNumber(row.transactionAmount || row.amount);
  const estimatedAmount = paidAmount > 0 ? paidAmount : calculateParkingAmount(minutes, hourlyRate);
  const normalized = {
    ...row,
    entry_qr_token: row.entry_qr_token || row.entryQrToken || "",
    exit_qr_token: row.exit_qr_token || row.exitQrToken || "",
  };

  return {
    id: row.id,
    userId: row.user_id,
    userName: row.userName || row.user_name || row.name || "",
    userEmail: row.userEmail || row.user_email || row.email || "",
    vehiclePlate: row.vehiclePlate || row.vehicle_plate || row.plate_number || "",
    locationId: row.location_id,
    locationName: row.locationName,
    slotCode: row.slot_code,
    status,
    startTime: row.start_time,
    endTime: row.end_time,
    durationMinutes: minutes,
    estimatedAmount,
    amount: paidAmount,
    hourlyRate,
    paymentMethod: row.payment_method,
    paymentStatus: row.paymentStatus || row.transactionStatus || row.transaction_status || "Belum Bayar",
    entryQrToken: normalized.entry_qr_token,
    exitQrToken: normalized.exit_qr_token,
    entryQrValue: entryQrValue(normalized),
    exitQrValue: exitQrValue(normalized),
    bookingExpiredAt: row.booking_expired_at,
    checkedInAt: row.checked_in_at,
    checkedOutAt: row.checked_out_at,
    lat: Number(row.lat),
    lng: Number(row.lng),
  };
}

function cleanText(value: unknown) {
  return String(value || "").trim();
}

function cleanEmail(value: unknown) {
  return cleanText(value).toLowerCase();
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function mapUser(row: any) {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    phone: row.phone || "",
    role: row.role,
    partnerId: row.partnerId ?? row.partner_id ?? null,
    vehiclePlate: row.vehiclePlate ?? row.vehicle_plate ?? "",
  };
}

async function initDatabase() {
  const root = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    multipleStatements: true,
  });

  await root.query(`CREATE DATABASE IF NOT EXISTS \`${DB_DATABASE}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await root.end();

  pool = mysql.createPool({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_DATABASE,
    dateStrings: true,
    waitForConnections: true,
    connectionLimit: 10,
    multipleStatements: true,
  });

  const sqlPath = path.join(__dirname, "database", "smart_parking_semarang.sql");
  if (fs.existsSync(sqlPath)) {
    const [rows] = await pool.query<mysql.RowDataPacket[]>("SHOW TABLES LIKE 'users'");
    if (rows.length === 0) {
      const sql = fs.readFileSync(sqlPath, "utf8");
      await pool.query(sql);
      console.log("Database smart_parking_semarang berhasil dibuat dan diisi data awal.");
    }
    await ensureMidtransDummyColumns();
    await ensureQrGateColumns();
  }
}

function mapLocation(row: any) {
  const slots = toNumber(row.slots);
  return {
    id: row.id,
    partnerId: row.partner_id,
    name: row.name,
    address: row.address,
    status: slots > 0 ? "Tersedia" : "Penuh",
    slots,
    totalSlots: toNumber(row.total_slots),
    occupiedSlots: toNumber(row.occupied_slots),
    distance: Number(row.distance_km),
    lat: Number(row.lat),
    lng: Number(row.lng),
    image: row.image,
    hourlyRate: toNumber(row.hourly_rate),
    rating: Number(row.rating),
    isOpen24h: Boolean(row.is_open_24h),
  };
}

async function cleanupExpiredBookings(conn: mysql.Pool | mysql.PoolConnection) {
  await conn.query(`
    UPDATE parking_slots s
    JOIN bookings b ON b.slot_id = s.id
    SET s.status = 'Kosong', s.user_id = NULL, s.plate_number = NULL, s.check_in_time = NULL
    WHERE b.status = 'Dipesan'
      AND b.booking_expired_at IS NOT NULL
      AND b.booking_expired_at < NOW()
  `);
  await conn.query(`
    UPDATE transactions t
    JOIN bookings b ON b.id = t.booking_id
    SET t.status = 'Dibatalkan', t.time_out = NOW()
    WHERE b.status = 'Dipesan'
      AND b.booking_expired_at IS NOT NULL
      AND b.booking_expired_at < NOW()
      AND t.status <> 'Selesai'
  `);
  await conn.query(`
    UPDATE bookings
    SET status = 'Dibatalkan', end_time = NOW()
    WHERE status = 'Dipesan'
      AND booking_expired_at IS NOT NULL
      AND booking_expired_at < NOW()
  `);
}

async function fetchBookingById(conn: mysql.Pool | mysql.PoolConnection, id: string) {
  const [rows] = await conn.query<mysql.RowDataPacket[]>(`
    SELECT b.*, l.name AS locationName, l.lat, l.lng, l.hourly_rate AS hourlyRate,
      u.name AS userName, u.email AS userEmail, u.vehicle_plate AS vehiclePlate,
      t.status AS paymentStatus, t.amount AS transactionAmount, t.payment_method AS transactionPaymentMethod,
      CASE
        WHEN b.checked_in_at IS NULL THEN 0
        ELSE TIMESTAMPDIFF(MINUTE, b.checked_in_at, COALESCE(b.end_time, NOW()))
      END AS durationMinutes
    FROM bookings b
    JOIN parking_locations l ON l.id = b.location_id
    JOIN users u ON u.id = b.user_id
    LEFT JOIN transactions t ON t.booking_id = b.id
    WHERE b.id = ?
    LIMIT 1
  `, [id]);
  return rows[0] || null;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  try {
    await initDatabase();
  } catch (error) {
    console.error("Gagal menyambungkan database. Aplikasi tetap berjalan, tetapi API database akan mengembalikan error.", error);
  }

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, database: Boolean(pool), app: "Smart Parking Semarang" });
  });


  const updateManualSlotStatus = async (req: Request, res: Response) => {
    try {
      const db = requireDb(res);
      if (!db) return;

      const {
        deviceId = "ESP32-DUMMY",
        locationId,
        slotCode,
        status,
        battery = 100,
        signalStrength = 100,
      } = req.body;

      const allowedStatuses = ["Kosong", "Terisi", "Dipesan", "Rusak"];

      if (!locationId || !slotCode || !status) {
        return res.status(400).json({
          message: "locationId, slotCode, dan status wajib dikirim.",
        });
      }

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: "Status hanya boleh Kosong, Terisi, Dipesan, atau Rusak.",
        });
      }

      const [slots] = await db.query<mysql.RowDataPacket[]>(
        "SELECT id, status FROM parking_slots WHERE location_id = ? AND code = ? LIMIT 1",
        [locationId, slotCode]
      );

      if (slots.length === 0) {
        return res.status(404).json({
          message: `Slot ${slotCode} pada lokasi ${locationId} tidak ditemukan.`,
        });
      }

      const slot = slots[0];
      const deviceName = `ESP32 Manual ${slotCode}`;

      await db.query(
        `
        INSERT INTO hardware_devices
          (id, location_id, device_name, type, status, battery, signal_strength, last_ping)
        VALUES
          (?, ?, ?, 'ESP32', 'Online', ?, ?, NOW())
        ON DUPLICATE KEY UPDATE
          location_id = VALUES(location_id),
          device_name = VALUES(device_name),
          type = 'ESP32',
          status = 'Online',
          battery = VALUES(battery),
          signal_strength = VALUES(signal_strength),
          last_ping = NOW()
        `,
        [
          String(deviceId).slice(0, 30),
          locationId,
          deviceName,
          Math.max(0, Math.min(100, Number(battery || 100))),
          Number(signalStrength || 100),
        ]
      );

      if (status === "Kosong") {
        await db.query(
          `
          UPDATE parking_slots
          SET
            status = 'Kosong',
            user_id = NULL,
            plate_number = NULL,
            check_in_time = NULL
          WHERE id = ?
          `,
          [slot.id]
        );
      } else if (status === "Terisi") {
        await db.query(
          `
          UPDATE parking_slots
          SET
            status = 'Terisi',
            check_in_time = COALESCE(check_in_time, NOW())
          WHERE id = ?
          `,
          [slot.id]
        );

        await db.query(
          `
          UPDATE bookings
          SET status = 'Berjalan'
          WHERE slot_id = ?
            AND status = 'Dipesan'
          ORDER BY created_at DESC
          LIMIT 1
          `,
          [slot.id]
        );
      } else if (status === "Rusak") {
        await db.query(
          `
          UPDATE parking_slots
          SET
            status = 'Rusak',
            user_id = NULL,
            plate_number = NULL,
            check_in_time = NULL
          WHERE id = ?
          `,
          [slot.id]
        );
      } else {
        await db.query(
          "UPDATE parking_slots SET status = ? WHERE id = ?",
          [status, slot.id]
        );
      }

      await db.query(
        "INSERT INTO notifications (title, message) VALUES (?, ?)",
        [
          "Update ESP32 manual",
          `Slot ${slotCode} di ${locationId} diubah menjadi ${status} melalui ESP32.`,
        ]
      );

      res.json({
        ok: true,
        message: `Slot ${slotCode} berhasil diubah menjadi ${status}.`,
        deviceId,
        locationId,
        slotCode,
        status,
        updatedAt: dateSql(),
      });
    } catch (error) {
      sendError(res, error, "Gagal mengubah status slot dari ESP32.");
    }
  };

  app.patch("/api/dummy/slot-status", updateManualSlotStatus);
  app.post("/api/dummy/slot-status", updateManualSlotStatus);
  app.post("/api/iot/manual-slot-status", updateManualSlotStatus);

  app.post("/api/auth/login", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const email = cleanEmail(req.body.email);
      const password = cleanText(req.body.password);

      if (!email || !password) {
        return res.status(400).json({ message: "Email dan katasandi wajib diisi." });
      }

      const [rows] = await db.query<mysql.RowDataPacket[]>(
        "SELECT id, name, email, phone, role, partner_id AS partnerId, vehicle_plate AS vehiclePlate FROM users WHERE LOWER(email) = ? AND password = ? LIMIT 1",
        [email, password]
      );
      if (rows.length === 0) return res.status(401).json({ message: "Email atau katasandi salah." });
      res.json({ user: mapUser(rows[0]) });
    } catch (error) { sendError(res, error); }
  });

  app.post("/api/auth/register", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const name = cleanText(req.body.name);
      const email = cleanEmail(req.body.email);
      const phone = cleanText(req.body.phone);
      const password = cleanText(req.body.password);

      if (!name || !email || !phone || !password) {
        return res.status(400).json({ message: "Nama, email, nomor handphone, dan katasandi wajib diisi." });
      }

      if (name.length < 3) {
        return res.status(400).json({ message: "Nama minimal 3 karakter." });
      }

      if (!isValidEmail(email)) {
        return res.status(400).json({ message: "Format email tidak valid." });
      }

      if (password.length < 6) {
        return res.status(400).json({ message: "Katasandi minimal 6 karakter." });
      }

      const [exists] = await db.query<mysql.RowDataPacket[]>(
        "SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1",
        [email]
      );

      if (exists.length > 0) {
        return res.status(409).json({ message: "Email sudah terdaftar. Gunakan email lain atau masuk memakai akun tersebut." });
      }

      await db.query(
        "INSERT INTO users (name, email, phone, password, role, vehicle_plate) VALUES (?, ?, ?, ?, 'user', 'H 1234 RD')",
        [name, email, phone, password]
      );
      const [rows] = await db.query<mysql.RowDataPacket[]>(
        "SELECT id, name, email, phone, role, partner_id AS partnerId, vehicle_plate AS vehiclePlate FROM users WHERE LOWER(email) = ? LIMIT 1",
        [email]
      );
      res.status(201).json({ user: mapUser(rows[0]) });
    } catch (error: any) {
      if (error?.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "Email sudah terdaftar." });
      sendError(res, error, "Pendaftaran gagal disimpan ke database.");
    }
  });

  app.get("/api/users", async (_req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const [rows] = await db.query<mysql.RowDataPacket[]>(
        "SELECT id, name, email, phone, role, partner_id AS partnerId, vehicle_plate AS vehiclePlate FROM users ORDER BY id DESC"
      );
      res.json(rows.map(mapUser));
    } catch (error) { sendError(res, error, "Gagal memuat data user."); }
  });

  app.post("/api/users", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const name = cleanText(req.body.name);
      const email = cleanEmail(req.body.email);
      const phone = cleanText(req.body.phone);
      const password = cleanText(req.body.password || "123456");
      const role = cleanText(req.body.role || "user");
      const vehiclePlate = cleanText(req.body.vehiclePlate || "H 1234 RD");

      if (!name || !email || !phone || !password) {
        return res.status(400).json({ message: "Nama, email, nomor handphone, dan katasandi wajib diisi." });
      }

      if (!isValidEmail(email)) {
        return res.status(400).json({ message: "Format email tidak valid." });
      }

      if (password.length < 6) {
        return res.status(400).json({ message: "Katasandi minimal 6 karakter." });
      }

      if (!["user", "admin", "partner", "owner"].includes(role)) {
        return res.status(400).json({ message: "Role tidak valid." });
      }

      const [exists] = await db.query<mysql.RowDataPacket[]>("SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1", [email]);
      if (exists.length > 0) return res.status(409).json({ message: "Email sudah terdaftar." });

      await db.query(
        "INSERT INTO users (name, email, phone, password, role, vehicle_plate) VALUES (?, ?, ?, ?, ?, ?)",
        [name, email, phone, password, role, vehiclePlate]
      );

      const [rows] = await db.query<mysql.RowDataPacket[]>(
        "SELECT id, name, email, phone, role, partner_id AS partnerId, vehicle_plate AS vehiclePlate FROM users WHERE LOWER(email) = ? LIMIT 1",
        [email]
      );
      res.status(201).json({ user: mapUser(rows[0]) });
    } catch (error: any) {
      if (error?.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "Email sudah terdaftar." });
      sendError(res, error, "Gagal menambah user.");
    }
  });

  app.patch("/api/users/:id", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const name = cleanText(req.body.name);
      const phone = cleanText(req.body.phone);
      const vehiclePlate = cleanText(req.body.vehiclePlate || "H 1234 RD");
      const role = cleanText(req.body.role || "user");

      if (!name || !phone) {
        return res.status(400).json({ message: "Nama dan nomor handphone wajib diisi." });
      }

      if (!["user", "admin", "partner", "owner"].includes(role)) {
        return res.status(400).json({ message: "Role tidak valid." });
      }

      await db.query("UPDATE users SET name = ?, phone = ?, role = ?, vehicle_plate = ? WHERE id = ?", [name, phone, role, vehiclePlate, req.params.id]);
      const [rows] = await db.query<mysql.RowDataPacket[]>(
        "SELECT id, name, email, phone, role, partner_id AS partnerId, vehicle_plate AS vehiclePlate FROM users WHERE id = ? LIMIT 1",
        [req.params.id]
      );
      if (rows.length === 0) return res.status(404).json({ message: "User tidak ditemukan." });
      res.json({ user: mapUser(rows[0]) });
    } catch (error) { sendError(res, error, "Gagal mengubah data user."); }
  });

  app.delete("/api/users/:id", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const id = Number(req.params.id);
      if (id === 1) return res.status(400).json({ message: "User demo utama tidak boleh dihapus." });
      await db.query("DELETE FROM users WHERE id = ?", [id]);
      res.json({ ok: true });
    } catch (error) { sendError(res, error, "Gagal menghapus user."); }
  });

  app.get("/api/locations", async (_req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const [rows] = await db.query<mysql.RowDataPacket[]>(`
        SELECT l.*, 
          SUM(CASE WHEN s.status = 'Kosong' THEN 1 ELSE 0 END) AS slots,
          SUM(CASE WHEN s.status IN ('Terisi','Dipesan') THEN 1 ELSE 0 END) AS occupied_slots,
          COUNT(s.id) AS total_slots
        FROM parking_locations l
        LEFT JOIN parking_slots s ON s.location_id = l.id
        GROUP BY l.id
        ORDER BY l.distance_km ASC
      `);
      res.json(rows.map(mapLocation));
    } catch (error) { sendError(res, error); }
  });

  app.get("/api/locations/:id", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const [rows] = await db.query<mysql.RowDataPacket[]>(`
        SELECT l.*, 
          SUM(CASE WHEN s.status = 'Kosong' THEN 1 ELSE 0 END) AS slots,
          SUM(CASE WHEN s.status IN ('Terisi','Dipesan') THEN 1 ELSE 0 END) AS occupied_slots,
          COUNT(s.id) AS total_slots
        FROM parking_locations l
        LEFT JOIN parking_slots s ON s.location_id = l.id
        WHERE l.id = ?
        GROUP BY l.id
        LIMIT 1
      `, [req.params.id]);
      if (rows.length === 0) return res.status(404).json({ message: "Lokasi tidak ditemukan." });
      res.json(mapLocation(rows[0]));
    } catch (error) { sendError(res, error); }
  });

  app.get("/api/locations/:id/slots", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const [rows] = await db.query<mysql.RowDataPacket[]>(
        "SELECT id, location_id AS locationId, code, zone, status, plate_number AS plateNumber, check_in_time AS checkInTime FROM parking_slots WHERE location_id = ? ORDER BY zone, code",
        [req.params.id]
      );
      res.json(rows);
    } catch (error) { sendError(res, error); }
  });

  app.get("/api/bookings/active", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      await cleanupExpiredBookings(db);
      const userId = req.query.userId || 1;
      const [rows] = await db.query<mysql.RowDataPacket[]>(`
        SELECT b.*, l.name AS locationName, l.lat, l.lng, l.hourly_rate AS hourlyRate,
          u.name AS userName, u.email AS userEmail, u.vehicle_plate AS vehiclePlate,
          t.status AS paymentStatus, t.amount AS transactionAmount, t.payment_method AS transactionPaymentMethod,
          CASE
            WHEN b.checked_in_at IS NULL THEN 0
            ELSE TIMESTAMPDIFF(MINUTE, b.checked_in_at, COALESCE(b.end_time, NOW()))
          END AS durationMinutes
        FROM bookings b
        JOIN parking_locations l ON l.id = b.location_id
        JOIN users u ON u.id = b.user_id
        LEFT JOIN transactions t ON t.booking_id = b.id
        WHERE b.user_id = ?
          AND (
            b.status IN ('Dipesan','Berjalan','Belum Bayar')
            OR (b.status = 'Selesai' AND b.end_time >= NOW() - INTERVAL 30 MINUTE)
          )
        ORDER BY b.created_at DESC
        LIMIT 1
      `, [userId]);
      if (rows.length === 0) return res.json(null);
      res.json(mapBookingPayload({
        ...rows[0],
        amount: toNumber(rows[0].transactionAmount || rows[0].amount),
        payment_method: rows[0].transactionPaymentMethod || rows[0].payment_method,
      }));
    } catch (error) { sendError(res, error); }
  });

  app.get("/api/bookings/:id", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      await cleanupExpiredBookings(db);
      const row = await fetchBookingById(db, req.params.id);
      if (!row) return res.status(404).json({ message: "Booking tidak ditemukan." });
      res.json(mapBookingPayload({
        ...row,
        amount: toNumber(row.transactionAmount || row.amount),
        payment_method: row.transactionPaymentMethod || row.payment_method,
      }));
    } catch (error) { sendError(res, error); }
  });

  app.post("/api/bookings", async (req, res) => {
    const db = requireDb(res); if (!db) return;
    const conn = await db.getConnection();
    try {
      const { userId = 1, locationId, slotCode } = req.body;
      await conn.beginTransaction();
      await cleanupExpiredBookings(conn);
      const [slots] = await conn.query<mysql.RowDataPacket[]>(
        "SELECT id, code, status FROM parking_slots WHERE location_id = ? AND code = ? FOR UPDATE",
        [locationId, slotCode]
      );
      if (slots.length === 0) {
        await conn.rollback();
        return res.status(404).json({ message: "Slot tidak ditemukan." });
      }
      if (slots[0].status !== "Kosong") {
        await conn.rollback();
        return res.status(409).json({ message: "Slot sudah tidak kosong. Silakan pilih slot lain." });
      }
      const [users] = await conn.query<mysql.RowDataPacket[]>("SELECT id, name, email, vehicle_plate FROM users WHERE id = ? LIMIT 1", [userId]);
      const [locations] = await conn.query<mysql.RowDataPacket[]>("SELECT id, partner_id, name FROM parking_locations WHERE id = ? LIMIT 1", [locationId]);
      if (users.length === 0 || locations.length === 0) {
        await conn.rollback();
        return res.status(404).json({ message: "User atau lokasi tidak ditemukan." });
      }

      const bookingId = `BKG-${Date.now()}`;
      const trxId = `TRX-${Date.now()}`;
      const now = dateSql();
      const expiredAt = dateSql(new Date(Date.now() + 15 * 60 * 1000));
      const entryToken = qrSafeToken("ENTRY");
      const exitToken = qrSafeToken("EXIT");

      await conn.query(
        "UPDATE parking_slots SET status = 'Dipesan', user_id = ?, plate_number = ?, check_in_time = NULL WHERE id = ?",
        [userId, users[0].vehicle_plate, slots[0].id]
      );
      await conn.query(
        `INSERT INTO bookings
          (id, user_id, location_id, slot_id, slot_code, status, start_time, entry_qr_token, exit_qr_token, booking_expired_at)
         VALUES (?, ?, ?, ?, ?, 'Dipesan', ?, ?, ?, ?)`,
        [bookingId, userId, locationId, slots[0].id, slotCode, now, entryToken, exitToken, expiredAt]
      );
      await conn.query(
        `INSERT INTO transactions (id, booking_id, user_id, partner_id, location_id, user_name, user_email, slot_code, type, amount, status, time_in)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Parkir', 0, 'Belum Bayar', ?)`,
        [trxId, bookingId, userId, locations[0].partner_id, locationId, users[0].name, users[0].email, slotCode, now]
      );
      await conn.commit();

      const row = await fetchBookingById(db, bookingId);
      res.status(201).json(mapBookingPayload({
        ...row,
        amount: 0,
        payment_method: null,
      }));
    } catch (error) {
      await conn.rollback();
      sendError(res, error);
    } finally {
      conn.release();
    }
  });

  app.post("/api/bookings/:id/midtrans/create", async (req, res) => {
    const db = requireDb(res); if (!db) return;
    const conn = await db.getConnection();
    try {
      const method = paymentMethodName(req.body.paymentMethod || "qris");
      await conn.beginTransaction();

      const [rows] = await conn.query<mysql.RowDataPacket[]>(`
        SELECT b.*, l.name AS locationName, l.hourly_rate AS hourlyRate, l.lat, l.lng,
          u.name AS userName, u.email AS userEmail,
          t.id AS transactionId
        FROM bookings b
        JOIN parking_locations l ON l.id = b.location_id
        JOIN users u ON u.id = b.user_id
        LEFT JOIN transactions t ON t.booking_id = b.id
        WHERE b.id = ?
        LIMIT 1
        FOR UPDATE
      `, [req.params.id]);

      if (rows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ message: "Booking tidak ditemukan." });
      }

      const booking = rows[0];
      if (["Selesai", "Dibatalkan"].includes(booking.status)) {
        await conn.rollback();
        return res.status(409).json({ message: "Booking sudah selesai atau dibatalkan." });
      }
      if (booking.status !== "Berjalan" || !booking.checked_in_at) {
        await conn.rollback();
        return res.status(400).json({ message: "Pembayaran hanya bisa dilakukan setelah admin mengonfirmasi kendaraan masuk parkiran." });
      }

      const durationMinutes = calculateDurationMinutes(booking.checked_in_at || booking.start_time);
      const amount = calculateParkingAmount(durationMinutes, toNumber(booking.hourlyRate));
      const orderId = `PS-${req.params.id}-${Date.now()}`;
      const token = dummyToken(orderId);
      const code = paymentCode(method, orderId);
      const expiredAt = dateSql(new Date(Date.now() + 15 * 60 * 1000));
      const redirectUrl = `/midtrans-dummy/snap?order_id=${orderId}&token=${token}`;

      await conn.query(
        "UPDATE bookings SET amount = ?, payment_method = ? WHERE id = ?",
        [amount, method, req.params.id]
      );

      await conn.query(
        `UPDATE transactions
         SET amount = ?, status = 'Diproses', payment_method = ?, midtrans_order_id = ?, midtrans_token = ?, midtrans_redirect_url = ?, midtrans_expired_at = ?, payment_code = ?
         WHERE booking_id = ?`,
        [amount, method, orderId, token, redirectUrl, expiredAt, code, req.params.id]
      );

      await conn.query(
        "INSERT INTO notifications (title, message) VALUES (?, ?)",
        ["Midtrans Dummy", `Transaksi ${orderId} dibuat dengan metode ${method.toUpperCase()}.`]
      );

      await conn.commit();

      const payloadRow = {
        ...booking,
        status: booking.status,
        amount,
        payment_method: method,
        midtrans_order_id: orderId,
        midtrans_token: token,
        midtrans_redirect_url: redirectUrl,
        midtrans_expired_at: expiredAt,
        payment_code: code,
        transaction_id: booking.transactionId,
        booking_id: req.params.id,
        user_name: booking.userName,
        user_email: booking.userEmail,
        durationMinutes,
      };

      res.json({
        booking: mapBookingPayload(payloadRow, booking.status),
        payment: mapPaymentPayload(payloadRow, "pending"),
      });
    } catch (error) {
      await conn.rollback();
      sendError(res, error, "Gagal membuat transaksi Midtrans dummy.");
    } finally {
      conn.release();
    }
  });

  app.get("/api/bookings/:id/midtrans/status", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const [rows] = await db.query<mysql.RowDataPacket[]>(`
        SELECT b.*, l.name AS locationName, l.hourly_rate AS hourlyRate, l.lat, l.lng,
          CASE
            WHEN b.checked_in_at IS NULL THEN 0
            ELSE TIMESTAMPDIFF(MINUTE, b.checked_in_at, COALESCE(b.end_time, NOW()))
          END AS durationMinutes,
          t.id AS transaction_id, t.status AS transactionStatus, t.midtrans_order_id, t.midtrans_token,
          t.midtrans_redirect_url, t.midtrans_expired_at, t.payment_code, t.payment_method,
          t.user_name, t.user_email, t.amount AS transactionAmount
        FROM bookings b
        JOIN parking_locations l ON l.id = b.location_id
        LEFT JOIN transactions t ON t.booking_id = b.id
        WHERE b.id = ?
        LIMIT 1
      `, [req.params.id]);

      if (rows.length === 0) return res.status(404).json({ message: "Booking tidak ditemukan." });
      const row = rows[0];
      const merged = { ...row, amount: toNumber(row.transactionAmount || row.amount), payment_method: row.payment_method || row.payment_method };
      const status = row.transactionStatus === "Selesai" ? "settlement" : row.transactionStatus === "Dibatalkan" ? "cancel" : "pending";
      res.json({ booking: mapBookingPayload(merged), payment: mapPaymentPayload(merged, status) });
    } catch (error) { sendError(res, error, "Gagal membaca status Midtrans dummy."); }
  });

  app.post("/api/bookings/:id/midtrans/settlement", async (req, res) => {
    const db = requireDb(res); if (!db) return;
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query<mysql.RowDataPacket[]>(`
        SELECT b.*, l.name AS locationName, l.hourly_rate AS hourlyRate, l.lat, l.lng,
          CASE
            WHEN b.checked_in_at IS NULL THEN 0
            ELSE TIMESTAMPDIFF(MINUTE, b.checked_in_at, NOW())
          END AS durationMinutes,
          t.id AS transaction_id, t.midtrans_order_id, t.midtrans_token, t.midtrans_redirect_url,
          t.midtrans_expired_at, t.payment_code, t.payment_method, t.amount AS transactionAmount,
          t.user_name, t.user_email
        FROM bookings b
        JOIN parking_locations l ON l.id = b.location_id
        LEFT JOIN transactions t ON t.booking_id = b.id
        WHERE b.id = ?
        LIMIT 1
        FOR UPDATE
      `, [req.params.id]);

      if (rows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ message: "Booking tidak ditemukan." });
      }

      const booking = rows[0];
      if (booking.status === "Dibatalkan") {
        await conn.rollback();
        return res.status(409).json({ message: "Booking sudah dibatalkan." });
      }
      if (booking.status !== "Berjalan" || !booking.checked_in_at) {
        await conn.rollback();
        return res.status(400).json({ message: "Pembayaran hanya bisa diselesaikan setelah kendaraan masuk parkiran." });
      }

      const durationMinutes = calculateDurationMinutes(booking.checked_in_at || booking.start_time);
      const amount = calculateParkingAmount(durationMinutes, toNumber(booking.hourlyRate));
      const method = paymentMethodName(booking.payment_method || "qris");

      await conn.query(
        "UPDATE bookings SET amount = ?, payment_method = ? WHERE id = ?",
        [amount, method, req.params.id]
      );
      await conn.query(
        "UPDATE transactions SET amount = ?, status = 'Selesai', payment_method = ? WHERE booking_id = ?",
        [amount, method, req.params.id]
      );
      await conn.query(
        "INSERT INTO notifications (title, message) VALUES (?, ?)",
        ["Settlement Midtrans Dummy", `Pembayaran ${booking.midtrans_order_id || req.params.id} berhasil disimulasikan.`]
      );

      await conn.commit();

      const payloadRow = {
        ...booking,
        id: req.params.id,
        status: booking.status,
        amount,
        payment_method: method,
        durationMinutes,
        booking_id: req.params.id,
      };
      res.json({ booking: mapBookingPayload(payloadRow, booking.status), payment: mapPaymentPayload(payloadRow, "settlement") });
    } catch (error) {
      await conn.rollback();
      sendError(res, error, "Gagal menyelesaikan pembayaran Midtrans dummy.");
    } finally {
      conn.release();
    }
  });

  app.post("/api/bookings/:id/pay", async (req, res) => {
    const db = requireDb(res); if (!db) return;
    const conn = await db.getConnection();
    try {
      const { paymentMethod = "qris" } = req.body;
      await conn.beginTransaction();
      const [rows] = await conn.query<mysql.RowDataPacket[]>(`
        SELECT b.*, l.hourly_rate AS hourlyRate
        FROM bookings b
        JOIN parking_locations l ON l.id = b.location_id
        WHERE b.id = ?
        LIMIT 1
        FOR UPDATE
      `, [req.params.id]);
      if (rows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ message: "Booking tidak ditemukan." });
      }

      const booking = rows[0];
      if (booking.status !== "Berjalan" || !booking.checked_in_at) {
        await conn.rollback();
        return res.status(400).json({ message: "Pembayaran hanya bisa dilakukan setelah admin mengonfirmasi kendaraan masuk parkiran." });
      }

      const durationMinutes = calculateDurationMinutes(booking.checked_in_at || booking.start_time);
      const amount = calculateParkingAmount(durationMinutes, toNumber(booking.hourlyRate));
      const method = paymentMethodName(paymentMethod);

      await conn.query("UPDATE bookings SET amount = ?, payment_method = ? WHERE id = ?", [amount, method, req.params.id]);
      await conn.query("UPDATE transactions SET amount = ?, status = 'Selesai', payment_method = ? WHERE booking_id = ?", [amount, method, req.params.id]);
      await conn.commit();
      res.json({ id: req.params.id, amount, status: booking.status, paymentMethod: method });
    } catch (error) {
      await conn.rollback();
      sendError(res, error);
    } finally {
      conn.release();
    }
  });

  app.get("/api/partner/scan-bookings", async (_req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      await cleanupExpiredBookings(db);
      const [rows] = await db.query<mysql.RowDataPacket[]>(`
        SELECT b.*, l.name AS locationName, l.lat, l.lng, l.hourly_rate AS hourlyRate,
          u.name AS userName, u.email AS userEmail, u.vehicle_plate AS vehiclePlate,
          t.status AS paymentStatus, t.amount AS transactionAmount, t.payment_method AS transactionPaymentMethod,
          CASE
            WHEN b.checked_in_at IS NULL THEN 0
            ELSE TIMESTAMPDIFF(MINUTE, b.checked_in_at, COALESCE(b.end_time, NOW()))
          END AS durationMinutes
        FROM bookings b
        JOIN parking_locations l ON l.id = b.location_id
        JOIN users u ON u.id = b.user_id
        LEFT JOIN transactions t ON t.booking_id = b.id
        WHERE b.status IN ('Dipesan','Berjalan','Belum Bayar')
        ORDER BY b.created_at DESC
        LIMIT 100
      `);
      res.json(rows.map((row) => mapBookingPayload({
        ...row,
        amount: toNumber(row.transactionAmount || row.amount),
        payment_method: row.transactionPaymentMethod || row.payment_method,
      })));
    } catch (error) { sendError(res, error, "Gagal memuat daftar booking scan QR mitra."); }
  });

  app.get("/api/admin/scan-bookings", async (_req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      await cleanupExpiredBookings(db);
      const [rows] = await db.query<mysql.RowDataPacket[]>(`
        SELECT b.*, l.name AS locationName, l.lat, l.lng, l.hourly_rate AS hourlyRate,
          u.name AS userName, u.email AS userEmail, u.vehicle_plate AS vehiclePlate,
          t.status AS paymentStatus, t.amount AS transactionAmount, t.payment_method AS transactionPaymentMethod,
          CASE
            WHEN b.checked_in_at IS NULL THEN 0
            ELSE TIMESTAMPDIFF(MINUTE, b.checked_in_at, COALESCE(b.end_time, NOW()))
          END AS durationMinutes
        FROM bookings b
        JOIN parking_locations l ON l.id = b.location_id
        JOIN users u ON u.id = b.user_id
        LEFT JOIN transactions t ON t.booking_id = b.id
        WHERE b.status IN ('Dipesan','Berjalan','Belum Bayar')
        ORDER BY b.created_at DESC
        LIMIT 100
      `);
      res.json(rows.map((row) => mapBookingPayload({
        ...row,
        amount: toNumber(row.transactionAmount || row.amount),
        payment_method: row.transactionPaymentMethod || row.payment_method,
      })));
    } catch (error) { sendError(res, error, "Gagal memuat daftar booking scan QR."); }
  });

  app.post("/api/gate/dummy-scan", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      await cleanupExpiredBookings(db);
      const { bookingId, qrValue, type = "entry" } = req.body;
      const parsed = parseQrValue(qrValue);
      const id = cleanText(bookingId || parsed.bookingId);
      if (!id) return res.status(400).json({ message: "Booking ID atau kode QR wajib diisi." });

      const row = await fetchBookingById(db, id);
      if (!row) return res.status(404).json({ message: "Booking tidak ditemukan." });

      const scanType = parsed.kind !== "unknown" ? parsed.kind : cleanText(type).toLowerCase();
      if (parsed.token) {
        const expected = scanType === "exit" ? row.exit_qr_token : row.entry_qr_token;
        if (parsed.token !== expected) return res.status(403).json({ message: "Token QR tidak valid." });
      }

      const paymentStatus = row.paymentStatus || "Belum Bayar";
      const canConfirmEntry = scanType === "entry" && ["Dipesan", "Belum Bayar"].includes(row.status);
      const canConfirmExit = scanType === "exit" && row.status === "Berjalan" && paymentStatus === "Selesai";

      res.json({
        ok: true,
        type: scanType,
        message: scanType === "exit" ? "QR keluar terbaca." : "QR masuk terbaca.",
        canConfirmEntry,
        canConfirmExit,
        booking: mapBookingPayload({
          ...row,
          amount: toNumber(row.transactionAmount || row.amount),
          payment_method: row.transactionPaymentMethod || row.payment_method,
        }),
      });
    } catch (error) { sendError(res, error, "Gagal scan QR dummy."); }
  });

  app.post("/api/gate/confirm-entry", async (req, res) => {
    const db = requireDb(res); if (!db) return;
    const conn = await db.getConnection();
    try {
      const bookingId = cleanText(req.body.bookingId);
      await conn.beginTransaction();
      await cleanupExpiredBookings(conn);
      const [rows] = await conn.query<mysql.RowDataPacket[]>(`
        SELECT b.*, t.status AS paymentStatus
        FROM bookings b
        LEFT JOIN transactions t ON t.booking_id = b.id
        WHERE b.id = ?
        LIMIT 1
        FOR UPDATE
      `, [bookingId]);
      if (rows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ message: "Booking tidak ditemukan." });
      }
      const booking = rows[0];
      if (!["Dipesan", "Belum Bayar"].includes(booking.status)) {
        await conn.rollback();
        return res.status(409).json({ message: "Booking tidak bisa dikonfirmasi masuk." });
      }
      if (booking.booking_expired_at && new Date(String(booking.booking_expired_at).replace(" ", "T")).getTime() < Date.now()) {
        await conn.rollback();
        return res.status(409).json({ message: "Booking sudah melewati batas 15 menit." });
      }
      const now = dateSql();
      await conn.query("UPDATE bookings SET status = 'Berjalan', checked_in_at = ?, start_time = ? WHERE id = ?", [now, now, bookingId]);
      await conn.query("UPDATE parking_slots SET status = 'Terisi', check_in_time = ?, user_id = ?, plate_number = COALESCE(plate_number, '') WHERE id = ?", [now, booking.user_id, booking.slot_id]);
      if (booking.paymentStatus !== "Selesai") {
        await conn.query("UPDATE transactions SET status = 'Berlangsung', time_in = ? WHERE booking_id = ?", [now, bookingId]);
      }
      await conn.query("INSERT INTO notifications (title, message) VALUES (?, ?)", ["QR Masuk dikonfirmasi", `Booking ${bookingId} sudah masuk parkiran.`]);
      await conn.commit();
      const row = await fetchBookingById(db, bookingId);
      res.json({ ok: true, message: "Masuk parkir berhasil dikonfirmasi.", booking: mapBookingPayload(row) });
    } catch (error) {
      await conn.rollback();
      sendError(res, error, "Gagal konfirmasi masuk.");
    } finally { conn.release(); }
  });

  app.post("/api/gate/confirm-exit", async (req, res) => {
    const db = requireDb(res); if (!db) return;
    const conn = await db.getConnection();
    try {
      const bookingId = cleanText(req.body.bookingId);
      await conn.beginTransaction();
      const [rows] = await conn.query<mysql.RowDataPacket[]>(`
        SELECT b.*, t.status AS paymentStatus, t.amount AS transactionAmount
        FROM bookings b
        LEFT JOIN transactions t ON t.booking_id = b.id
        WHERE b.id = ?
        LIMIT 1
        FOR UPDATE
      `, [bookingId]);
      if (rows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ message: "Booking tidak ditemukan." });
      }
      const booking = rows[0];
      if (booking.paymentStatus !== "Selesai" && toNumber(booking.transactionAmount || booking.amount) <= 0) {
        await conn.rollback();
        return res.status(409).json({ message: "Pembayaran belum lunas. QR keluar belum bisa dikonfirmasi." });
      }
      const now = dateSql();
      await conn.query("UPDATE bookings SET status = 'Selesai', end_time = ?, checked_out_at = ? WHERE id = ?", [now, now, bookingId]);
      await conn.query("UPDATE parking_slots SET status = 'Kosong', user_id = NULL, plate_number = NULL, check_in_time = NULL WHERE id = ?", [booking.slot_id]);
      await conn.query("UPDATE transactions SET status = 'Selesai', time_out = COALESCE(time_out, ?) WHERE booking_id = ?", [now, bookingId]);
      await conn.query("INSERT INTO notifications (title, message) VALUES (?, ?)", ["QR Keluar dikonfirmasi", `Booking ${bookingId} sudah keluar dan slot kembali kosong.`]);
      await conn.commit();
      const row = await fetchBookingById(db, bookingId);
      res.json({ ok: true, message: "Keluar parkir berhasil dikonfirmasi.", booking: mapBookingPayload(row) });
    } catch (error) {
      await conn.rollback();
      sendError(res, error, "Gagal konfirmasi keluar.");
    } finally { conn.release(); }
  });

  app.get("/api/transactions", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const params: any[] = [];
      let where = "WHERE 1=1";
      if (req.query.userId) { where += " AND t.user_id = ?"; params.push(req.query.userId); }
      if (req.query.partnerId) { where += " AND t.partner_id = ?"; params.push(req.query.partnerId); }
      const [rows] = await db.query<mysql.RowDataPacket[]>(`
        SELECT t.*, l.name AS locationName, p.name AS partnerName
        FROM transactions t
        JOIN parking_locations l ON l.id = t.location_id
        JOIN partners p ON p.id = t.partner_id
        ${where}
        ORDER BY t.created_at DESC
      `, params);
      res.json(rows.map((row) => ({
        id: row.id,
        bookingId: row.booking_id,
        userId: row.user_id,
        user: row.user_name,
        userEmail: row.user_email,
        partnerId: row.partner_id,
        partner: row.partnerName,
        location: row.locationName,
        slot: row.slot_code,
        type: row.type,
        amount: toNumber(row.amount),
        status: row.status,
        paymentMethod: row.payment_method,
        timeIn: formatTime(row.time_in),
        timeOut: formatTime(row.time_out),
        date: formatDate(row.time_in),
        createdAt: row.created_at,
      })));
    } catch (error) { sendError(res, error); }
  });

  app.patch("/api/bookings/:id/cancel", async (req, res) => {
    const db = requireDb(res); if (!db) return;
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query<mysql.RowDataPacket[]>("SELECT id, slot_id, status FROM bookings WHERE id = ? FOR UPDATE", [req.params.id]);
      if (rows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ message: "Booking tidak ditemukan." });
      }
      if (["Selesai", "Dibatalkan"].includes(rows[0].status)) {
        await conn.rollback();
        return res.status(409).json({ message: "Booking sudah selesai atau sudah dibatalkan." });
      }
      await conn.query("UPDATE bookings SET status = 'Dibatalkan', end_time = NOW() WHERE id = ?", [req.params.id]);
      await conn.query("UPDATE transactions SET status = 'Dibatalkan', time_out = NOW() WHERE booking_id = ?", [req.params.id]);
      await conn.query("UPDATE parking_slots SET status = 'Kosong', user_id = NULL, plate_number = NULL, check_in_time = NULL WHERE id = ?", [rows[0].slot_id]);
      await conn.commit();
      res.json({ ok: true });
    } catch (error) {
      await conn.rollback();
      sendError(res, error);
    } finally {
      conn.release();
    }
  });

  app.patch("/api/transactions/:id/cancel", async (req, res) => {
    const db = requireDb(res); if (!db) return;
    const conn = await db.getConnection();
    try {
      await conn.beginTransaction();
      const [rows] = await conn.query<mysql.RowDataPacket[]>("SELECT booking_id FROM transactions WHERE id = ? FOR UPDATE", [req.params.id]);
      await conn.query("UPDATE transactions SET status = 'Dibatalkan', time_out = NOW() WHERE id = ?", [req.params.id]);
      if (rows[0]?.booking_id) {
        const [bookings] = await conn.query<mysql.RowDataPacket[]>("SELECT slot_id FROM bookings WHERE id = ? LIMIT 1", [rows[0].booking_id]);
        await conn.query("UPDATE bookings SET status = 'Dibatalkan', end_time = NOW() WHERE id = ?", [rows[0].booking_id]);
        if (bookings[0]?.slot_id) {
          await conn.query("UPDATE parking_slots SET status = 'Kosong', user_id = NULL, plate_number = NULL, check_in_time = NULL WHERE id = ?", [bookings[0].slot_id]);
        }
      }
      await conn.commit();
      res.json({ ok: true });
    } catch (error) {
      await conn.rollback();
      sendError(res, error);
    } finally {
      conn.release();
    }
  });

  app.get("/api/partners", async (_req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const [rows] = await db.query<mysql.RowDataPacket[]>("SELECT id, name, contact, revenue, split, slots, status, created_at AS createdAt FROM partners ORDER BY id ASC");
      res.json(rows);
    } catch (error) { sendError(res, error); }
  });

  app.post("/api/partners", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const { name, contact, split = 20, slots = 0, status = "Aktif" } = req.body;
      const id = `P-${Date.now().toString().slice(-4)}`;
      await db.query("INSERT INTO partners (id, name, contact, split, slots, status) VALUES (?, ?, ?, ?, ?, ?)", [id, name, contact, split, slots, status]);
      res.status(201).json({ id, name, contact, split, slots, status, revenue: 0 });
    } catch (error) { sendError(res, error); }
  });

  app.get("/api/hardware", async (_req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const [rows] = await db.query<mysql.RowDataPacket[]>(`
        SELECT h.*, l.name AS locationName
        FROM hardware_devices h
        JOIN parking_locations l ON l.id = h.location_id
        ORDER BY h.status DESC, h.id ASC
      `);
      res.json(rows.map((row) => ({
        id: row.id,
        locationId: row.location_id,
        locationName: row.locationName,
        deviceName: row.device_name,
        type: row.type,
        status: row.status,
        battery: toNumber(row.battery),
        signalStrength: toNumber(row.signal_strength),
        lastPing: row.last_ping,
      })));
    } catch (error) { sendError(res, error); }
  });

  app.get("/api/admin/summary", async (_req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const [[trx]] = await db.query<mysql.RowDataPacket[]>("SELECT COUNT(*) AS totalTransactions, COALESCE(SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END),0) AS totalRevenue, COALESCE(AVG(CASE WHEN amount > 0 THEN amount ELSE NULL END),0) AS averageTicket FROM transactions WHERE status IN ('Selesai','Berlangsung')");
      const [[slots]] = await db.query<mysql.RowDataPacket[]>("SELECT COUNT(*) AS totalSlots, SUM(CASE WHEN status IN ('Terisi','Dipesan') THEN 1 ELSE 0 END) AS occupiedSlots, SUM(CASE WHEN status='Kosong' THEN 1 ELSE 0 END) AS availableSlots FROM parking_slots");
      const [[hardware]] = await db.query<mysql.RowDataPacket[]>("SELECT COUNT(*) AS totalHardware, SUM(CASE WHEN status='Online' THEN 1 ELSE 0 END) AS onlineHardware, SUM(CASE WHEN status!='Online' THEN 1 ELSE 0 END) AS offlineHardware FROM hardware_devices");
      res.json({
        totalTransactions: toNumber(trx.totalTransactions),
        totalRevenue: toNumber(trx.totalRevenue),
        averageTicket: Math.round(toNumber(trx.averageTicket)),
        totalSlots: toNumber(slots.totalSlots),
        occupiedSlots: toNumber(slots.occupiedSlots),
        availableSlots: toNumber(slots.availableSlots),
        density: toNumber(slots.totalSlots) ? Math.round((toNumber(slots.occupiedSlots) / toNumber(slots.totalSlots)) * 100) : 0,
        totalHardware: toNumber(hardware.totalHardware),
        onlineHardware: toNumber(hardware.onlineHardware),
        offlineHardware: toNumber(hardware.offlineHardware),
      });
    } catch (error) { sendError(res, error); }
  });


  app.get("/api/owner/locations", async (_req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const [rows] = await db.query<mysql.RowDataPacket[]>(`
        SELECT
          l.id AS locationId,
          l.name AS locationName,
          l.address,
          l.partner_id AS partnerId,
          p.name AS partnerName,
          p.split,
          l.image,
          l.hourly_rate AS hourlyRate,
          l.rating,
          COALESCE(s.totalSlots, 0) AS totalSlots,
          COALESCE(s.availableSlots, 0) AS availableSlots,
          COALESCE(s.occupiedSlots, 0) AS occupiedSlots,
          COALESCE(s.bookedSlots, 0) AS bookedSlots,
          COALESCE(s.brokenSlots, 0) AS brokenSlots,
          COALESCE(b.totalBookings, 0) AS totalBookings,
          COALESCE(b.todayBookings, 0) AS todayBookings,
          COALESCE(t.paidTransactions, 0) AS paidTransactions,
          COALESCE(t.totalRevenue, 0) AS totalRevenue,
          COALESCE(t.todayRevenue, 0) AS todayRevenue,
          COALESCE(t.monthRevenue, 0) AS monthRevenue
        FROM parking_locations l
        JOIN partners p ON p.id = l.partner_id
        LEFT JOIN (
          SELECT
            location_id,
            COUNT(*) AS totalSlots,
            SUM(CASE WHEN status = 'Kosong' THEN 1 ELSE 0 END) AS availableSlots,
            SUM(CASE WHEN status = 'Terisi' THEN 1 ELSE 0 END) AS occupiedSlots,
            SUM(CASE WHEN status = 'Dipesan' THEN 1 ELSE 0 END) AS bookedSlots,
            SUM(CASE WHEN status = 'Rusak' THEN 1 ELSE 0 END) AS brokenSlots
          FROM parking_slots
          GROUP BY location_id
        ) s ON s.location_id = l.id
        LEFT JOIN (
          SELECT
            location_id,
            COUNT(*) AS totalBookings,
            SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) AS todayBookings
          FROM bookings
          GROUP BY location_id
        ) b ON b.location_id = l.id
        LEFT JOIN (
          SELECT
            location_id,
            COUNT(*) AS paidTransactions,
            SUM(amount) AS totalRevenue,
            SUM(CASE WHEN DATE(COALESCE(time_out, created_at)) = CURDATE() THEN amount ELSE 0 END) AS todayRevenue,
            SUM(CASE WHEN YEAR(COALESCE(time_out, created_at)) = YEAR(CURDATE()) AND MONTH(COALESCE(time_out, created_at)) = MONTH(CURDATE()) THEN amount ELSE 0 END) AS monthRevenue
          FROM transactions
          WHERE type = 'Parkir' AND status = 'Selesai' AND amount > 0
          GROUP BY location_id
        ) t ON t.location_id = l.id
        ORDER BY l.name ASC
      `);

      res.json(rows.map((row) => {
        const split = toNumber(row.split);
        const totalRevenue = toNumber(row.totalRevenue);
        const partnerShare = Math.round(totalRevenue * ((100 - split) / 100));
        const ownerShare = totalRevenue - partnerShare;
        return {
          locationId: row.locationId,
          locationName: row.locationName,
          address: row.address,
          partnerId: row.partnerId,
          partnerName: row.partnerName,
          split,
          image: row.image,
          hourlyRate: toNumber(row.hourlyRate),
          rating: Number(row.rating || 0),
          totalSlots: toNumber(row.totalSlots),
          availableSlots: toNumber(row.availableSlots),
          occupiedSlots: toNumber(row.occupiedSlots),
          bookedSlots: toNumber(row.bookedSlots),
          brokenSlots: toNumber(row.brokenSlots),
          totalBookings: toNumber(row.totalBookings),
          todayBookings: toNumber(row.todayBookings),
          paidTransactions: toNumber(row.paidTransactions),
          totalRevenue,
          todayRevenue: toNumber(row.todayRevenue),
          monthRevenue: toNumber(row.monthRevenue),
          ownerShare,
          partnerShare,
        };
      }));
    } catch (error) { sendError(res, error, "Gagal memuat laporan lokasi owner."); }
  });

  app.get("/api/owner/locations/:id", async (req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const [summaries] = await db.query<mysql.RowDataPacket[]>(`
        SELECT
          l.id AS locationId,
          l.name AS locationName,
          l.address,
          l.partner_id AS partnerId,
          p.name AS partnerName,
          p.split,
          l.image,
          l.hourly_rate AS hourlyRate,
          l.rating,
          COALESCE(s.totalSlots, 0) AS totalSlots,
          COALESCE(s.availableSlots, 0) AS availableSlots,
          COALESCE(s.occupiedSlots, 0) AS occupiedSlots,
          COALESCE(s.bookedSlots, 0) AS bookedSlots,
          COALESCE(s.brokenSlots, 0) AS brokenSlots,
          COALESCE(b.totalBookings, 0) AS totalBookings,
          COALESCE(b.todayBookings, 0) AS todayBookings,
          COALESCE(t.paidTransactions, 0) AS paidTransactions,
          COALESCE(t.totalRevenue, 0) AS totalRevenue,
          COALESCE(t.todayRevenue, 0) AS todayRevenue,
          COALESCE(t.monthRevenue, 0) AS monthRevenue
        FROM parking_locations l
        JOIN partners p ON p.id = l.partner_id
        LEFT JOIN (
          SELECT
            location_id,
            COUNT(*) AS totalSlots,
            SUM(CASE WHEN status = 'Kosong' THEN 1 ELSE 0 END) AS availableSlots,
            SUM(CASE WHEN status = 'Terisi' THEN 1 ELSE 0 END) AS occupiedSlots,
            SUM(CASE WHEN status = 'Dipesan' THEN 1 ELSE 0 END) AS bookedSlots,
            SUM(CASE WHEN status = 'Rusak' THEN 1 ELSE 0 END) AS brokenSlots
          FROM parking_slots
          GROUP BY location_id
        ) s ON s.location_id = l.id
        LEFT JOIN (
          SELECT
            location_id,
            COUNT(*) AS totalBookings,
            SUM(CASE WHEN DATE(created_at) = CURDATE() THEN 1 ELSE 0 END) AS todayBookings
          FROM bookings
          GROUP BY location_id
        ) b ON b.location_id = l.id
        LEFT JOIN (
          SELECT
            location_id,
            COUNT(*) AS paidTransactions,
            SUM(amount) AS totalRevenue,
            SUM(CASE WHEN DATE(COALESCE(time_out, created_at)) = CURDATE() THEN amount ELSE 0 END) AS todayRevenue,
            SUM(CASE WHEN YEAR(COALESCE(time_out, created_at)) = YEAR(CURDATE()) AND MONTH(COALESCE(time_out, created_at)) = MONTH(CURDATE()) THEN amount ELSE 0 END) AS monthRevenue
          FROM transactions
          WHERE type = 'Parkir' AND status = 'Selesai' AND amount > 0
          GROUP BY location_id
        ) t ON t.location_id = l.id
        WHERE l.id = ?
        LIMIT 1
      `, [req.params.id]);
      if (summaries.length === 0) return res.status(404).json({ message: "Lokasi tidak ditemukan." });
      const base = summaries[0];
      const split = toNumber(base.split);
      const totalRevenue = toNumber(base.totalRevenue);
      const partnerShare = Math.round(totalRevenue * ((100 - split) / 100));
      const summary = {
        locationId: base.locationId,
        locationName: base.locationName,
        address: base.address,
        partnerId: base.partnerId,
        partnerName: base.partnerName,
        split,
        image: base.image,
        hourlyRate: toNumber(base.hourlyRate),
        rating: Number(base.rating || 0),
        totalSlots: toNumber(base.totalSlots),
        availableSlots: toNumber(base.availableSlots),
        occupiedSlots: toNumber(base.occupiedSlots),
        bookedSlots: toNumber(base.bookedSlots),
        brokenSlots: toNumber(base.brokenSlots),
        totalBookings: toNumber(base.totalBookings),
        todayBookings: toNumber(base.todayBookings),
        paidTransactions: toNumber(base.paidTransactions),
        totalRevenue,
        todayRevenue: toNumber(base.todayRevenue),
        monthRevenue: toNumber(base.monthRevenue),
        ownerShare: totalRevenue - partnerShare,
        partnerShare,
      };

      const [slotRows] = await db.query<mysql.RowDataPacket[]>(
        "SELECT id, location_id AS locationId, code, zone, status, plate_number AS plateNumber, check_in_time AS checkInTime FROM parking_slots WHERE location_id = ? ORDER BY zone, code",
        [req.params.id]
      );
      const [txRows] = await db.query<mysql.RowDataPacket[]>(`
        SELECT t.*, l.name AS locationName, p.name AS partnerName
        FROM transactions t
        JOIN parking_locations l ON l.id = t.location_id
        JOIN partners p ON p.id = t.partner_id
        WHERE t.location_id = ?
        ORDER BY t.created_at DESC
        LIMIT 50
      `, [req.params.id]);
      const transactions = txRows.map((row) => ({
        id: row.id,
        bookingId: row.booking_id,
        userId: row.user_id,
        user: row.user_name,
        userEmail: row.user_email,
        partnerId: row.partner_id,
        partner: row.partnerName,
        location: row.locationName,
        slot: row.slot_code,
        type: row.type,
        amount: toNumber(row.amount),
        status: row.status,
        paymentMethod: row.payment_method,
        timeIn: formatTime(row.time_in),
        timeOut: formatTime(row.time_out),
        date: formatDate(row.time_in),
        createdAt: row.created_at,
      }));
      res.json({ summary, slots: slotRows, transactions });
    } catch (error) { sendError(res, error, "Gagal memuat detail lokasi owner."); }
  });

  app.get("/api/notifications", async (_req, res) => {
    try {
      const db = requireDb(res); if (!db) return;
      const [rows] = await db.query<mysql.RowDataPacket[]>("SELECT id, title, message, created_at AS createdAt FROM notifications ORDER BY created_at DESC LIMIT 10");
      res.json(rows);
    } catch (error) { sendError(res, error); }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
