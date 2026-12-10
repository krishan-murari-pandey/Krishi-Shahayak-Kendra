// ============================================================
// IoT Service Layer — Real-Time Telemetry, History & Socket.IO
// ============================================================
import { io } from 'socket.io-client';
import { getAuthHeaders, getAuthToken, getApiBaseUrl } from '../store.js';

const SERVER = getApiBaseUrl();

// ---- Alert Logic ----
export function getIotAlerts(reading, lang = 'en') {
  if (!reading) return [];
  const alerts = [];
  const isHi = lang === 'hi';

  const moisture = reading.moisturePercentage ?? reading.soilMoisture;
  const soilStatus = reading.soilStatus || (moisture != null ? (moisture <= 35 ? 'DRY' : 'HEALTHY') : 'UNKNOWN');
  const pumpState = reading.reportedPumpStatus || (typeof reading.pumpStatus === 'boolean' ? (reading.pumpStatus ? 'ON' : 'OFF') : 'UNKNOWN');
  const diag = reading.deviceDiagnostics || {};

  if (!reading.online) {
    alerts.push({
      level: 'critical',
      icon: '📡',
      msg: isHi
        ? 'ESP32 डिवाइस ऑफलाइन है! Wi-Fi, बिजली और सेंसर कनेक्शन जांचें।'
        : 'ESP32 device is OFFLINE! Check power, Wi-Fi, and sensor connectivity.'
    });
  } else if (reading.stale) {
    alerts.push({
      level: 'warning',
      icon: '⏳',
      msg: isHi
        ? 'डेटा पुराना (Stale) हो रहा है — डिवाइस से नया अपडेट प्रतीक्षित है।'
        : 'Telemetry is STALE — waiting for fresh reading from ESP32.'
    });
  }

  if (diag.sensorValid === false || soilStatus === 'UNKNOWN') {
    alerts.push({
      level: 'critical',
      icon: '⚠️',
      msg: diag.lastError
        ? `${isHi ? 'सेंसर त्रुटि:' : 'Sensor fault:'} ${diag.lastError}`
        : (isHi ? 'मिट्टी सेंसर रीडिंग अमान्य है! सुरक्षा हेतु पंप बंद है।' : 'Soil sensor reading invalid! Pump safely forced OFF.')
    });
  } else if (soilStatus === 'DRY' || (moisture != null && moisture <= 35)) {
    alerts.push({
      level: 'critical',
      icon: '💧',
      msg: isHi
        ? `मिट्टी सूखी है (${moisture}%)। ESP32 स्थानीय ऑटो-सिंचाई सक्रिय कर रहा है (अधिकतम 10 सेकंड/चक्र)।`
        : `Soil is DRY (${moisture}%). ESP32 local safety irrigation triggers automatically (max 10s/cycle).`
    });
  }

  if (pumpState === 'ON') {
    alerts.push({
      level: 'info',
      icon: '⚙️',
      msg: isHi
        ? 'सिंचाई पंप अभी चालू (ON) है। 10-सेकंड सुरक्षा टाइमर सक्रिय।'
        : 'Irrigation pump is currently ON. 10-second hardware safety limit active.'
    });
  }

  if (diag.lastError && diag.sensorValid !== false) {
    alerts.push({
      level: 'warning',
      icon: '📶',
      msg: `${isHi ? 'डिवाइस चेतावनी:' : 'Device diagnostic warning:'} ${diag.lastError}`
    });
  }

  return alerts;
}

// ---- Farmer Recommendation Messages ----
export function getIotRecommendation(reading, lang = 'en') {
  if (!reading) return [];
  const isHi = lang === 'hi';
  const recs = [];
  const moisture = reading.moisturePercentage ?? reading.soilMoisture;
  const diag = reading.deviceDiagnostics || {};

  if (diag.sensorValid === false) {
    recs.push(isHi
      ? '🔧 मिट्टी नमी सेंसर के तार (GPIO 34, VCC 3.3V, GND) जांचें।'
      : '🔧 Inspect soil moisture probe wiring on GPIO 34, 3.3V, and GND.');
    return recs;
  }

  if (moisture != null && moisture <= 35) {
    recs.push(isHi
      ? '💧 मिट्टी की नमी 35% से कम है। पंप 10 सेकंड के सुरक्षित चक्र के बाद 3 सेकंड सोखने की जांच करेगा।'
      : '💧 Soil moisture is <= 35%. ESP32 runs a 10s max pump cycle followed by a 3s soak check.');
  } else if (moisture != null && moisture >= 60) {
    recs.push(isHi
      ? '✅ मिट्टी में पर्याप्त नमी (≥60%) है। सिंचाई की आवश्यकता नहीं है।'
      : '✅ Soil moisture is healthy (≥60%). No irrigation needed right now.');
  } else if (moisture != null) {
    recs.push(isHi
      ? '🌿 नमी मध्यम स्तर (35–60%) में है — पंप बंद रहेगा जब तक नमी 35% से नीचे न जाए।'
      : '🌿 Moisture is in optimal hysteresis band (35–60%) — pump remains OFF until <= 35%.');
  }

  if (reading.rawADC != null) {
    recs.push(isHi
      ? `📊 वर्तमान Raw ADC: ${reading.rawADC} (कैलिब्रेशन: सूखी=3000, गीली=1400)।`
      : `📊 Current Raw ADC: ${reading.rawADC} (Calibration bounds: Dry=3000, Wet=1400).`);
  }

  return recs;
}

// ---- API Functions ----
export async function fetchIotDevices() {
  try {
    const res = await fetch(`${SERVER}/api/iot/devices`, { headers: getAuthHeaders() });
    if (!res.ok) return [];
    const json = await res.json();
    return json.success && Array.isArray(json.data) ? json.data : [];
  } catch (err) {
    console.warn('[iot] Failed to fetch IoT devices:', err?.message);
    return [];
  }
}

export async function registerIotDevice({ deviceId, name, location }) {
  const res = await fetch(`${SERVER}/api/iot/devices`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ deviceId, name, location, type: 'esp32_soil_irrigation' })
  });
  return res.json();
}

export async function fetchLatestReading(deviceId = '') {
  const qs = deviceId ? `?deviceId=${encodeURIComponent(deviceId)}` : '';
  const res = await fetch(`${SERVER}/api/iot/latest${qs}`, { headers: getAuthHeaders() });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return json.success ? json.data : null;
}

export async function fetchIotHistory(deviceId = '', limit = 40, page = 1) {
  const params = new URLSearchParams({ limit: String(limit), page: String(page) });
  if (deviceId) params.set('deviceId', deviceId);
  const res = await fetch(`${SERVER}/api/iot/history?${params.toString()}`, { headers: getAuthHeaders() });
  if (!res.ok) return { readings: [], total: 0 };
  const json = await res.json();
  return {
    readings: json.success && Array.isArray(json.data) ? json.data : [],
    total: json.pagination?.total || 0,
    deviceId: json.pagination?.deviceId || deviceId
  };
}

export async function fetchDeviceStatus(deviceId = '') {
  const qs = deviceId ? `?deviceId=${encodeURIComponent(deviceId)}` : '';
  const res = await fetch(`${SERVER}/api/iot/device-status${qs}`, { headers: getAuthHeaders() });
  if (!res.ok) return null;
  const json = await res.json();
  return json.success ? json.data : null;
}

export async function fetchIotReading(deviceId = 'esp32-soil-01', lang = 'en') {
  try {
    const reading = await fetchLatestReading(deviceId);
    if (reading) {
      return {
        reading,
        alerts: getIotAlerts(reading, lang),
        recommendations: getIotRecommendation(reading, lang),
        isMock: false
      };
    }
  } catch (err) {
    console.warn('[iot] Live reading fetch error:', err?.message);
  }
  return { reading: null, alerts: [], recommendations: [], isMock: false };
}

export async function fetchIotAlerts(deviceId = 'esp32-soil-01', lang = 'en') {
  const { alerts } = await fetchIotReading(deviceId, lang);
  return alerts;
}

// ---- Socket.IO Real-Time Subscription ----
export function connectIotSocket(deviceId, {
  onReading,
  onDeviceStatus,
  onError,
  onConnectionStateChange
} = {}) {
  const token = getAuthToken();
  if (!token) {
    onConnectionStateChange?.('UNAUTHENTICATED');
    return { disconnect: () => {}, subscribe: () => {} };
  }

  const baseUrl = SERVER || (typeof window !== 'undefined' ? window.location.origin : '');
  const socket = io(baseUrl, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1500,
    reconnectionDelayMax: 10000
  });

  let activeSubscribedId = deviceId;

  const subscribeTo = (id) => {
    if (!id) return;
    if (activeSubscribedId && activeSubscribedId !== id) {
      socket.emit('device:unsubscribe', { deviceId: activeSubscribedId });
    }
    activeSubscribedId = id;
    socket.emit('device:subscribe', { deviceId: id });
  };

  socket.on('connect', () => {
    onConnectionStateChange?.('CONNECTED');
    if (activeSubscribedId) {
      socket.emit('device:subscribe', { deviceId: activeSubscribedId });
    }
  });

  socket.on('disconnect', () => {
    onConnectionStateChange?.('DISCONNECTED');
  });

  socket.on('connect_error', (err) => {
    onConnectionStateChange?.('ERROR', err?.message || 'Socket connection failed');
  });

  socket.io.on('reconnect_attempt', () => {
    onConnectionStateChange?.('RECONNECTING');
  });

  socket.on('iot:reading', (payload) => {
    if (!activeSubscribedId || payload?.deviceId === activeSubscribedId) {
      onReading?.(payload);
    }
  });

  socket.on('iot:device-status', (payload) => {
    if (!activeSubscribedId || payload?.deviceId === activeSubscribedId) {
      onDeviceStatus?.(payload);
    }
  });

  socket.on('iot:error', (payload) => {
    if (!activeSubscribedId || payload?.deviceId === activeSubscribedId) {
      onError?.(payload);
    }
  });

  return {
    subscribe: subscribeTo,
    disconnect: () => {
      try {
        if (activeSubscribedId) socket.emit('device:unsubscribe', { deviceId: activeSubscribedId });
        socket.disconnect();
      } catch {
        // ignore cleanup errors
      }
    }
  };
}
