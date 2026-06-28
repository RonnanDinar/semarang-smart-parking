#include <WiFi.h>
#include <HTTPClient.h>
#include <WebServer.h>

/*
  ParkSmart ESP32 Manual Slot Control
  -----------------------------------
  Kode ini dipakai ketika ESP32 sudah ada, tetapi sensor ultrasonik belum ada.
  ESP32 akan membuat halaman web lokal berisi tombol: Kosong, Terisi, Dipesan, Rusak.
  Saat tombol dipencet, ESP32 mengirim status slot ke backend aplikasi Smart Parking.
*/

const char* ssid = "NAMA_WIFI_KAMU";
const char* password = "PASSWORD_WIFI_KAMU";

// Ganti IP di bawah dengan IPv4 laptop yang menjalankan npm run dev.
// Contoh cek IP laptop di PowerShell: ipconfig
// Jangan pakai localhost, karena localhost di ESP32 berarti ESP32 itu sendiri.
const char* backendUrl = "http://192.168.1.10:3000/api/dummy/slot-status";

// Sesuaikan dengan data di tabel parking_slots.
const char* deviceId = "ESP32-A01";
const char* locationId = "lawang-sewu";
const char* slotCode = "A01";

WebServer server(80);

String lastStatus = "Kosong";
String lastResponse = "Belum ada data dikirim.";
int lastHttpCode = 0;

void connectWiFi() {
  if (WiFi.status() == WL_CONNECTED) return;

  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);

  Serial.println();
  Serial.print("Menghubungkan ke WiFi: ");
  Serial.println(ssid);

  int retry = 0;
  while (WiFi.status() != WL_CONNECTED && retry < 40) {
    delay(500);
    Serial.print(".");
    retry++;
  }

  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("WiFi berhasil terhubung.");
    Serial.print("IP ESP32: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("WiFi gagal terhubung. Periksa SSID dan password.");
  }
}

bool sendStatusToBackend(String status) {
  connectWiFi();

  if (WiFi.status() != WL_CONNECTED) {
    lastResponse = "WiFi belum terhubung.";
    lastHttpCode = 0;
    Serial.println(lastResponse);
    return false;
  }

  HTTPClient http;
  http.begin(backendUrl);
  http.addHeader("Content-Type", "application/json");

  int signalStrength = WiFi.RSSI();

  String json = "{";
  json += "\"deviceId\":\"" + String(deviceId) + "\",";
  json += "\"locationId\":\"" + String(locationId) + "\",";
  json += "\"slotCode\":\"" + String(slotCode) + "\",";
  json += "\"status\":\"" + status + "\",";
  json += "\"battery\":100,";
  json += "\"signalStrength\":" + String(signalStrength);
  json += "}";

  Serial.println();
  Serial.println("Mengirim data ke backend:");
  Serial.println(json);

  // Backend menerima POST dan PATCH. POST lebih aman untuk beberapa jaringan.
  int httpCode = http.POST(json);
  lastHttpCode = httpCode;

  Serial.print("HTTP Code: ");
  Serial.println(httpCode);

  if (httpCode > 0) {
    String response = http.getString();
    lastResponse = response;

    Serial.println("Response:");
    Serial.println(response);

    http.end();

    if (httpCode >= 200 && httpCode < 300) {
      lastStatus = status;
      return true;
    }

    return false;
  }

  lastResponse = http.errorToString(httpCode);
  Serial.print("Gagal kirim: ");
  Serial.println(lastResponse);

  http.end();
  return false;
}

String statusBadgeColor(String status) {
  if (status == "Kosong") return "#10b981";
  if (status == "Terisi") return "#ef4444";
  if (status == "Dipesan") return "#f59e0b";
  if (status == "Rusak") return "#6b7280";
  return "#111827";
}

String htmlPage() {
  String page = "";

  page += "<!DOCTYPE html><html><head>";
  page += "<meta name='viewport' content='width=device-width, initial-scale=1'>";
  page += "<title>ESP32 ParkSmart</title>";
  page += "<style>";
  page += "body{font-family:Arial;background:#f3f4f6;margin:0;padding:20px;color:#111827;}";
  page += ".card{max-width:430px;margin:auto;background:white;border-radius:22px;padding:22px;box-shadow:0 8px 24px rgba(0,0,0,.08);}";
  page += "h2{margin:0 0 8px;font-size:22px;}";
  page += "p{font-size:14px;color:#4b5563;line-height:1.5;}";
  page += ".status{padding:13px;border-radius:16px;color:white;font-weight:bold;margin:16px 0;background:" + statusBadgeColor(lastStatus) + ";}";
  page += ".btn{display:block;width:100%;padding:15px;margin:10px 0;border:0;border-radius:15px;font-size:16px;font-weight:bold;color:white;text-decoration:none;text-align:center;box-sizing:border-box;}";
  page += ".kosong{background:#10b981;} .terisi{background:#ef4444;} .dipesan{background:#f59e0b;} .rusak{background:#6b7280;}";
  page += ".small{font-size:12px;color:#6b7280;word-break:break-all;background:#f9fafb;padding:10px;border-radius:10px;}";
  page += ".code{font-family:monospace;color:#111827;}";
  page += "</style></head><body>";

  page += "<div class='card'>";
  page += "<h2>ParkSmart ESP32</h2>";
  page += "<p>Kontrol dummy slot parkir tanpa sensor ultrasonik.</p>";

  page += "<div class='status'>";
  page += "Lokasi: " + String(locationId) + "<br>";
  page += "Slot: " + String(slotCode) + "<br>";
  page += "Status terakhir: " + lastStatus;
  page += "</div>";

  page += "<a class='btn kosong' href='/set?status=Kosong'>Kosong</a>";
  page += "<a class='btn terisi' href='/set?status=Terisi'>Terisi</a>";
  page += "<a class='btn dipesan' href='/set?status=Dipesan'>Dipesan</a>";
  page += "<a class='btn rusak' href='/set?status=Rusak'>Rusak</a>";

  page += "<p class='small'><b>IP ESP32:</b><br><span class='code'>" + WiFi.localIP().toString() + "</span></p>";
  page += "<p class='small'><b>Backend:</b><br><span class='code'>" + String(backendUrl) + "</span></p>";
  page += "<p class='small'><b>HTTP terakhir:</b> " + String(lastHttpCode) + "<br><b>Response:</b><br>" + lastResponse + "</p>";
  page += "</div></body></html>";

  return page;
}

void handleRoot() {
  server.send(200, "text/html", htmlPage());
}

void handleSetStatus() {
  if (!server.hasArg("status")) {
    server.send(400, "text/plain", "Status tidak dikirim.");
    return;
  }

  String status = server.arg("status");

  if (status != "Kosong" && status != "Terisi" && status != "Dipesan" && status != "Rusak") {
    server.send(400, "text/plain", "Status tidak valid.");
    return;
  }

  sendStatusToBackend(status);

  server.sendHeader("Location", "/");
  server.send(302, "text/plain", "Redirect...");
}

void setup() {
  Serial.begin(115200);
  delay(500);

  connectWiFi();

  server.on("/", handleRoot);
  server.on("/set", handleSetStatus);
  server.begin();

  Serial.println("Web kontrol ESP32 aktif.");
  Serial.println("Buka IP ESP32 di browser untuk mengubah status slot.");
  Serial.println("Perintah Serial Monitor: 0=Kosong, 1=Terisi, 2=Dipesan, 3=Rusak");
}

void loop() {
  server.handleClient();

  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }

  if (Serial.available()) {
    String input = Serial.readStringUntil('\n');
    input.trim();

    if (input == "0") sendStatusToBackend("Kosong");
    else if (input == "1") sendStatusToBackend("Terisi");
    else if (input == "2") sendStatusToBackend("Dipesan");
    else if (input == "3") sendStatusToBackend("Rusak");
    else {
      Serial.println("Perintah Serial Monitor:");
      Serial.println("0 = Kosong");
      Serial.println("1 = Terisi");
      Serial.println("2 = Dipesan");
      Serial.println("3 = Rusak");
    }
  }
}
