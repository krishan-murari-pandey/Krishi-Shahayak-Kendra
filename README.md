# Krishi Sahayak Kendra

![Vite](https://img.shields.io/badge/Frontend-Vite%20%7C%20JavaScript-4F8F37?style=flat-square)
![Node.js](https://img.shields.io/badge/Backend-Node.js%20%7C%20Express-2F6A96?style=flat-square)
![MongoDB](https://img.shields.io/badge/Database-MongoDB-3D7529?style=flat-square)
![Socket.IO](https://img.shields.io/badge/Realtime-Socket.IO-1E293B?style=flat-square)
![ESP32](https://img.shields.io/badge/IoT-ESP32%20MicroPython-BD8027?style=flat-square)

> **One integrated digital platform for agricultural assistance, market connectivity, and smarter farming decisions.**

---

## 1. Project Introduction

**Krishi Sahayak Kendra** is a full-stack digital agriculture-support web platform integrated with an ESP32 MicroPython smart irrigation node. It was developed to help farmers access crop market listings, disease and soil diagnostics, localized weather advisories, government scheme information, and real-time field soil moisture telemetry from a single interface. By combining web services, multilingual accessibility, and embedded sensor monitoring, the platform bridges everyday farming workflows with practical digital tools.

---

## 2. The Real-World Problem

Small and marginal farmers frequently navigate fragmented tools and information gaps across a crop cycle:

- **Market & Buyer Access:** Heavy dependence on intermediaries and limited visibility into direct buyers.
- **Price Discovery:** Difficulty comparing prevailing mandi price trends before selling produce.
- **Timely Agronomic Guidance:** Delayed access to reliable fertilizer, sowing, and crop-care advice.
- **Early Disease Identification:** Late detection of fungal, bacterial, or pest symptoms leading to avoidable crop loss.
- **Irrigation & Soil Planning:** Over-watering, under-watering, and guesswork around soil suitability.
- **Language & Usability Barriers:** English-only interfaces and complex forms that exclude regional-language farmers.

---

## 3. Development Approach

Krishi Sahayak Kendra follows a unified architecture designed around a clear goal: **bringing farmer advisory tools, marketplace access, and IoT field monitoring together in one accessible system.**

- **Direct Farmer-to-Buyer Connectivity:** Farmers (sellers) list produce with transparent quantities, pricing, and contact options for buyers.
- **Actionable Advisory Tools:** Image-based disease screening, soil parameter analysis, seasonal crop guides, and voice/audio playback support.
- **Fail-Safe IoT Monitoring:** An ESP32 MicroPython node manages local autonomous irrigation using calibrated ADC moisture readings and streams live status to the web dashboard via HTTP and Socket.IO without depending on constant internet connectivity.
- **Resilient Development & Deployment:** Uses MongoDB with compound/TTL indexes for persistence and automatically falls back to local JSON storage during offline development.

---

## 4. Key Features

### Implemented
- **Role-Based Authentication:** JWT-secured registration and login for Farmers (`seller`), Buyers (`buyer`), and Administrators (`admin`), with bcrypt password hashing and server-enforced access control.
- **Farmer Marketplace & Order Tracking:** Farmers can create, view, and delete crop listings with compressed product photos; buyers can filter listings, place orders, and view seller profiles.
- **AI Crop Price Predictor:** Generates estimated mandi price ranges (Min, Recommended, Max), market trend, and selling tips from manual crop details or uploaded crop photos using Google Gemini.
- **Crop Disease Detector:** Combines **Pl@ntNet** botanical species identification with **Gemini Vision** plant-pathology analysis, client-side leaf structure pre-checks, and image compression.
- **Soil Analysis & Crop Advisory:** Evaluates soil type, color, texture, pH, irrigation method, and optional soil photo to output NPK levels, crop suitability scores, soil improvement steps, and browser SpeechSynthesis playback.
- **ESP32 Smart Irrigation & Real-Time IoT Dashboard:**
  - MicroPython firmware (`main.py`) supporting soil moisture ADC (`GPIO 34`), active-LOW relay (`GPIO 26`, 10s hard max runtime, 15s cooldown, hysteresis), status LEDs, PWM buzzer, I2C 16x2 LCD, Wi-Fi reconnect, and authenticated HTTP POST telemetry.
  - Express + **Socket.IO** backend (`POST /api/iot/reading`, `GET /api/iot/latest`, `GET /api/iot/history`, `GET /api/iot/device-status`) with strict range validation, `x-device-token` verification, and a 45s offline watchdog.
  - Real-time frontend dashboard displaying moisture %, raw ADC, soil condition (`DRY` / `HEALTHY` / `UNKNOWN`), pump status (`ON` / `OFF` / `UNKNOWN`), `LIVE` / `STALE` / `OFFLINE` badges, live and historical HTML5 Canvas charts, diagnostics, and recent readings.
- **Knowledge Hub & Ask Krishi AI:** Searchable seasonal calendars (Kharif/Rabi/Zaid), organic pest control recipes, tap-to-call toll-free helplines, browser audio playback, and interactive Gemini Q&A.
- **Hyperlocal Weather & Spray Advisory:** Uses Open-Meteo APIs with browser GPS detection, progressive village/district geocoding fallback, and 5-day farming advisories.
- **Government Schemes Directory:** Categorized, searchable Central agricultural schemes (`PM-KISAN`, `PMFBY`, `KCC`, etc.) with application status tracking.
- **Multilingual UI & Voice Assistant:** Built-in English and Hindi dictionaries with Punjabi, Marathi, Bengali, and Telugu language support, dynamic translation caching, Day/Night themes, and an Admin monitoring panel.

### Partially Implemented / Environment-Dependent
- **Live Agmarknet Mandi Feeds:** Code integration for `data.gov.in` mandi price snapshots is implemented in `server/utils/helpers.js` and falls back to Gemini market estimates when `DATA_GOV_API_KEY` is absent or upstream portals deny access.
- **Persistent Cloud Database & Live WebSockets:** Local development runs with a JSON fallback (`server/data/local-db.json`) when MongoDB is offline; full production persistence requires a running MongoDB / Atlas instance, and live Socket.IO requires a stateful Node server rather than serverless functions.

### Planned / Future Scope
- Physical bench calibration and field durability testing on deployed ESP32 capacitive probes and relay loads.
- Automated SMS/WhatsApp alerts for critical moisture or disease events.
- Multi-zone pump scheduling and soil nutrient sensor expansion.

---

## 5. Application Screenshots

| Homepage & Mandi Snapshot | Services & Digital Tools Hub |
| :---: | :---: |
| <img src="screenshots/01-homepage.png" alt="Homepage and India Mandi Snapshot" width="460" /> | <img src="screenshots/02-services-hub.png" alt="Services Hub" width="460" /> |
| *Landing page featuring multilingual toggle, theme switch, and live Mandi Snapshot.* | *Central directory linking AI tools, Marketplace, Weather, Schemes, Knowledge, and IoT.* |

| Crop Disease Detector | Soil Analysis & Crop Recommendation |
| :---: | :---: |
| <img src="screenshots/03-disease-detector.png" alt="Crop Disease Detector" width="460" /> | <img src="screenshots/04-soil-analysis.png" alt="Soil Analysis and Crop Recommendation" width="460" /> |
| *Camera/file upload workflow backed by Pl@ntNet and Gemini Vision diagnosis.* | *Visual soil type selector, pH slider, water availability, and crop advisory.* |

| Agricultural Knowledge Hub | Government Farmer Schemes |
| :---: | :---: |
| <img src="screenshots/05-knowledge-hub.png" alt="Agricultural Knowledge Hub" width="460" /> | <img src="screenshots/06-government-schemes.png" alt="Government Farmer Schemes" width="460" /> |
| *Interactive Ask Krishi AI assistant, crop calendars, and audio-enabled guides.* | *Searchable and filterable Central agricultural schemes directory.* |

<div align="center">
  <img src="screenshots/07-weather-advisory.png" alt="Weather Forecast and Farming Advisory" width="600" />
  <br />
  <em>Hyperlocal Weather Forecast with GPS detection, progressive city fallback, and 5-day outlook.</em>
</div>

---

## 6. Technology Stack

- **Frontend:** Vanilla JavaScript (ES Modules), Vite 5, HTML5 Canvas, CSS3 (Responsive + Day/Night Theme), Web Speech API, Socket.IO Client (`socket.io-client`)
- **Backend:** Node.js, Express 4, Socket.IO 4, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `compression`, `morgan`, `axios`
- **Database:** MongoDB with Mongoose 9 (plus local JSON development fallback)
- **External APIs:** Google Gemini API (`gemini-2.5-flash`), Pl@ntNet Botanical Identification API, Open-Meteo Weather & Geocoding API, Data.gov.in Agmarknet API (optional)
- **IoT Firmware:** MicroPython for ESP32 (`machine`, `network`, `urequests`, custom PCF8574 I2C 16x2 LCD driver)

---

## 7. System Architecture

```mermaid
flowchart LR
    Farmer["Farmer / Buyer / Admin Browser"] -->|"HTTPS / SPA"| Vite["Vite Frontend (src/)"]
    Vite <-->|"REST API (/api/*)"| Express["Express Server (server/index.js)"]
    Vite <-->|"WebSockets (iot:reading, iot:device-status, iot:error)"| SocketIO["Socket.IO (server/socket.js)"]

    ESP32["ESP32 MicroPython Node (main.py)\nSoil ADC GPIO34 | Relay GPIO26 | LCD | LEDs | Buzzer"] -->|"POST /api/iot/reading\nx-device-token"| Express
    ESP32 -.->|"Autonomous Local Safety Control\n(Max 10s Pump, 15s Cooldown)"| Pump["5V Optocoupler Relay & Pump"]

    Express <--> DB[("MongoDB (Mongoose)\nor Local JSON Fallback")]
    Express -->|"AI Advisory & Vision"| Gemini["Google Gemini API"]
    Express -->|"Botanical ID"| PlantNet["Pl@ntNet API"]
    Express -->|"Mandi Snapshots (Optional)"| DataGov["Data.gov.in API"]
    Vite -->|"Forecast & Geocoding"| OpenMeteo["Open-Meteo API"]
```

---

## 8. Installation and Setup

### Prerequisites
- Node.js 18+ and npm
- MongoDB (local instance or MongoDB Atlas URI) — optional for local dev due to JSON fallback
- ESP32 DevKit + Thonny IDE (only required for IoT hardware node)

### Setup Steps
```bash
# 1. Clone the repository
git clone https://github.com/krishan-murari-pandey/Krishi-Shahayak-Kendra.git
cd Krishi-Shahayak-Kendra

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env and set GEMINI_API_KEY, PLANT_DISEASE_API_KEY, JWT_SECRET,
# KEY_ENCRYPTION_SECRET, MONGODB_URI, and IOT_DEVICE_SECRET

# 4. Start backend API + Socket.IO server (Port 8787)
npm run dev:server

# 5. Start frontend Vite dev server (Port 5173) in a second terminal
npm run dev
```

For production build verification:
```bash
npm run build
npm start
```

For ESP32 MicroPython configuration and detailed architecture, see:
- [docs/setup.md](docs/setup.md)
- [docs/architecture.md](docs/architecture.md)
- [CONTRIBUTING.md](CONTRIBUTING.md)

---

## 9. Future Scope

- Bench-calibrated soil moisture curves across clay, sandy, and alluvial field soils.
- Offline SMS/missed-call alert gateway for low-connectivity rural zones.
- Cooperative/FPO multi-farm inventory aggregation and cold-storage discovery.
- Automated regional language translation pipelines for state-level agricultural bulletins.

---

## 10. Potential Government & Institutional Applications

Krishi Sahayak Kendra is an independent student/developer technology project. As a future possibility, its architecture could be explored for:

- **Agricultural Department Support Initiatives:** Demonstrating localized digital advisory workflows alongside state extension networks.
- **Farmer Awareness & Extension Programmes:** Assisting Krishi Vigyan Kendras (KVKs) with interactive regional-language crop guides and audio playback.
- **Scheme Discovery Support:** Helping farmers explore publicly documented government welfare schemes in a searchable interface.
- **Institutional Pilots & Demonstrations:** Evaluating low-cost ESP32 soil-moisture telemetry in university or polyhouse testbeds.
- **Consent-Based Regional Insights:** Aggregating anonymized crop and soil trends for agricultural planning if deployed with institutional governance.

*Note: This platform has no official government affiliation, approval, or integration, and is not intended to replace official government agricultural portals.*

---

## 11. Project Status

- **Web Platform (Frontend + Express API + Socket.IO):** Implemented and verified via production Vite build (`vite build`) and live API/Socket.IO integration tests (using the local JSON persistence fallback).
- **ESP32 MicroPython Firmware (`main.py`):** Syntax-verified (`py_compile`) and validated with mocked GPIO/ADC/network unit tests. **Physical ESP32 hardware flashing, relay polarity verification, and field ADC calibration remain to be tested on physical hardware.**

---

## 12. Author

**Developed by Krishan Murari Pandey.**

- Repository: [https://github.com/krishan-murari-pandey/Krishi-Shahayak-Kendra](https://github.com/krishan-murari-pandey/Krishi-Shahayak-Kendra)
