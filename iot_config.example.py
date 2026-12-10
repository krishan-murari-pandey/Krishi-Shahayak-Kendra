# Copy this file to iot_config.py on your ESP32 (never commit iot_config.py with real secrets)

WIFI_SSID = "YOUR_WIFI_SSID"
WIFI_PASSWORD = "YOUR_WIFI_PASSWORD"

# Local Wi-Fi testing: use your computer's LAN IP (never 127.0.0.1 or localhost on ESP32)
# Production: use your public HTTPS backend URL
API_URL = "http://10.71.144.239:8787/api/iot/reading"

DEVICE_ID = "esp32-soil-01"
DEVICE_TOKEN = "REPLACE_WITH_IOT_DEVICE_SECRET_OR_REGISTERED_TOKEN"

# Optional overrides
TELEMETRY_INTERVAL_SEC = 5
IRRIGATION_COOLDOWN_SEC = 15
DRY_RAW = 3000
WET_RAW = 1400
DRY_LIMIT = 35
WET_LIMIT = 60
PUMP_MAX_TIME = 10
RELAY_ACTIVE_LOW = True
