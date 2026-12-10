# System Architecture — Krishi Sahayak Kendra

## 1. Repository Layout

```text
├── api/index.js              # Serverless Express entry export
├── docs/                     # Architecture and setup documentation
├── screenshots/              # Verified application screenshots for README
├── server/
│   ├── config/
│   │   ├── db.js             # Lazy MongoDB connection with failure cooldown
│   │   └── index.js          # Environment config, timeouts, model constants
│   ├── middlewares/
│   │   └── auth.js           # JWT verification and role authorization
│   ├── models/index.js       # Mongoose schemas (User, Product, Purchase, IotDevice, IotReading, ExpertRequest)
│   ├── routes/
│   │   ├── auth.js           # v1/v2 login & registration
│   │   ├── products.js       # Marketplace CRUD & filters
│   │   ├── purchases.js      # Buyer orders & seller order views
│   │   ├── iot.js            # ESP32 ingestion, latest, history, device-status, config
│   │   ├── expert.js         # Farmer-to-expert consultation requests
│   │   ├── admin.js          # Admin aggregate analytics & farmer directory
│   │   └── misc.js           # AI advisory (/predict), market snapshot, schemes, voice Q&A
│   ├── socket.js             # Socket.IO server, JWT handshake, device rooms, offline watchdog
│   ├── utils/helpers.js      # Gemini, Pl@ntNet, Data.gov.in, encryption, local-db helpers
│   └── index.js              # Express app + HTTP server + rate limiters
├── src/
│   ├── api/                  # Frontend API & Socket.IO wrappers
│   ├── components/           # Navbar, AppShell, WeatherWidget, LanguageSelector, Toast, icons
│   ├── i18n/                 # en, hi, pa, mr, bn, te localization
│   ├── pages/                # Application views (Home, Services, Dashboards, AI tools, Knowledge, IoT)
│   ├── styles/               # Modular CSS with Day & Night mode support
│   ├── utils/image.js        # Client-side compression & leaf-structure validation
│   ├── main.js               # Route registry, theme & service worker bootstrap
│   ├── router.js             # Hash router
│   └── store.js              # Local session/auth store & API URL resolver
├── main.py                   # ESP32 MicroPython firmware
└── iot_config.example.py     # ESP32 Wi-Fi & token configuration template
```

## 2. IoT Telemetry & Fail-Safe Flow

1. **ESP32 Local Control Loop (`main.py`):**
   - Initializes GPIO `26` (`RELAY_PIN`) to OFF immediately on startup (`1` when `RELAY_ACTIVE_LOW = True`).
   - Collects 12 ADC samples on `GPIO 34`, trims top/bottom outliers, and rejects disconnected/shorted values outside `[50, 4094]`.
   - Applies hysteresis (`<= 35%` starts watering; `>= 60%` stops watering), enforces a hard `10s` maximum continuous pump runtime, and waits a `15s` cooldown before re-triggering.
   - Posts telemetry to `POST /api/iot/reading` with `x-device-token` every 5 seconds or immediately on pump/soil state transitions. Network failures never interrupt local irrigation safety.

2. **Backend Validation & Real-Time Broadcast (`server/routes/iot.js`, `server/socket.js`):**
   - Validates `deviceId`, `rawADC` (`0–4095`), `moisturePercentage` (`0–100`), `soilStatus` (`DRY | HEALTHY | UNKNOWN`), `reportedPumpStatus` (`ON | OFF | UNKNOWN`), and `deviceDiagnostics`.
   - Authenticates devices using constant-time `crypto.timingSafeEqual` comparison against `IotDevice.deviceToken`, `IOT_DEVICE_TOKENS`, or `IOT_DEVICE_SECRET`.
   - Persists readings to MongoDB (with `{ deviceId: 1, timestamp: -1 }`, `{ farmerId: 1, timestamp: -1 }`, and 90-day TTL indexes) or `server/data/local-db.json` when MongoDB is unavailable.
   - Emits `iot:reading`, `iot:device-status`, and `iot:error` to JWT-authenticated Socket.IO clients subscribed to authorized device rooms.
   - Watchdog checks every 15 seconds and marks devices `OFFLINE` after `IOT_OFFLINE_TIMEOUT_MS` (default 45 seconds).

## 3. Core API Surface

| Domain | Endpoints | Auth |
|---|---|---|
| Auth | `POST /api/auth/v2/register`, `POST /api/auth/v2/login` | Public (rate-limited) |
| Marketplace | `GET/POST /api/products`, `DELETE /api/products/:id`, `POST /api/purchases`, `GET /api/purchases/buyer/:id`, `GET /api/purchases/seller/:id` | JWT (`seller`/`buyer`/`admin`) |
| AI Advisory | `POST /api/predict`, `POST /api/voice/query`, `ALL /api/market-snapshot`, `POST /api/product-price-advisory` | Rate-limited (`aiLimiter`) |
| IoT Ingestion | `POST /api/iot/reading` (alias `/api/iot/readings`) | `x-device-token` |
| IoT Dashboard | `GET /api/iot/latest`, `GET /api/iot/history`, `GET /api/iot/device-status`, `GET/POST /api/iot/devices`, `GET /api/iot/config` | JWT |
| Public Info | `GET /api/health`, `GET /api/schemes` | Public |
