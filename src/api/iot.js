// ============================================================
// IoT Mock Service Layer — Krishi Sahayak Kendra
// Realistic mock data that can be replaced with real hardware
// ============================================================

import { getAuthHeaders } from '../store.js';

const SERVER = '';

// ---- Mock Data Generator ----
function generateMockReading(deviceId = 'device-001') {
  const baseTime = new Date().toISOString();
  const hour = new Date().getHours();
  const isMorning = hour >= 6 && hour <= 10;
  const isNight = hour >= 22 || hour <= 5;

  return {
    deviceId,
    timestamp: baseTime,
    soilMoisture: Math.round(35 + Math.random() * 30 + (isMorning ? 10 : 0)),      // % (optimal: 40-70)
    soilTemperature: Math.round((20 + Math.random() * 15) * 10) / 10,               // °C
    airTemperature: Math.round((22 + Math.random() * 18 + (isNight ? -8 : 0)) * 10) / 10,
    humidity: Math.round(45 + Math.random() * 35),                                   // %
    soilPh: Math.round((5.5 + Math.random() * 3) * 10) / 10,                       // optimal: 6.0-7.5
    rainfall: Math.round(Math.random() * 5),                                          // mm today
    waterTankLevel: Math.round(40 + Math.random() * 55),                             // %
    pumpStatus: Math.random() > 0.7,                                                  // on/off
    batteryLevel: Math.round(65 + Math.random() * 30),                               // %
    online: Math.random() > 0.1                                                       // 90% uptime
  };
}

// Cached mock reading that changes every 30 seconds
let _mockCache = null;
let _mockCacheTime = 0;

function getMockReading(deviceId) {
  const now = Date.now();
  if (!_mockCache || now - _mockCacheTime > 30000) {
    _mockCache = generateMockReading(deviceId);
    _mockCacheTime = now;
  }
  return { ..._mockCache, deviceId };
}

// ---- Alert Logic ----
export function getIotAlerts(reading, lang = 'en') {
  const alerts = [];

  const messages = {
    en: {
      lowMoisture: { level: 'critical', msg: 'Soil moisture is low! Consider running pump for 20-30 minutes.', icon: '💧' },
      highMoisture: { level: 'warning', msg: 'Soil moisture is high. Avoid watering for next 24 hours.', icon: '🌊' },
      highTemp: { level: 'warning', msg: 'High soil temperature detected. Mulch fields to reduce heat stress.', icon: '🌡️' },
      badPhLow: { level: 'critical', msg: 'Soil pH is acidic (< 6.0). Apply lime to correct soil pH.', icon: '⚗️' },
      badPhHigh: { level: 'warning', msg: 'Soil pH is alkaline (> 7.5). Apply gypsum or sulfur.', icon: '⚗️' },
      lowBattery: { level: 'warning', msg: 'IoT sensor battery is low. Please charge or replace battery.', icon: '🔋' },
      pumpOn: { level: 'info', msg: 'Water pump is currently running. Monitor field moisture.', icon: '⚙️' },
      deviceOffline: { level: 'critical', msg: 'IoT sensor is offline! Check device power and connectivity.', icon: '📡' },
      lowTank: { level: 'warning', msg: 'Water tank level is low (< 25%). Refill soon to ensure supply.', icon: '🚰' }
    },
    hi: {
      lowMoisture: { level: 'critical', msg: 'मिट्टी की नमी कम है! 20-30 मिनट के लिए मोटर चलाना सही रहेगा।', icon: '💧' },
      highMoisture: { level: 'warning', msg: 'मिट्टी में नमी ज्यादा है। अगले 24 घंटे पानी मत दें।', icon: '🌊' },
      highTemp: { level: 'warning', msg: 'मिट्टी का तापमान ज्यादा है। खेत में मल्च लगाएं।', icon: '🌡️' },
      badPhLow: { level: 'critical', msg: 'मिट्टी का pH अम्लीय है (< 6.0)। चूना (Lime) डालें।', icon: '⚗️' },
      badPhHigh: { level: 'warning', msg: 'मिट्टी का pH क्षारीय है (> 7.5)। जिप्सम या सल्फर डालें।', icon: '⚗️' },
      lowBattery: { level: 'warning', msg: 'IoT सेंसर की बैटरी कम है। बैटरी बदलें या चार्ज करें।', icon: '🔋' },
      pumpOn: { level: 'info', msg: 'पानी की मोटर अभी चल रही है। खेत की नमी देखते रहें।', icon: '⚙️' },
      deviceOffline: { level: 'critical', msg: 'IoT सेंसर ऑफलाइन है! डिवाइस की बिजली और कनेक्टिविटी जांचें।', icon: '📡' },
      lowTank: { level: 'warning', msg: 'पानी की टंकी कम है (< 25%)। जल्द भरवाएं।', icon: '🚰' }
    }
  };

  const m = messages[lang] || messages.en;

  if (!reading.online) alerts.push(m.deviceOffline);
  if (reading.soilMoisture < 35) alerts.push(m.lowMoisture);
  else if (reading.soilMoisture > 75) alerts.push(m.highMoisture);
  if (reading.soilTemperature > 35) alerts.push(m.highTemp);
  if (reading.soilPh < 6.0) alerts.push(m.badPhLow);
  else if (reading.soilPh > 7.5) alerts.push(m.badPhHigh);
  if (reading.batteryLevel < 20) alerts.push(m.lowBattery);
  if (reading.pumpStatus) alerts.push(m.pumpOn);
  if (reading.waterTankLevel < 25) alerts.push(m.lowTank);

  return alerts;
}

// ---- Farmer Recommendation Messages ----
export function getIotRecommendation(reading, lang = 'en') {
  const recs = {
    en: [],
    hi: []
  };

  if (reading.soilMoisture < 35) {
    recs.en.push('💧 Soil moisture is low. Run motor for 20 minutes now for best results.');
    recs.hi.push('💧 मिट्टी की नमी कम है। अभी 20 मिनट के लिए मोटर चालू करना सही रहेगा।');
  }
  if (reading.soilPh < 5.8) {
    recs.en.push('🌱 pH is acidic. Add 50kg lime per acre before next plowing.');
    recs.hi.push('🌱 pH अम्लीय है। अगली जुताई से पहले प्रति एकड़ 50 किलो चूना मिलाएं।');
  }
  if (reading.airTemperature > 38) {
    recs.en.push('🌡️ High heat detected. Consider sprinkler irrigation in the evening.');
    recs.hi.push('🌡️ तेज गर्मी है। शाम को स्प्रिंकलर से सिंचाई करें।');
  }
  if (reading.humidity < 40) {
    recs.en.push('☁️ Low humidity may cause leaf wilting. Light irrigation recommended.');
    recs.hi.push('☁️ कम नमी से पत्तियां मुरझा सकती हैं। हल्की सिंचाई करें।');
  }
  if (reading.rainfall > 10) {
    recs.en.push('🌧️ Good rainfall today! No irrigation needed. Monitor field drainage.');
    recs.hi.push('🌧️ आज अच्छी बारिश हुई! सिंचाई की जरूरत नहीं। खेत में पानी निकासी देखें।');
  }

  if (recs.en.length === 0) {
    recs.en.push('✅ All soil parameters look healthy! Continue your current farming practices.');
    recs.hi.push('✅ सभी मिट्टी के मापदंड ठीक हैं! अपनी मौजूदा खेती जारी रखें।');
  }

  return lang === 'hi' ? recs.hi : recs.en;
}

// ---- API Functions ----
export async function fetchIotDevices() {
  try {
    const res = await fetch(`${SERVER}/api/iot/devices`, { headers: getAuthHeaders() });
    if (!res.ok) throw new Error('fetch_failed');
    const json = await res.json();
    if (json.success) return json.data;
  } catch {
    // Fall back to mock
  }
  return [
    {
      id: 'device-001',
      name: 'Main Field Sensor',
      nameHi: 'मुख्य खेत सेंसर',
      location: 'Field Block A',
      locationHi: 'खेत ब्लॉक A',
      type: 'soil_weather',
      online: true,
      installedAt: '2024-01-15'
    }
  ];
}

export async function fetchIotReading(deviceId = 'device-001', lang = 'en') {
  try {
    const res = await fetch(`${SERVER}/api/iot/readings/${deviceId}`);
    if (!res.ok) throw new Error('fetch_failed');
    const json = await res.json();
    if (json.success) {
      const reading = json.data;
      return {
        reading,
        alerts: getIotAlerts(reading, lang),
        recommendations: getIotRecommendation(reading, lang)
      };
    }
  } catch {
    // Fall back to mock
  }

  const reading = getMockReading(deviceId);
  return {
    reading,
    alerts: getIotAlerts(reading, lang),
    recommendations: getIotRecommendation(reading, lang),
    isMock: true
  };
}

export async function fetchIotAlerts(deviceId = 'device-001', lang = 'en') {
  const { reading, alerts } = await fetchIotReading(deviceId, lang);
  return alerts;
}
