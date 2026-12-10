from machine import Pin, ADC, I2C, PWM
import time
import network
import gc

try:
    import ujson as json
except ImportError:
    import json

try:
    import urequests as requests
except ImportError:
    try:
        import requests
    except ImportError:
        requests = None

try:
    import iot_config
except ImportError:
    iot_config = None


def _cfg(name, default):
    if iot_config is not None and hasattr(iot_config, name):
        return getattr(iot_config, name)
    return default


# =================================
# WIFI & BACKEND SETTINGS
# Store actual credentials in iot_config.py (gitignored)
# =================================
SSID = _cfg("WIFI_SSID", "YOUR_WIFI_SSID")
PASSWORD = _cfg("WIFI_PASSWORD", "YOUR_WIFI_PASSWORD")
API_URL = _cfg("API_URL", "http://10.71.144.239:8787/api/iot/reading")
DEVICE_ID = _cfg("DEVICE_ID", "esp32-soil-01")
DEVICE_TOKEN = _cfg("DEVICE_TOKEN", "REPLACE_WITH_DEVICE_TOKEN")
FIRMWARE_VERSION = "ksk-esp32-micropython-v2.0"

# =================================
# ESP32 PIN CONFIGURATION (Verified from main.py)
# =================================
SOIL_PIN = 34
RELAY_PIN = 26
RED_LED_PIN = 25
GREEN_LED_PIN = 27
BUZZER_PIN = 14

SDA_PIN = 21
SCL_PIN = 22

# =================================
# MOISTURE CALIBRATION & SAFETY LIMITS
# Change DRY_RAW / WET_RAW after bench calibration
# =================================
DRY_RAW = int(_cfg("DRY_RAW", 3000))
WET_RAW = int(_cfg("WET_RAW", 1400))

DRY_LIMIT = int(_cfg("DRY_LIMIT", 35))
WET_LIMIT = int(_cfg("WET_LIMIT", 60))

# Hard safety cap: never allow continuous pump runtime > 10 seconds
PUMP_MAX_TIME = min(10, max(1, int(_cfg("PUMP_MAX_TIME", 10))))
IRRIGATION_COOLDOWN_SEC = max(5, int(_cfg("IRRIGATION_COOLDOWN_SEC", 15)))
SOAK_WAIT_SEC = 3
TELEMETRY_INTERVAL_SEC = max(2, int(_cfg("TELEMETRY_INTERVAL_SEC", 5)))
WIFI_RECONNECT_INTERVAL_SEC = 15

# Physical sensor sanity bounds (12-bit ADC: 0-4095)
ADC_VALID_MIN = 50
ADC_VALID_MAX = 4094

# Most 5V relay optocoupler modules are active LOW (verify with hardware!)
RELAY_ACTIVE_LOW = bool(_cfg("RELAY_ACTIVE_LOW", True))

# =================================
# FAIL-SAFE OUTPUT INITIALIZATION FIRST
# =================================
relay = Pin(RELAY_PIN, Pin.OUT)
red_led = Pin(RED_LED_PIN, Pin.OUT)
green_led = Pin(GREEN_LED_PIN, Pin.OUT)

pump_is_on = False
pump_started_ms = 0
last_pump_stop_ms = -IRRIGATION_COOLDOWN_SEC * 1000
boot_ms = time.ticks_ms()


def pump_off():
    global pump_is_on, last_pump_stop_ms
    relay.value(1 if RELAY_ACTIVE_LOW else 0)
    if pump_is_on:
        last_pump_stop_ms = time.ticks_ms()
    pump_is_on = False


def pump_on():
    global pump_is_on, pump_started_ms
    relay.value(0 if RELAY_ACTIVE_LOW else 1)
    if not pump_is_on:
        pump_started_ms = time.ticks_ms()
    pump_is_on = True


def leds_off():
    red_led.off()
    green_led.off()


# Immediately enforce Pump OFF and LEDs OFF on boot
pump_off()
leds_off()

# =================================
# SOIL SENSOR (ADC1 - Safe with Wi-Fi active)
# =================================
soil = ADC(Pin(SOIL_PIN))
soil.atten(ADC.ATTN_11DB)
soil.width(ADC.WIDTH_12BIT)

# =================================
# BUZZER (PWM)
# =================================
buzzer = PWM(Pin(BUZZER_PIN))
buzzer.duty_u16(0)


def buzzer_tone(freq, duration):
    try:
        buzzer.freq(freq)
        buzzer.duty_u16(25000)
        time.sleep_ms(duration)
    finally:
        buzzer.duty_u16(0)


def melody():
    notes = [
        (523, 180),
        (659, 180),
        (784, 180),
        (1047, 300)
    ]
    for freq, duration in notes:
        buzzer_tone(freq, duration)
        time.sleep_ms(50)


def wet_beep():
    buzzer_tone(1200, 300)


# =================================
# LCD I2C DRIVER (16x2 PCF8574)
# =================================
class LCD:
    def __init__(self, i2c_bus, address):
        self.i2c = i2c_bus
        self.addr = address
        self.backlight = 0x08
        time.sleep_ms(50)

        self.write4(0x30)
        time.sleep_ms(5)
        self.write4(0x30)
        time.sleep_ms(1)
        self.write4(0x30)
        self.write4(0x20)

        self.command(0x28)
        self.command(0x0C)
        self.command(0x06)
        self.command(0x01)
        time.sleep_ms(5)

    def expander(self, data):
        self.i2c.writeto(self.addr, bytes([data | self.backlight]))

    def write4(self, data):
        self.expander(data | 0x04)
        self.expander(data & ~0x04)

    def send(self, data, mode):
        high = data & 0xF0
        low = (data << 4) & 0xF0

        self.expander(high | mode | 0x04)
        self.expander(high | mode)

        self.expander(low | mode | 0x04)
        self.expander(low | mode)

    def command(self, cmd):
        self.send(cmd, 0x00)

    def write_char(self, char):
        self.send(ord(char), 0x01)

    def clear(self):
        self.command(0x01)
        time.sleep_ms(2)

    def move_to(self, col, row):
        offsets = [0x00, 0x40]
        self.command(0x80 | (col + offsets[row]))

    def putstr(self, text):
        for char in str(text):
            self.write_char(char)

    def show(self, line1, line2):
        self.clear()
        l1 = str(line1)[:16]
        l2 = str(line2)[:16]
        self.move_to(0, 0)
        self.putstr(l1 + " " * (16 - len(l1)))
        self.move_to(0, 1)
        self.putstr(l2 + " " * (16 - len(l2)))


lcd = None
try:
    i2c = I2C(0, scl=Pin(SCL_PIN), sda=Pin(SDA_PIN), freq=100000)
    devices = i2c.scan()
    if 0x27 in devices:
        lcd = LCD(i2c, 0x27)
    elif 0x3F in devices:
        lcd = LCD(i2c, 0x3F)
    else:
        print("WARN: LCD not detected on I2C bus (0x27/0x3F). Continuing headless.")
except Exception as lcd_err:
    print("WARN: LCD init error:", lcd_err)
    lcd = None


def lcd_show(line1, line2):
    if lcd is None:
        return
    try:
        lcd.show(line1, line2)
    except Exception as err:
        print("WARN: LCD write error:", err)


# =================================
# SENSOR READING & VALIDATION
# =================================
def validate_calibration():
    if DRY_RAW == WET_RAW:
        return False, "Invalid calibration: DRY_RAW equals WET_RAW"
    if DRY_RAW < 0 or DRY_RAW > 4095 or WET_RAW < 0 or WET_RAW > 4095:
        return False, "Invalid calibration: raw bounds outside 0-4095"
    if DRY_LIMIT >= WET_LIMIT:
        return False, "Invalid hysteresis: DRY_LIMIT must be < WET_LIMIT"
    return True, ""


def read_soil_sensor():
    cal_ok, cal_err = validate_calibration()
    if not cal_ok:
        return {
            "rawADC": None,
            "moisturePercentage": None,
            "soilStatus": "UNKNOWN",
            "sensorValid": False,
            "error": cal_err
        }

    samples = []
    try:
        for _ in range(12):
            samples.append(soil.read())
            time.sleep_ms(10)
    except Exception as adc_err:
        return {
            "rawADC": None,
            "moisturePercentage": None,
            "soilStatus": "UNKNOWN",
            "sensorValid": False,
            "error": "ADC read error: " + str(adc_err)
        }

    samples.sort()
    trimmed = samples[2:-2]  # Drop 2 lowest and 2 highest noise spikes
    raw = sum(trimmed) // len(trimmed)

    if raw < ADC_VALID_MIN or raw > ADC_VALID_MAX:
        return {
            "rawADC": raw,
            "moisturePercentage": None,
            "soilStatus": "UNKNOWN",
            "sensorValid": False,
            "error": "Soil sensor out of range (raw=" + str(raw) + "); check wiring"
        }

    moisture = (DRY_RAW - raw) * 100.0 / (DRY_RAW - WET_RAW)
    moisture = round(max(0.0, min(100.0, moisture)), 1)
    soil_status = "DRY" if moisture <= DRY_LIMIT else "HEALTHY"

    print("Raw:", raw, "Moisture:", moisture, "%", "Status:", soil_status)
    return {
        "rawADC": raw,
        "moisturePercentage": moisture,
        "soilStatus": soil_status,
        "sensorValid": True,
        "error": ""
    }


def cooldown_remaining_sec():
    if pump_is_on:
        return 0
    elapsed_ms = time.ticks_diff(time.ticks_ms(), last_pump_stop_ms)
    rem_ms = (IRRIGATION_COOLDOWN_SEC * 1000) - elapsed_ms
    return max(0, int((rem_ms + 999) // 1000))


# =================================
# WELCOME SCREEN
# =================================
def welcome():
    lcd_show("WELCOME TO", "SMART IRRIGATION")
    melody()
    lcd_show("SYSTEM LOADING", "PLEASE WAIT...")
    for i in range(4):
        buzzer_tone(700 + i * 100, 120)
        time.sleep_ms(300)
    buzzer.duty_u16(0)


# =================================
# WIFI CONNECTION & TELEMETRY
# =================================
wlan = network.WLAN(network.STA_IF)
last_wifi_attempt_ms = -WIFI_RECONNECT_INTERVAL_SEC * 1000
last_telemetry_ms = -TELEMETRY_INTERVAL_SEC * 1000
http_fail_count = 0
last_network_error = ""


def connect_wifi():
    global last_wifi_attempt_ms, last_network_error
    lcd_show("Connecting WiFi", "Please wait...")
    wlan.active(True)
    last_wifi_attempt_ms = time.ticks_ms()

    if not SSID or SSID == "YOUR_WIFI_SSID":
        lcd_show("WiFi Config", "Set iot_config")
        last_network_error = "WiFi credentials not configured"
        time.sleep(2)
        return wlan

    if not wlan.isconnected():
        try:
            wlan.connect(SSID, PASSWORD)
        except Exception as err:
            last_network_error = "WiFi connect error: " + str(err)
            print("WARN:", last_network_error)

    for _ in range(30):
        if wlan.isconnected():
            ip = wlan.ifconfig()[0]
            lcd_show("WiFi Connected", "IP: " + ip)
            print("WiFi Connected:", wlan.ifconfig())
            last_network_error = ""
            time.sleep(2)
            return wlan
        time.sleep(0.5)

    lcd_show("WiFi Not Found", "Local Auto Mode")
    last_network_error = "WiFi connection timeout; running local irrigation"
    print("WiFi connection failed — continuing local autonomous mode")
    time.sleep(2)
    return wlan


def reconnect_wifi_if_needed():
    global last_wifi_attempt_ms, last_network_error
    if wlan.isconnected():
        return True
    if not SSID or SSID == "YOUR_WIFI_SSID":
        return False

    now = time.ticks_ms()
    if time.ticks_diff(now, last_wifi_attempt_ms) < WIFI_RECONNECT_INTERVAL_SEC * 1000:
        return False

    last_wifi_attempt_ms = now
    try:
        wlan.active(True)
        wlan.connect(SSID, PASSWORD)
        # Brief bounded wait so local irrigation loop stays responsive
        for _ in range(8):
            if wlan.isconnected():
                print("WiFi Reconnected:", wlan.ifconfig())
                last_network_error = ""
                return True
            time.sleep_ms(250)
        last_network_error = "WiFi disconnected; retrying in background"
    except Exception as err:
        last_network_error = "WiFi reconnect error: " + str(err)
    return False


def post_telemetry(sensor_data, force=False):
    global last_telemetry_ms, http_fail_count, last_network_error

    now = time.ticks_ms()
    if not force and time.ticks_diff(now, last_telemetry_ms) < TELEMETRY_INTERVAL_SEC * 1000:
        return False

    if not wlan.isconnected():
        if not reconnect_wifi_if_needed():
            return False

    if requests is None:
        last_network_error = "urequests module unavailable in MicroPython build"
        return False

    last_telemetry_ms = now
    wifi_ok = wlan.isconnected()
    rssi = None
    ip_addr = ""
    if wifi_ok:
        try:
            rssi = wlan.status("rssi")
        except Exception:
            rssi = None
        try:
            ip_addr = wlan.ifconfig()[0]
        except Exception:
            ip_addr = ""

    pump_runtime_sec = 0
    if pump_is_on:
        pump_runtime_sec = round(time.ticks_diff(now, pump_started_ms) / 1000.0, 1)

    err_msg = sensor_data.get("error") or last_network_error

    payload = {
        "deviceId": DEVICE_ID,
        "rawADC": sensor_data.get("rawADC"),
        "moisturePercentage": sensor_data.get("moisturePercentage"),
        "soilStatus": sensor_data.get("soilStatus", "UNKNOWN"),
        "reportedPumpStatus": "ON" if pump_is_on else "OFF",
        "deviceDiagnostics": {
            "wifiConnected": wifi_ok,
            "rssi": rssi,
            "ip": ip_addr,
            "uptimeSeconds": int(time.ticks_diff(now, boot_ms) // 1000),
            "freeMemoryBytes": gc.mem_free(),
            "sensorValid": bool(sensor_data.get("sensorValid", False)),
            "pumpRuntimeSeconds": pump_runtime_sec,
            "cooldownRemainingSeconds": cooldown_remaining_sec(),
            "httpFailCount": http_fail_count,
            "lastError": str(err_msg)[:200] if err_msg else "",
            "firmwareVersion": FIRMWARE_VERSION
        }
    }

    headers = {
        "Content-Type": "application/json",
        "x-device-token": DEVICE_TOKEN
    }

    res = None
    try:
        gc.collect()
        body_str = json.dumps(payload)
        try:
            res = requests.post(API_URL, data=body_str, headers=headers, timeout=5)
        except TypeError:
            # Older MicroPython urequests builds do not accept timeout kwarg
            res = requests.post(API_URL, data=body_str, headers=headers)

        status_code = getattr(res, "status_code", 0)
        if 200 <= status_code < 300:
            http_fail_count = 0
            last_network_error = ""
            return True

        http_fail_count += 1
        last_network_error = "HTTP " + str(status_code)
        print("WARN: Telemetry rejected:", last_network_error)
        return False
    except Exception as net_err:
        http_fail_count += 1
        last_network_error = "POST failed: " + str(net_err)
        print("WARN: Telemetry network failure (local mode continues):", net_err)
        return False
    finally:
        if res is not None:
            try:
                res.close()
            except Exception:
                pass
        gc.collect()


# =================================
# AUTOMATIC WATERING CYCLE (FAIL-SAFE)
# =================================
def watering_cycle(initial_sensor_data):
    if not initial_sensor_data.get("sensorValid"):
        pump_off()
        return

    cd = cooldown_remaining_sec()
    if cd > 0:
        lcd_show("COOLDOWN ACTIVE", "Wait " + str(cd) + "s")
        post_telemetry(initial_sensor_data, force=False)
        return

    leds_off()
    red_led.on()
    lcd_show("SOIL IS DRY", "PUMP STARTING")
    print("Dry soil. Pump ON (max", PUMP_MAX_TIME, "s)")

    pump_on()
    post_telemetry(initial_sensor_data, force=True)

    start = time.ticks_ms()
    sensor_data = initial_sensor_data

    try:
        while time.ticks_diff(time.ticks_ms(), start) < PUMP_MAX_TIME * 1000:
            sensor_data = read_soil_sensor()

            if not sensor_data.get("sensorValid"):
                print("CRITICAL: Sensor fault during watering — stopping pump!")
                pump_off()
                post_telemetry(sensor_data, force=True)
                lcd_show("SENSOR FAULT", "PUMP OFF")
                return

            moisture = sensor_data["moisturePercentage"]
            lcd_show("Moisture: " + str(int(moisture)) + "%", "Pump ON")

            # Push live pump-ON reading periodically
            post_telemetry(sensor_data, force=False)

            if moisture >= WET_LIMIT:
                break

            time.sleep_ms(500)
    finally:
        pump_off()

    print("Pump OFF")
    post_telemetry(sensor_data, force=True)
    lcd_show("PUMP STOPPED", "Soil Absorbing")

    # Allow water to soak into soil
    time.sleep(SOAK_WAIT_SEC)

    recheck = read_soil_sensor()
    post_telemetry(recheck, force=True)

    if not recheck.get("sensorValid"):
        red_led.on()
        green_led.off()
        lcd_show("SENSOR FAULT", "Check Probe")
        return

    m_after = recheck["moisturePercentage"]
    if m_after >= WET_LIMIT:
        red_led.off()
        green_led.on()
        lcd_show("SOIL IS WET", "Moisture: " + str(int(m_after)) + "%")
        wet_beep()
        print("Soil is wet")
    else:
        red_led.on()
        green_led.off()
        lcd_show("COOLDOWN WAIT", "Moisture: " + str(int(m_after)) + "%")
        print("Soil still below WET_LIMIT; cooldown active for", IRRIGATION_COOLDOWN_SEC, "s")


# =================================
# MAIN PROGRAM
# =================================
def setup():
    pump_off()
    leds_off()
    welcome()
    connect_wifi()
    lcd_show("SMART IRRIGATION", "SYSTEM READY")
    time.sleep(2)


def main():
    setup()

    wet_beep_done = False
    last_soil_status = None

    while True:
        sensor_data = read_soil_sensor()
        sensor_valid = sensor_data.get("sensorValid", False)
        soil_status = sensor_data.get("soilStatus", "UNKNOWN")
        status_changed = soil_status != last_soil_status
        last_soil_status = soil_status

        if not sensor_valid:
            pump_off()
            red_led.on()
            green_led.off()
            wet_beep_done = False
            lcd_show("SENSOR FAULT", "Pump OFF")
            post_telemetry(sensor_data, force=status_changed)
            time.sleep(2)
            continue

        moisture = sensor_data["moisturePercentage"]
        print("Current moisture:", moisture, "%")

        if moisture <= DRY_LIMIT:
            wet_beep_done = False
            watering_cycle(sensor_data)

        elif moisture >= WET_LIMIT:
            pump_off()
            red_led.off()
            green_led.on()
            lcd_show("SOIL IS WET", "Moisture: " + str(int(moisture)) + "%")
            if not wet_beep_done:
                wet_beep()
                wet_beep_done = True
            post_telemetry(sensor_data, force=status_changed)

        else:
            # Hysteresis zone (DRY_LIMIT < moisture < WET_LIMIT): pump remains OFF
            pump_off()
            red_led.off()
            green_led.off()
            lcd_show("SOIL MOISTURE", "Level: " + str(int(moisture)) + "%")
            wet_beep_done = False
            post_telemetry(sensor_data, force=status_changed)

        time.sleep(1)


# =================================
# START PROGRAM WITH FAIL-SAFE CLEANUP
# =================================
try:
    main()

except KeyboardInterrupt:
    pump_off()
    leds_off()
    buzzer.duty_u16(0)
    lcd_show("SYSTEM STOPPED", "Pump OFF")

except Exception as e:
    pump_off()
    leds_off()
    buzzer.duty_u16(0)
    print("ERROR:", e)
    lcd_show("SYSTEM ERROR", "Pump OFF Safe")
