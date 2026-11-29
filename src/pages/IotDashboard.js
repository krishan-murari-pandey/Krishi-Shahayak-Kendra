// ============================================================
// IoT Dashboard Page — Krishi Sahayak Kendra
// Real-time soil/weather/equipment monitoring
// ============================================================
import { t, getCurrentLang } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { getCurrentUser } from '../store.js';
import { navigate } from '../router.js';
import { fetchIotReading, fetchIotDevices } from '../api/iot.js';
import { createWeatherWidget } from '../components/WeatherWidget.js';

let activeDeviceId = 'device-001';

export async function renderIotDashboard() {
  const user = getCurrentUser();
  if (!user) { navigate('/auth'); return; }

  const app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(renderNavbar());

  const lang = getCurrentLang();
  const page = document.createElement('div');
  page.className = 'iot-page page-enter';

  page.innerHTML = `
    <div class="iot-container">
      <div class="iot-header">
        <div class="iot-header-left">
          <h1 class="iot-title">
            <span class="iot-title-icon">📡</span>
            ${lang === 'hi' ? 'IoT खेत निगरानी' : 'IoT Farm Monitor'}
          </h1>
          <p class="iot-subtitle">${lang === 'hi' ? 'रियल-टाइम मिट्टी और मौसम डेटा' : 'Real-time soil & weather data'}</p>
        </div>
        <div class="iot-header-right">
          <div class="iot-device-badge" id="device-status-badge">
            <span class="device-dot"></span>
            <span class="device-label" id="device-status-label">${lang === 'hi' ? 'लोड हो रहा है...' : 'Loading...'}</span>
          </div>
          <button class="iot-refresh-btn" id="iot-refresh-btn" title="${lang === 'hi' ? 'ताज़ा करें' : 'Refresh'}">
            <span id="refresh-icon">🔄</span>
          </button>
        </div>
      </div>

      <!-- Alerts Banner -->
      <div class="iot-alerts-banner" id="iot-alerts" style="display:none"></div>

      <!-- Gauge Grid -->
      <div class="iot-gauges-grid" id="iot-gauges">
        ${renderGaugeSkeletons()}
      </div>

      <!-- Recommendations -->
      <div class="iot-recommendations" id="iot-recommendations" style="display:none">
        <h2 class="iot-section-title">
          ${lang === 'hi' ? '🌱 आज की सिफारिशें' : '🌱 Today\'s Recommendations'}
        </h2>
        <div class="rec-list" id="rec-list"></div>
      </div>

      <!-- Weather Forecast Section -->
      <div id="iot-weather-wrapper" style="margin-top:1.5rem"></div>

      <!-- Last Updated -->
      <div class="iot-footer">
        <span id="iot-last-updated" class="iot-last-updated"></span>
      </div>
    </div>
  `;

  page.querySelector('#iot-weather-wrapper')?.appendChild(createWeatherWidget());

  app.appendChild(page);

  let refreshTimer = null;

  async function initDevices() {
    try {
      const devices = await fetchIotDevices();
      if (Array.isArray(devices) && devices.length > 0) {
        activeDeviceId = devices[0].deviceId || devices[0].id || 'device-001';
      }
    } catch {
      // use default
    }
  }

  async function loadData(showRefreshAnim = false) {
    const refreshBtn = page.querySelector('#iot-refresh-btn');
    const refreshIcon = page.querySelector('#refresh-icon');
    if (showRefreshAnim && refreshIcon) {
      refreshIcon.style.animation = 'spin 0.6s linear infinite';
      setTimeout(() => { if (refreshIcon) refreshIcon.style.animation = ''; }, 1200);
    }

    try {
      const { reading, alerts, recommendations } = await fetchIotReading(activeDeviceId, lang);

      if (!reading) {
        const statusBadge = page.querySelector('#device-status-badge');
        const statusLabel = page.querySelector('#device-status-label');
        if (statusBadge && statusLabel) {
          statusBadge.className = 'iot-device-badge offline';
          statusLabel.textContent = lang === 'hi' ? '🔴 नो डेटा / ऑफलाइन' : '🔴 No Live Data / Offline';
        }
        const gaugesEl = page.querySelector('#iot-gauges');
        if (gaugesEl) {
          gaugesEl.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; padding: 2.5rem 1rem; text-align: center; background: var(--surface); border: 1px dashed var(--border); border-radius: 12px">
              <div style="font-size: 2.5rem; margin-bottom: 0.5rem">📡</div>
              <h3 style="margin-bottom: 0.5rem">${lang === 'hi' ? 'कोई लाइव IoT टेलीमेट्री उपलब्ध नहीं' : 'No Live Telemetry Received'}</h3>
              <p style="color: var(--text-secondary); max-width: 480px; margin: 0 auto; font-size: 0.9rem">
                ${lang === 'hi' ? 'आपके पंजीकृत ESP32 सेंसर नोड से कोई लाइव डेटा नहीं मिला है। नोड कनेक्ट करें या ESP32_INTEGRATION.md अनुसार सेंसर चालू करें।' : 'No live readings received from this sensor device yet. Connect your ESP32 hardware node or see ESP32_INTEGRATION.md.'}
              </p>
            </div>
          `;
        }
        const alertsEl = page.querySelector('#iot-alerts');
        if (alertsEl) alertsEl.style.display = 'none';
        const recSection = page.querySelector('#iot-recommendations');
        if (recSection) recSection.style.display = 'none';
        return;
      }

      // Update device status
      const statusBadge = page.querySelector('#device-status-badge');
      const statusLabel = page.querySelector('#device-status-label');
      if (statusBadge && statusLabel) {
        statusBadge.className = `iot-device-badge ${reading.online ? 'online' : 'offline'}`;
        statusLabel.textContent = reading.online
          ? (lang === 'hi' ? '🟢 ऑनलाइन' : '🟢 Online')
          : (lang === 'hi' ? '🔴 ऑफलाइन' : '🔴 Offline');
      }

      // Render gauges
      const gaugesEl = page.querySelector('#iot-gauges');
      if (gaugesEl) gaugesEl.innerHTML = renderGauges(reading, lang);

      // Render alerts
      const alertsEl = page.querySelector('#iot-alerts');
      if (alertsEl) {
        if (alerts && alerts.length > 0) {
          alertsEl.style.display = 'block';
          alertsEl.innerHTML = alerts.map(a => `
            <div class="iot-alert iot-alert-${a.level}">
              <span class="alert-icon">${a.icon}</span>
              <span class="alert-msg">${a.msg}</span>
            </div>
          `).join('');
        } else {
          alertsEl.style.display = 'none';
        }
      }

      // Render recommendations
      const recSection = page.querySelector('#iot-recommendations');
      const recList = page.querySelector('#rec-list');
      if (recSection && recList && recommendations && recommendations.length) {
        recSection.style.display = 'block';
        recList.innerHTML = recommendations.map(r =>
          `<div class="rec-item">${r}</div>`
        ).join('');
      }

      // Last updated
      const lastUpdated = page.querySelector('#iot-last-updated');
      if (lastUpdated) {
        const now = new Date().toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN');
        lastUpdated.textContent = `${lang === 'hi' ? 'अंतिम अपडेट:' : 'Last updated:'} ${now}`;
      }

    } catch (err) {
      const gaugesEl = page.querySelector('#iot-gauges');
      if (gaugesEl) {
        gaugesEl.innerHTML = `<div class="iot-error">${lang === 'hi' ? '❌ डेटा लोड नहीं हुआ' : '❌ Failed to load data'}</div>`;
      }
    }
  }

  // Refresh button
  page.querySelector('#iot-refresh-btn')?.addEventListener('click', () => loadData(true));

  // Initial load
  await initDevices();
  await loadData();

  // Auto-refresh every 30 seconds
  refreshTimer = setInterval(() => {
    if (!page.isConnected) { clearInterval(refreshTimer); return; }
    loadData(false);
  }, 30000);
}

function renderGaugeSkeletons() {
  return Array(8).fill(0).map(() =>
    `<div class="iot-gauge-card skeleton"><div class="gauge-skeleton-inner"></div></div>`
  ).join('');
}

function renderGauges(reading, lang) {
  const isHi = lang === 'hi';
  const gauges = [
    {
      icon: '💧', label: isHi ? 'मिट्टी की नमी' : 'Soil Moisture',
      value: reading.soilMoisture, unit: '%', min: 0, max: 100,
      optimal: [40, 70], id: 'moisture',
      status: reading.soilMoisture < 35 ? 'low' : reading.soilMoisture > 75 ? 'high' : 'ok'
    },
    {
      icon: '🌡️', label: isHi ? 'मिट्टी का तापमान' : 'Soil Temperature',
      value: reading.soilTemperature, unit: '°C', min: 0, max: 50,
      optimal: [15, 32], id: 'soil-temp',
      status: reading.soilTemperature > 35 ? 'high' : reading.soilTemperature < 10 ? 'low' : 'ok'
    },
    {
      icon: '🌤️', label: isHi ? 'हवा का तापमान' : 'Air Temperature',
      value: reading.airTemperature, unit: '°C', min: 0, max: 50,
      optimal: [15, 38], id: 'air-temp',
      status: reading.airTemperature > 40 ? 'high' : 'ok'
    },
    {
      icon: '☁️', label: isHi ? 'वायु आर्द्रता' : 'Humidity',
      value: reading.humidity, unit: '%', min: 0, max: 100,
      optimal: [40, 80], id: 'humidity',
      status: reading.humidity < 30 ? 'low' : reading.humidity > 85 ? 'high' : 'ok'
    },
    {
      icon: '⚗️', label: isHi ? 'मिट्टी pH' : 'Soil pH',
      value: reading.soilPh, unit: '', min: 4, max: 10,
      optimal: [6.0, 7.5], id: 'ph',
      status: reading.soilPh < 6.0 ? 'low' : reading.soilPh > 7.5 ? 'high' : 'ok'
    },
    {
      icon: '🌧️', label: isHi ? 'आज की बारिश' : 'Rainfall Today',
      value: reading.rainfall, unit: ' mm', min: 0, max: 50,
      optimal: [5, 25], id: 'rainfall',
      status: 'ok'
    },
    {
      icon: '🚰', label: isHi ? 'पानी की टंकी' : 'Water Tank',
      value: reading.waterTankLevel, unit: '%', min: 0, max: 100,
      optimal: [25, 100], id: 'tank',
      status: reading.waterTankLevel < 25 ? 'low' : 'ok'
    },
    {
      icon: '🔋', label: isHi ? 'बैटरी स्तर' : 'Battery Level',
      value: reading.batteryLevel, unit: '%', min: 0, max: 100,
      optimal: [20, 100], id: 'battery',
      status: reading.batteryLevel < 20 ? 'low' : 'ok'
    }
  ];

  return gauges.map(g => {
    const pct = Math.min(100, Math.max(0, ((g.value - g.min) / (g.max - g.min)) * 100));
    const colorClass = g.status === 'ok' ? 'gauge-ok' : g.status === 'low' ? 'gauge-low' : 'gauge-high';
    const statusLabel = g.status === 'ok'
      ? (isHi ? '✅ सामान्य' : '✅ Normal')
      : g.status === 'low'
        ? (isHi ? '⬇️ कम' : '⬇️ Low')
        : (isHi ? '⬆️ अधिक' : '⬆️ High');

    return `
      <div class="iot-gauge-card ${colorClass}">
        <div class="gauge-icon">${g.icon}</div>
        <div class="gauge-label">${g.label}</div>
        <div class="gauge-value">${g.value != null ? Math.round(g.value * 10) / 10 : '--'}${g.unit}</div>
        <div class="gauge-bar">
          <div class="gauge-bar-fill" style="width:${pct}%"></div>
        </div>
        <div class="gauge-status">${statusLabel}</div>
        <div class="gauge-range">${isHi ? 'इष्टतम:' : 'Optimal:'} ${g.optimal[0]}–${g.optimal[1]}${g.unit}</div>
      </div>
    `;
  }).join('');
}
