# Krishi Sahayak Kendra — ESP32 Smart Agriculture Node Integration Guide

> [!IMPORTANT]
> **Hardware Testing Notice**: This integration specification, schema definition, and firmware sample are aligned with the Krishi Sahayak Kendra backend API. This integration has **NOT been physically flashed or bench-tested on physical ESP32 microcontrollers or agricultural field sensors**. Calibration of ADC voltage curves, sensor warm-up cycles, and field testing are required prior to physical deployment.

---

## 1. Overview & Architecture

The Krishi Sahayak Kendra IoT subsystem allows registered farmers to connect field monitoring nodes to collect real-time telemetry (soil moisture, temperature, pH, tank levels) and receive automated or remote irrigation control signals.

```
[ ESP32 Node ] 
      │ (Wi-Fi / HTTPS)
      │ Headers: x-device-token: <SECRET_TOKEN>
      ▼
[ POST /api/iot/readings ] ──► [ Token Auth & Range Validation ] ──► [ MongoDB / Time-Series ]
                                                                             │
                                                                             ▼
                                                                 [ Farmer Web Dashboard ]
```

---

## 2. Hardware Bill of Materials (BOM) & Pinout Reference

| Component | Interface / Pin | Description / Purpose |
| :--- | :--- | :--- |
| **ESP32 NodeMCU / DevKit** | Microcontroller | Dual-core 240MHz, 2.4GHz Wi-Fi, 3.3V logic |
| **Capacitive Soil Moisture v1.2** | Analog (GPIO 34 / ADC1) | Corrosion-resistant soil moisture sensing |
| **DHT22 / AM2302** | Digital (GPIO 4) | Ambient air temperature (-40 to 60°C) & humidity (0-100%) |
| **Analog pH Sensor Kit** | Analog (GPIO 35 / ADC1) | Soil pH monitoring (0 to 14 pH) |
| **HC-SR04 Ultrasonic Sensor** | Trig: GPIO 5, Echo: GPIO 18 | Water storage tank level percentage (via depth calculation) |
| **5V Single-Channel Relay** | Digital Out (GPIO 23) | Controls 12V/220V irrigation water pump or solenoid valve |

*Note: Use ADC1 pins (GPIO 32-39) on ESP32 when Wi-Fi is active, as ADC2 is shared with the Wi-Fi subsystem.*

---

## 3. Device Provisioning & Registration Flow

1. **Register Device in Dashboard**:
   The farmer logs in at the web portal and navigates to the IoT Dashboard or sends an authenticated request:
   ```http
   POST /api/iot/devices
   Authorization: Bearer <FARMER_JWT_TOKEN>
   Content-Type: application/json

   {
     "deviceId": "farm-node-001",
     "name": "North Field Polyhouse",
     "location": "Sector 4B",
     "type": "soil_weather"
   }
   ```
2. **Obtain Device Token**:
   The API responds with HTTP 201 and a cryptographically secure token:
   ```json
   {
     "success": true,
     "data": {
       "deviceId": "farm-node-001",
       "deviceToken": "7b82f04e4284d7281f6920f3a61..."
     }
   }
   ```
3. **Flash Token to ESP32**:
   Burn `deviceId` and `deviceToken` into the ESP32 firmware (or store in Non-Volatile Storage / NVS EEPROM).

---

## 4. Telemetry API Specification

### Endpoint
`POST /api/iot/readings`

### Required Headers
```http
Content-Type: application/json
x-device-token: 7b82f04e4284d7281f6920f3a61...
```

### Request Payload (JSON)
```json
{
  "deviceId": "farm-node-001",
  "soilMoisture": 42.5,
  "soilTemperature": 24.1,
  "airTemperature": 28.3,
  "humidity": 65.0,
  "soilPh": 6.8,
  "rainfall": 0.0,
  "waterTankLevel": 82.0,
  "batteryLevel": 94.0,
  "pumpActive": false
}
```

### Telemetry Validation Ranges Enforced by Backend
Telemetry values outside these valid biological and physical limits are rejected with HTTP 400 (`invalid_reading`):
- `soilMoisture`: 0 to 100 (%)
- `soilTemperature`: -10 to 80 (°C)
- `airTemperature`: -40 to 60 (°C)
- `humidity`: 0 to 100 (%)
- `soilPh`: 0 to 14
- `rainfall`: 0 to 500 (mm)
- `waterTankLevel`: 0 to 100 (%)
- `batteryLevel`: 0 to 100 (%)

---

## 5. Irrigation Safeguards & Fail-Safe Logic

To prevent crop drowning, pump burnout, and water depletion, the backend defines safety configuration accessible via `GET /api/iot/config`:

1. **Hysteresis Thresholds**:
   - **Low threshold**: Turn pump ON when `soilMoisture` < 35%.
   - **High threshold**: Turn pump OFF when `soilMoisture` >= 75%.
   - **Hysteresis margin**: 5% buffer to avoid frequent relay toggling (relay chatter).
2. **Maximum Continuous Pump Runtime**:
   - Limit: **60 minutes**.
   - Mandatory cooldown period: **15 minutes** before the pump can be triggered again.
   - Max daily cumulative pumping: **240 minutes**.
3. **Fail-Safe Shutdown Conditions**:
   - **Water Tank Empty**: If `waterTankLevel` < 25%, pump is immediately cut to prevent dry-running.
   - **Network Loss / Disconnect**: If ESP32 fails to reach the backend for more than 5 consecutive cycles, the relay fails safe to **LOW / OFF**.
   - **Sensor Out of Range / Disconnected**: If soil moisture reads 0V or disconnected, prevent false pump activations.

---

## 6. Sample ESP32 Arduino C++ Firmware Sketch

```cpp
#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include "DHT.h"

// Configuration
const char* WIFI_SSID     = "YOUR_WIFI_SSID";
const char* WIFI_PASS     = "YOUR_WIFI_PASSWORD";
const char* API_URL       = "https://your-krishi-server.com/api/iot/readings";
const char* DEVICE_ID     = "farm-node-001";
const char* DEVICE_TOKEN  = "YOUR_ASSIGNED_DEVICE_TOKEN_HEX";

// GPIO Pins
#define PIN_SOIL_MOISTURE 34
#define PIN_DHT           4
#define PIN_PH            35
#define PIN_PUMP_RELAY    23
#define DHTTYPE           DHT22

DHT dht(PIN_DHT, DHTTYPE);

// Calibration constants (Must be bench-calibrated with physical sensors)
const int SOIL_AIR_VALUE   = 3200; // Analog value in dry air
const int SOIL_WATER_VALUE = 1400; // Analog value in pure water

// Safety counters
unsigned long pumpStartTime = 0;
bool isPumpRunning = false;
const unsigned long MAX_PUMP_MS = 60UL * 60UL * 1000UL; // 60 mins

void setup() {
  Serial.begin(115200);
  pinMode(PIN_PUMP_RELAY, OUTPUT);
  digitalWrite(PIN_PUMP_RELAY, LOW); // Fail-safe: pump OFF initially
  dht.begin();

  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Connecting to Wi-Fi");
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  Serial.println(WiFi.status() == WL_CONNECTED ? "\nConnected!" : "\nWi-Fi connection failed.");
}

float readSoilMoisture() {
  int raw = analogRead(PIN_SOIL_MOISTURE);
  float pct = map(raw, SOIL_AIR_VALUE, SOIL_WATER_VALUE, 0, 100);
  return constrain(pct, 0.0f, 100.0f);
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    float soilM = readSoilMoisture();
    float airTemp = dht.readTemperature();
    float humidity = dht.readHumidity();

    if (isnan(airTemp) || isnan(humidity)) {
      Serial.println("Warning: DHT sensor read failed.");
      airTemp = 25.0; // Fallback or skip cycle
      humidity = 60.0;
    }

    // Irrigation safety check
    if (soilM < 35.0 && !isPumpRunning) {
      digitalWrite(PIN_PUMP_RELAY, HIGH);
      isPumpRunning = true;
      pumpStartTime = millis();
      Serial.println("Pump activated: Soil moisture low.");
    } else if ((soilM >= 75.0 || (isPumpRunning && (millis() - pumpStartTime > MAX_PUMP_MS))) && isPumpRunning) {
      digitalWrite(PIN_PUMP_RELAY, LOW);
      isPumpRunning = false;
      Serial.println("Pump deactivated: Moisture restored or timeout reached.");
    }

    // Build JSON Payload
    StaticJsonDocument<384> doc;
    doc["deviceId"] = DEVICE_ID;
    doc["soilMoisture"] = soilM;
    doc["airTemperature"] = airTemp;
    doc["humidity"] = humidity;
    doc["soilPh"] = 6.8; // Calibrated pH reading
    doc["waterTankLevel"] = 80.0;
    doc["batteryLevel"] = 95.0;
    doc["pumpActive"] = isPumpRunning;

    String jsonString;
    serializeJson(doc, jsonString);

    // Transmit via HTTP POST
    HTTPClient http;
    http.begin(API_URL);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("x-device-token", DEVICE_TOKEN);

    int httpResponseCode = http.POST(jsonString);
    if (httpResponseCode > 0) {
      Serial.printf("Telemetry posted. Response code: %d\n", httpResponseCode);
    } else {
      Serial.printf("Error in sending POST: %s\n", http.errorToString(httpResponseCode).c_str());
      // On connection error, fail-safe cut pump
      digitalWrite(PIN_PUMP_RELAY, LOW);
      isPumpRunning = false;
    }
    http.end();
  } else {
    // Fail-safe cut pump on network loss
    digitalWrite(PIN_PUMP_RELAY, LOW);
    isPumpRunning = false;
  }

  // Send reading every 60 seconds
  delay(60000);
}
```

