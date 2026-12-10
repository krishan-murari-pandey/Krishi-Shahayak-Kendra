// ============================================================
// IoT Dashboard Page — Krishi Sahayak Kendra
// Real-time ESP32 Soil Moisture & Safe Irrigation Monitoring
// ============================================================
import { getCurrentLang } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { getCurrentUser } from '../store.js';
import { navigate } from '../router.js';
import {
  fetchIotDevices,
  registerIotDevice,
  fetchLatestReading,
  fetchIotHistory,
  fetchDeviceStatus,
  connectIotSocket,
  getIotAlerts,
  getIotRecommendation
} from '../api/iot.js';
import { createWeatherWidget } from '../components/WeatherWidget.js';
import { showToast } from '../components/Toast.js';

let activeDeviceId = 'esp32-soil-01';

function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function formatTimeAgo(ts, isHi) {
  if (!ts) return isHi ? 'कभी नहीं' : 'Never';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 1000));
  if (diffSec < 5) return isHi ? 'अभी' : 'Just now';
  if (diffSec < 60) return isHi ? `${diffSec} सेकंड पहले` : `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return isHi ? `${mins} मिनट पहले` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return isHi ? `${hrs} घंटे पहले` : `${hrs}h ago`;
  return new Date(ts).toLocaleDateString(isHi ? 'hi-IN' : 'en-IN');
}

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${rem}s`;
  return `${rem}s`;
}

function drawMoistureChart(canvas, points, { isHi = false, emptyText = '' } = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(280, Math.floor(rect.width || canvas.clientWidth || 500));
  const height = Math.max(190, Math.floor(rect.height || 220));

  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const isNight = document.body.classList.contains('night-mode');
  const textColor = isNight ? '#cbd5e1' : '#475569';
  const gridColor = isNight ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.08)';
  const lineColor = isNight ? '#60a5fa' : '#3b8d2f';
  const fillTop = isNight ? 'rgba(96,165,250,0.28)' : 'rgba(59,141,47,0.24)';
  const fillBottom = isNight ? 'rgba(96,165,250,0.02)' : 'rgba(59,141,47,0.01)';

  ctx.clearRect(0, 0, width, height);

  const validPoints = (points || []).filter((p) => p && p.moisturePercentage != null);
  if (validPoints.length === 0) {
    ctx.fillStyle = textColor;
    ctx.font = '13px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(emptyText || (isHi ? 'कोई डेटा उपलब्ध नहीं' : 'No moisture telemetry available yet'), width / 2, height / 2);
    return;
  }

  const padL = 38;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const yFor = (val) => padT + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH;

  // Horizontal grid + Y labels (0, 25, 50, 75, 100)
  ctx.font = '11px Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  [0, 25, 50, 75, 100].forEach((val) => {
    const y = yFor(val);
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(width - padR, y);
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.fillText(`${val}%`, padL - 6, y);
  });

  // Threshold reference lines: DRY (35%) and WET (60%)
  const drawThreshold = (val, color, label) => {
    const y = yFor(val);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(width - padR, y);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, padL + 4, y - 7);
    ctx.restore();
  };

  drawThreshold(35, '#ef4444', 'DRY (35%)');
  drawThreshold(60, '#22c55e', 'WET (60%)');

  const coords = validPoints.map((p, idx) => {
    const x = validPoints.length === 1
      ? padL + plotW / 2
      : padL + (idx / (validPoints.length - 1)) * plotW;
    const y = yFor(Number(p.moisturePercentage));
    return { x, y, point: p };
  });

  // Area gradient fill
  if (coords.length > 1) {
    const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    grad.addColorStop(0, fillTop);
    grad.addColorStop(1, fillBottom);
    ctx.beginPath();
    ctx.moveTo(coords[0].x, padT + plotH);
    coords.forEach((c) => ctx.lineTo(c.x, c.y));
    ctx.lineTo(coords[coords.length - 1].x, padT + plotH);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  }

  // Moisture line
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  coords.forEach((c, idx) => {
    if (idx === 0) ctx.moveTo(c.x, c.y);
    else ctx.lineTo(c.x, c.y);
  });
  ctx.stroke();

  // Points (highlight Pump ON in orange)
  coords.forEach((c) => {
    const isPumpOn = c.point.reportedPumpStatus === 'ON' || c.point.pumpStatus === true;
    ctx.beginPath();
    ctx.arc(c.x, c.y, isPumpOn ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fillStyle = isPumpOn ? '#f59e0b' : lineColor;
    ctx.fill();
    if (isPumpOn) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  });

  // X-axis first, middle, last timestamps
  ctx.fillStyle = textColor;
  ctx.font = '10px Inter, sans-serif';
  ctx.textBaseline = 'top';
  const labelIndices = coords.length <= 2 ? [0, coords.length - 1] : [0, Math.floor(coords.length / 2), coords.length - 1];
  const seen = new Set();
  labelIndices.forEach((idx) => {
    if (seen.has(idx) || !coords[idx]) return;
    seen.add(idx);
    const ts = coords[idx].point.timestamp;
    const str = ts ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';
    ctx.textAlign = idx === 0 ? 'left' : idx === coords.length - 1 ? 'right' : 'center';
    ctx.fillText(str, coords[idx].x, padT + plotH + 8);
  });
}

export async function renderIotDashboard() {
  const user = getCurrentUser();
  if (!user) { navigate('/auth'); return; }

  const app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(renderNavbar());

  const lang = getCurrentLang();
  const isHi = lang === 'hi';
  const page = document.createElement('div');
  page.className = 'iot-page page-enter';

  page.innerHTML = `
    <div class="iot-container">
      <div class="iot-header">
        <div class="iot-header-left">
          <h1 class="iot-title">
            <span class="iot-title-icon">📡</span>
            ${isHi ? 'स्मार्ट IoT सिंचाई डैशबोर्ड' : 'Smart IoT Irrigation Monitor'}
          </h1>
          <p class="iot-subtitle">
            ${isHi ? 'ESP32 मिट्टी सेंसर, लाइव पंप सुरक्षा और ऐतिहासिक नमी ग्राफ' : 'ESP32 real-time soil moisture, pump telemetry & irrigation diagnostics'}
          </p>
        </div>
        <div class="iot-header-right">
          <select id="iot-device-select" class="form-select form-select-sm" style="min-width:165px" aria-label="Select ESP32 Device">
            <option value="${escapeHtml(activeDeviceId)}">${escapeHtml(activeDeviceId)}</option>
          </select>
          <div class="iot-device-badge offline" id="device-status-badge">
            <span class="device-dot"></span>
            <span class="device-label" id="device-status-label">${isHi ? 'लोड हो रहा है...' : 'Loading...'}</span>
          </div>
          <div class="iot-socket-badge" id="socket-status-badge">
            ⚡ ${isHi ? 'कनेक्ट हो रहा है...' : 'Connecting...'}
          </div>
          ${user.role === 'seller' || user.role === 'admin' ? `
            <button class="btn btn-sm btn-outline" id="toggle-register-btn">+ ${isHi ? 'डिवाइस जोड़ें' : 'Register Node'}</button>
          ` : ''}
          <button class="iot-refresh-btn" id="iot-refresh-btn" title="${isHi ? 'ताज़ा करें' : 'Refresh'}">
            <span id="refresh-icon">🔄</span>
          </button>
        </div>
      </div>

      <!-- Optional Device Registration Drawer -->
      <div class="iot-register-panel" id="iot-register-panel" style="display:none">
        <h3 style="margin:0 0 0.75rem 0;font-size:1rem">🔧 ${isHi ? 'नया ESP32 नोड पंजीकृत करें' : 'Register New ESP32 Node'}</h3>
        <form id="iot-register-form" class="iot-register-form">
          <input type="text" id="reg-device-id" class="form-input form-input-sm" placeholder="${isHi ? 'डिवाइस ID (जैसे esp32-soil-01)' : 'Device ID (e.g. esp32-soil-01)'}" required />
          <input type="text" id="reg-device-name" class="form-input form-input-sm" placeholder="${isHi ? 'खेत / नोड नाम' : 'Field / Node Name'}" />
          <input type="text" id="reg-device-loc" class="form-input form-input-sm" placeholder="${isHi ? 'स्थान (जैसे उत्तर खेत)' : 'Location (e.g. North Field)'}" />
          <button type="submit" class="btn btn-sm btn-primary">${isHi ? 'पंजीकृत करें' : 'Create Token'}</button>
        </form>
        <div id="reg-token-result" style="display:none;margin-top:0.75rem"></div>
      </div>

      <!-- Alerts & Error Banner -->
      <div class="iot-alerts-banner" id="iot-alerts" style="display:none"></div>

      <!-- 6 Core Hardware Telemetry Cards -->
      <div class="iot-telemetry-grid" id="iot-gauges">
        ${renderGaugeSkeletons()}
      </div>

      <!-- Live & Historical Moisture Graphs -->
      <div class="iot-charts-grid">
        <div class="iot-chart-card">
          <div class="iot-chart-header">
            <h3>📈 ${isHi ? 'लाइव मिट्टी नमी ग्राफ (%)' : 'Live Moisture Graph (%)'}</h3>
            <span class="chart-legend-pill">🟠 ${isHi ? 'पंप चालू' : 'Pump ON'} • <span id="live-point-count">0 pts</span></span>
          </div>
          <div class="iot-canvas-wrap">
            <canvas id="live-moisture-chart"></canvas>
          </div>
        </div>

        <div class="iot-chart-card">
          <div class="iot-chart-header">
            <h3>📊 ${isHi ? 'ऐतिहासिक मिट्टी नमी ग्राफ (%)' : 'Historical Moisture Graph (%)'}</h3>
            <span class="chart-legend-pill" id="history-summary-pill">${isHi ? 'इतिहास लोड हो रहा है' : 'Loading history'}</span>
          </div>
          <div class="iot-canvas-wrap">
            <canvas id="history-moisture-chart"></canvas>
          </div>
        </div>
      </div>

      <!-- Diagnostics & Connection Status + Recommendations -->
      <div class="iot-bottom-grid">
        <div class="iot-diagnostics-card" id="iot-diagnostics-card">
          <h2 class="iot-section-title">🩺 ${isHi ? 'ESP32 डायग्नोस्टिक्स और कनेक्शन स्थिति' : 'Device Diagnostics & Connection Health'}</h2>
          <div id="iot-diagnostics-body" class="iot-diagnostics-body">
            <p style="color:var(--text-muted);font-size:0.88rem">${isHi ? 'डिवाइस से डेटा आने की प्रतीक्षा है...' : 'Waiting for ESP32 telemetry...'}</p>
          </div>
        </div>

        <div class="iot-recommendations" id="iot-recommendations">
          <h2 class="iot-section-title">🌱 ${isHi ? 'सिंचाई सलाह एवं नियम' : 'Irrigation Advisory & Safeguards'}</h2>
          <div class="rec-list" id="rec-list">
            <div class="rec-item">${isHi ? 'लाइव डेटा मिलने पर फसल सिंचाई सलाह यहाँ दिखेगी।' : 'Real-time agronomic irrigation guidance will appear once sensor readings arrive.'}</div>
          </div>
        </div>
      </div>

      <!-- Recent Sensor Readings Table -->
      <div class="iot-table-card">
        <div class="iot-chart-header" style="margin-bottom:0.75rem">
          <h2 class="iot-section-title" style="margin:0">🕒 ${isHi ? 'हालिया सेंसर रीडिंग्स' : 'Recent Sensor Readings'}</h2>
          <span class="chart-legend-pill" id="recent-readings-count">0</span>
        </div>
        <div class="iot-table-scroll">
          <table class="iot-readings-table">
            <thead>
              <tr>
                <th>${isHi ? 'समय' : 'Timestamp'}</th>
                <th>${isHi ? 'नमी %' : 'Moisture'}</th>
                <th>${isHi ? 'Raw ADC' : 'Raw ADC'}</th>
                <th>${isHi ? 'मिट्टी स्थिति' : 'Soil Condition'}</th>
                <th>${isHi ? 'पंप स्थिति' : 'Pump Status'}</th>
                <th>${isHi ? 'Wi-Fi / स्थिति' : 'Diagnostics'}</th>
              </tr>
            </thead>
            <tbody id="iot-readings-tbody">
              <tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:1.5rem">${isHi ? 'कोई रीडिंग प्राप्त नहीं हुई' : 'No sensor readings recorded yet'}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Weather Forecast Section -->
      <div id="iot-weather-wrapper" style="margin-top:1.5rem"></div>

      <!-- Last Updated Footer -->
      <div class="iot-footer">
        <span id="iot-last-updated" class="iot-last-updated"></span>
        <span id="iot-data-freshness" class="iot-last-updated"></span>
      </div>
    </div>
  `;

  page.querySelector('#iot-weather-wrapper')?.appendChild(createWeatherWidget());
  app.appendChild(page);

  let latestReading = null;
  let deviceStatusInfo = null;
  let liveSeries = [];
  let historyReadings = [];
  let socketErrors = [];
  let socketState = 'CONNECTING';
  let socketCtrl = null;
  let clockTimer = null;
  let fallbackPollTimer = null;

  function computeFreshness(reading, statusObj) {
    const ts = reading?.timestamp || statusObj?.lastSeen;
    if (!ts) return { state: 'NO_DATA', online: false, stale: false, ageMs: null };
    const ageMs = Math.max(0, Date.now() - new Date(ts).getTime());
    if (ageMs <= 20000) return { state: 'LIVE', online: true, stale: false, ageMs };
    if (ageMs <= 45000) return { state: 'STALE', online: true, stale: true, ageMs };
    return { state: 'OFFLINE', online: false, stale: true, ageMs };
  }

  function renderSocketBadge() {
    const el = page.querySelector('#socket-status-badge');
    if (!el) return;
    if (socketState === 'CONNECTED') {
      el.className = 'iot-socket-badge connected';
      el.textContent = isHi ? '⚡ लाइव Socket.IO' : '⚡ Live Stream';
    } else if (socketState === 'RECONNECTING' || socketState === 'CONNECTING') {
      el.className = 'iot-socket-badge reconnecting';
      el.textContent = isHi ? '🔄 पुनः कनेक्ट...' : '🔄 Reconnecting...';
    } else {
      el.className = 'iot-socket-badge disconnected';
      el.textContent = isHi ? '⚠️ डिस्कनेक्ट' : '⚠️ Disconnected';
    }
  }

  function renderTelemetry() {
    const freshness = computeFreshness(latestReading, deviceStatusInfo);

    // 1. Update Header Device Status Badge
    const statusBadge = page.querySelector('#device-status-badge');
    const statusLabel = page.querySelector('#device-status-label');
    if (statusBadge && statusLabel) {
      if (freshness.state === 'LIVE') {
        statusBadge.className = 'iot-device-badge online';
        statusLabel.textContent = isHi ? '🟢 ONLINE (लाइव)' : '🟢 ONLINE (Live)';
      } else if (freshness.state === 'STALE') {
        statusBadge.className = 'iot-device-badge stale';
        statusLabel.textContent = isHi ? '⏳ ONLINE (पुराना डेटा)' : '⏳ STALE DATA';
      } else if (freshness.state === 'OFFLINE') {
        statusBadge.className = 'iot-device-badge offline';
        statusLabel.textContent = isHi ? '🔴 OFFLINE' : '🔴 OFFLINE';
      } else {
        statusBadge.className = 'iot-device-badge offline';
        statusLabel.textContent = isHi ? '⚪ कोई डेटा नहीं' : '⚪ NO DATA';
      }
    }

    const gaugesEl = page.querySelector('#iot-gauges');
    if (!latestReading) {
      if (gaugesEl) {
        gaugesEl.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1; padding: 2.25rem 1.25rem; text-align: center; background: var(--surface); border: 1px dashed var(--border); border-radius: 14px">
            <div style="font-size: 2.5rem; margin-bottom: 0.5rem">📡</div>
            <h3 style="margin-bottom: 0.45rem">${isHi ? `डिवाइस "${escapeHtml(activeDeviceId)}" से कोई टेलीमेट्री नहीं मिली` : `No Live Telemetry for "${escapeHtml(activeDeviceId)}"`}</h3>
            <p style="color: var(--text-secondary); max-width: 540px; margin: 0 auto; font-size: 0.9rem; line-height: 1.55">
              ${isHi ? 'अपना ESP32 सेंसर नोड चालू करें और सुनिश्चित करें कि मुख्य कोड (main.py) में सही LAN IP व टोकन सेट है। डेटा मिलते ही लाइव ग्राफ अपने-आप अपडेट होगा।' : 'Power on your ESP32 node with main.py + iot_config.py configured for this backend. Real-time readings and graphs will stream automatically.'}
            </p>
          </div>
        `;
      }
      renderDiagnostics();
      renderAlertsBanner();
      renderCharts();
      renderRecentTable();
      return;
    }

    const effectiveReading = {
      ...latestReading,
      online: freshness.online,
      stale: freshness.stale
    };

    const moisture = effectiveReading.moisturePercentage;
    const rawADC = effectiveReading.rawADC;
    const soilStatus = effectiveReading.soilStatus || 'UNKNOWN';
    const pumpStatus = effectiveReading.reportedPumpStatus || 'UNKNOWN';
    const lastTs = effectiveReading.timestamp;

    const moistureDisplay = moisture != null ? `${moisture}%` : '--%';
    const moisturePctWidth = moisture != null ? Math.min(100, Math.max(0, moisture)) : 0;
    const moistureCardClass = soilStatus === 'DRY' ? 'gauge-high' : soilStatus === 'HEALTHY' ? 'gauge-ok' : 'gauge-muted';

    const soilBadgeClass = soilStatus === 'DRY' ? 'badge-dry' : soilStatus === 'HEALTHY' ? 'badge-healthy' : 'badge-unknown';
    const pumpBadgeClass = pumpStatus === 'ON' ? 'badge-pump-on' : pumpStatus === 'OFF' ? 'badge-pump-off' : 'badge-unknown';
    const espStateText = freshness.online ? 'ONLINE' : 'OFFLINE';

    if (gaugesEl) {
      gaugesEl.innerHTML = `
        <!-- 1. Live Moisture Percentage -->
        <div class="iot-gauge-card ${moistureCardClass}">
          <div class="gauge-icon">💧</div>
          <div class="gauge-label">${isHi ? 'मिट्टी की नमी' : 'Live Moisture'}</div>
          <div class="gauge-value">${moistureDisplay}</div>
          <div class="gauge-bar">
            <div class="gauge-bar-fill" style="width:${moisturePctWidth}%"></div>
          </div>
          <div class="gauge-range">${isHi ? 'सूखी ≤35% • गीली ≥60%' : 'Dry ≤35% • Wet ≥60%'}</div>
        </div>

        <!-- 2. Raw ADC Value -->
        <div class="iot-gauge-card">
          <div class="gauge-icon">📟</div>
          <div class="gauge-label">${isHi ? 'Raw ADC मान' : 'Raw ADC Value'}</div>
          <div class="gauge-value">${rawADC != null ? rawADC : '--'}</div>
          <div class="gauge-range">${isHi ? 'सीमा: 0–4095 (सूखी=3000, गीली=1400)' : '12-bit ADC (Dry=3000, Wet=1400)'}</div>
        </div>

        <!-- 3. Soil Condition -->
        <div class="iot-gauge-card">
          <div class="gauge-icon">${soilStatus === 'DRY' ? '🏜️' : soilStatus === 'HEALTHY' ? '🌿' : '❓'}</div>
          <div class="gauge-label">${isHi ? 'मिट्टी की स्थिति' : 'Soil Condition'}</div>
          <div class="iot-status-pill ${soilBadgeClass}">${soilStatus}</div>
          <div class="gauge-range">${soilStatus === 'DRY' ? (isHi ? 'सिंचाई आवश्यक' : 'Needs Watering') : soilStatus === 'HEALTHY' ? (isHi ? 'सामान्य नमी' : 'Adequate Moisture') : (isHi ? 'अज्ञात / सेंसर त्रुटि' : 'Sensor Fault / Unknown')}</div>
        </div>

        <!-- 4. Pump Status -->
        <div class="iot-gauge-card">
          <div class="gauge-icon">${pumpStatus === 'ON' ? '⚙️' : '🛑'}</div>
          <div class="gauge-label">${isHi ? 'पंप स्थिति' : 'Pump Status'}</div>
          <div class="iot-status-pill ${pumpBadgeClass}">${pumpStatus}</div>
          <div class="gauge-range">${isHi ? 'ऑटो स्थानीय नियंत्रण • अधिकतम 10s' : 'Auto Local Control • Max 10s/cycle'}</div>
        </div>

        <!-- 5. ESP32 Status -->
        <div class="iot-gauge-card">
          <div class="gauge-icon">${freshness.online ? '📡' : '🔌'}</div>
          <div class="gauge-label">${isHi ? 'ESP32 स्थिति' : 'ESP32 Status'}</div>
          <div class="iot-status-pill ${freshness.online ? (freshness.stale ? 'badge-stale' : 'badge-healthy') : 'badge-dry'}">${espStateText}</div>
          <div class="gauge-range">${freshness.state === 'LIVE' ? (isHi ? 'डेटा लाइव है' : 'Live Telemetry Active') : freshness.state === 'STALE' ? (isHi ? 'डेटा पुराना (>20s)' : 'Stale (>20s old)') : (isHi ? 'सिग्नल बंद (>45s)' : 'No heartbeat (>45s)')}</div>
        </div>

        <!-- 6. Last Update Time -->
        <div class="iot-gauge-card">
          <div class="gauge-icon">🕒</div>
          <div class="gauge-label">${isHi ? 'अंतिम अपडेट' : 'Last Update Time'}</div>
          <div class="gauge-value" style="font-size:1.2rem">${lastTs ? new Date(lastTs).toLocaleTimeString(isHi ? 'hi-IN' : 'en-IN') : '--'}</div>
          <div class="gauge-range">${formatTimeAgo(lastTs, isHi)}</div>
        </div>
      `;
    }

    // Update Recommendations
    const recs = getIotRecommendation(effectiveReading, lang);
    const recList = page.querySelector('#rec-list');
    if (recList && recs.length) {
      recList.innerHTML = recs.map((r) => `<div class="rec-item">${escapeHtml(r)}</div>`).join('');
    }

    // Update Footer
    const lastUpdatedEl = page.querySelector('#iot-last-updated');
    const freshnessEl = page.querySelector('#iot-data-freshness');
    if (lastUpdatedEl) {
      lastUpdatedEl.textContent = `${isHi ? 'अंतिम डेटा:' : 'Last telemetry:'} ${lastTs ? new Date(lastTs).toLocaleString(isHi ? 'hi-IN' : 'en-IN') : '—'}`;
    }
    if (freshnessEl) {
      freshnessEl.textContent = `${isHi ? 'स्थिति:' : 'Data state:'} ${freshness.state}`;
    }

    renderAlertsBanner(effectiveReading);
    renderDiagnostics(effectiveReading, freshness);
    renderCharts();
    renderRecentTable();
  }

  function renderAlertsBanner(effectiveReading = null) {
    const alertsEl = page.querySelector('#iot-alerts');
    if (!alertsEl) return;
    const alerts = effectiveReading ? getIotAlerts(effectiveReading, lang) : [];
    const combined = [
      ...socketErrors.map((err) => ({ level: 'critical', icon: '🚨', msg: err })),
      ...alerts
    ];

    if (combined.length > 0) {
      alertsEl.style.display = 'flex';
      alertsEl.innerHTML = combined.map((a) => `
        <div class="iot-alert iot-alert-${a.level}">
          <span class="alert-icon">${a.icon}</span>
          <span class="alert-msg">${escapeHtml(a.msg)}</span>
        </div>
      `).join('');
    } else {
      alertsEl.style.display = 'none';
    }
  }

  function renderDiagnostics(effectiveReading = null, freshness = null) {
    const body = page.querySelector('#iot-diagnostics-body');
    if (!body) return;
    const diag = effectiveReading?.deviceDiagnostics || deviceStatusInfo?.deviceDiagnostics || {};
    const hasDiag = diag && Object.keys(diag).length > 0;

    if (!hasDiag && !effectiveReading) {
      body.innerHTML = `<p style="color:var(--text-muted);font-size:0.88rem">${isHi ? 'डिवाइस से कोई डायग्नोस्टिक्स प्राप्त नहीं हुए।' : 'No device diagnostics available yet.'}</p>`;
      return;
    }

    body.innerHTML = `
      <div class="diag-grid">
        <div class="diag-item"><span>${isHi ? 'Wi-Fi' : 'Wi-Fi'}</span><strong>${diag.wifiConnected === false ? '❌ Off' : diag.wifiConnected === true ? '✅ Connected' : '—'}</strong></div>
        <div class="diag-item"><span>${isHi ? 'सिग्नल (RSSI)' : 'Signal (RSSI)'}</span><strong>${diag.rssi != null ? `${diag.rssi} dBm` : '—'}</strong></div>
        <div class="diag-item"><span>${isHi ? 'डिवाइस IP' : 'Device IP'}</span><strong>${escapeHtml(diag.ip || '—')}</strong></div>
        <div class="diag-item"><span>${isHi ? 'अपटाइम' : 'Uptime'}</span><strong>${diag.uptimeSeconds != null ? formatDuration(diag.uptimeSeconds) : '—'}</strong></div>
        <div class="diag-item"><span>${isHi ? 'सेंसर स्वास्थ्य' : 'Sensor Valid'}</span><strong>${diag.sensorValid === false ? '❌ Fault' : diag.sensorValid === true ? '✅ OK' : '—'}</strong></div>
        <div class="diag-item"><span>${isHi ? 'कूलडाउन' : 'Cooldown Left'}</span><strong>${diag.cooldownRemainingSeconds != null ? `${diag.cooldownRemainingSeconds}s` : '0s'}</strong></div>
        <div class="diag-item"><span>${isHi ? 'फ़ेल पोस्ट' : 'HTTP Failures'}</span><strong>${diag.httpFailCount != null ? diag.httpFailCount : 0}</strong></div>
        <div class="diag-item"><span>${isHi ? 'स्टेट' : 'Freshness'}</span><strong>${freshness?.state || 'UNKNOWN'}</strong></div>
      </div>
      ${diag.lastError ? `<div class="diag-error-note">⚠️ ${escapeHtml(diag.lastError)}</div>` : ''}
    `;
  }

  function renderCharts() {
    const liveCanvas = page.querySelector('#live-moisture-chart');
    const histCanvas = page.querySelector('#history-moisture-chart');
    const liveCountEl = page.querySelector('#live-point-count');
    const histSummaryEl = page.querySelector('#history-summary-pill');

    if (liveCountEl) liveCountEl.textContent = `${liveSeries.length} pts`;
    drawMoistureChart(liveCanvas, liveSeries, {
      isHi,
      emptyText: isHi ? 'लाइव रीडिंग प्रतीक्षित है...' : 'Waiting for live stream points...'
    });

    const chronologicalHistory = [...historyReadings].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    if (histSummaryEl) {
      const vals = chronologicalHistory.map((r) => r.moisturePercentage).filter((v) => v != null);
      if (vals.length) {
        const avg = Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 10) / 10;
        histSummaryEl.textContent = `${vals.length} pts • Avg ${avg}%`;
      } else {
        histSummaryEl.textContent = isHi ? 'कोई इतिहास नहीं' : 'No history';
      }
    }
    drawMoistureChart(histCanvas, chronologicalHistory, {
      isHi,
      emptyText: isHi ? 'कोई ऐतिहासिक डेटा नहीं मिला' : 'No historical readings saved yet'
    });
  }

  function renderRecentTable() {
    const tbody = page.querySelector('#iot-readings-tbody');
    const countEl = page.querySelector('#recent-readings-count');
    if (!tbody) return;

    const rows = historyReadings.slice(0, 15);
    if (countEl) countEl.textContent = String(rows.length);

    if (rows.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:1.5rem">${isHi ? 'कोई रीडिंग प्राप्त नहीं हुई' : 'No sensor readings recorded yet'}</td></tr>`;
      return;
    }

    tbody.innerHTML = rows.map((r) => {
      const ts = r.timestamp ? new Date(r.timestamp).toLocaleString(isHi ? 'hi-IN' : 'en-IN') : '—';
      const moisture = r.moisturePercentage != null ? `${r.moisturePercentage}%` : '—';
      const adc = r.rawADC != null ? r.rawADC : '—';
      const soil = r.soilStatus || 'UNKNOWN';
      const pump = r.reportedPumpStatus || 'UNKNOWN';
      const diag = r.deviceDiagnostics || {};
      const diagTxt = diag.lastError
        ? `⚠️ ${escapeHtml(diag.lastError)}`
        : (diag.rssi != null ? `RSSI ${diag.rssi} dBm` : (diag.wifiConnected ? 'Wi-Fi OK' : '—'));

      return `
        <tr>
          <td>${escapeHtml(ts)}</td>
          <td><strong>${escapeHtml(String(moisture))}</strong></td>
          <td>${escapeHtml(String(adc))}</td>
          <td><span class="mini-pill ${soil === 'DRY' ? 'pill-dry' : soil === 'HEALTHY' ? 'pill-healthy' : 'pill-unknown'}">${escapeHtml(soil)}</span></td>
          <td><span class="mini-pill ${pump === 'ON' ? 'pill-on' : pump === 'OFF' ? 'pill-off' : 'pill-unknown'}">${escapeHtml(pump)}</span></td>
          <td style="font-size:0.8rem;color:var(--text-muted)">${diagTxt}</td>
        </tr>
      `;
    }).join('');
  }

  async function initDevices() {
    const select = page.querySelector('#iot-device-select');
    try {
      const devices = await fetchIotDevices();
      const ids = new Set(devices.map((d) => d.deviceId).filter(Boolean));
      if (ids.size > 0 && !ids.has(activeDeviceId)) {
        activeDeviceId = Array.from(ids)[0];
      }
      ids.add(activeDeviceId);
      if (select) {
        select.innerHTML = Array.from(ids).map((id) => {
          const found = devices.find((d) => d.deviceId === id);
          const label = found?.name ? `${found.name} (${id})` : id;
          return `<option value="${escapeHtml(id)}" ${id === activeDeviceId ? 'selected' : ''}>${escapeHtml(label)}</option>`;
        }).join('');
      }
    } catch {
      // keep default deviceId
    }
  }

  async function loadData(showRefreshAnim = false) {
    const refreshIcon = page.querySelector('#refresh-icon');
    if (showRefreshAnim && refreshIcon) {
      refreshIcon.style.animation = 'spin 0.6s linear infinite';
      setTimeout(() => { if (refreshIcon) refreshIcon.style.animation = ''; }, 900);
    }

    try {
      const [latest, historyRes, statusObj] = await Promise.all([
        fetchLatestReading(activeDeviceId).catch(() => null),
        fetchIotHistory(activeDeviceId, 40, 1).catch(() => ({ readings: [] })),
        fetchDeviceStatus(activeDeviceId).catch(() => null)
      ]);

      latestReading = latest;
      deviceStatusInfo = statusObj;
      historyReadings = Array.isArray(historyRes?.readings) ? historyRes.readings : [];

      if (historyReadings.length > 0) {
        liveSeries = [...historyReadings].slice(0, 20).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      } else if (latestReading) {
        liveSeries = [latestReading];
      } else {
        liveSeries = [];
      }

      renderTelemetry();
    } catch (err) {
      const gaugesEl = page.querySelector('#iot-gauges');
      if (gaugesEl) {
        gaugesEl.innerHTML = `<div class="iot-error">${isHi ? '❌ डेटा लोड नहीं हुआ' : '❌ Failed to load IoT data'}</div>`;
      }
    }
  }

  function setupSocket() {
    socketCtrl?.disconnect();
    socketCtrl = connectIotSocket(activeDeviceId, {
      onConnectionStateChange: (state, errMsg) => {
        socketState = state;
        if (state === 'CONNECTED') {
          socketErrors = [];
        } else if (state === 'ERROR' && errMsg) {
          socketErrors = [`Socket.IO: ${errMsg}`];
        }
        renderSocketBadge();
        renderAlertsBanner(latestReading);
      },
      onReading: (reading) => {
        if (!reading) return;
        latestReading = reading;
        socketErrors = [];
        liveSeries = [...liveSeries, reading].slice(-25);
        historyReadings = [reading, ...historyReadings.filter((r) => r.id !== reading.id && r.timestamp !== reading.timestamp)].slice(0, 50);
        renderTelemetry();
      },
      onDeviceStatus: (statusPayload) => {
        if (!statusPayload) return;
        deviceStatusInfo = { ...(deviceStatusInfo || {}), ...statusPayload };
        if (latestReading && statusPayload.online === false) {
          latestReading = { ...latestReading, online: false, stale: true };
        }
        renderTelemetry();
      },
      onError: (errPayload) => {
        if (errPayload?.message) {
          socketErrors = [errPayload.message, ...socketErrors].slice(0, 3);
          renderAlertsBanner(latestReading);
        }
      }
    });
  }

  // Event Handlers
  page.querySelector('#iot-refresh-btn')?.addEventListener('click', () => loadData(true));

  page.querySelector('#iot-device-select')?.addEventListener('change', async (e) => {
    activeDeviceId = e.target.value;
    socketErrors = [];
    socketCtrl?.subscribe(activeDeviceId);
    await loadData(true);
  });

  page.querySelector('#toggle-register-btn')?.addEventListener('click', () => {
    const panel = page.querySelector('#iot-register-panel');
    if (panel) panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
  });

  page.querySelector('#iot-register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const idInput = page.querySelector('#reg-device-id');
    const nameInput = page.querySelector('#reg-device-name');
    const locInput = page.querySelector('#reg-device-loc');
    const tokenBox = page.querySelector('#reg-token-result');

    const devId = idInput?.value?.trim();
    if (!devId) return;

    try {
      const json = await registerIotDevice({
        deviceId: devId,
        name: nameInput?.value?.trim(),
        location: locInput?.value?.trim()
      });

      if (json.success && json.data) {
        activeDeviceId = json.data.deviceId;
        showToast(isHi ? 'ESP32 डिवाइस पंजीकृत हो गया!' : 'ESP32 node registered!', 'success');
        if (tokenBox) {
          tokenBox.style.display = 'block';
          tokenBox.innerHTML = `
            <div class="iot-alert iot-alert-info" style="justify-content:space-between;flex-wrap:wrap">
              <div>
                <strong>${isHi ? 'डिवाइस टोकन (केवल अभी कॉपी करें):' : 'Device Token (copy to iot_config.py now):'}</strong>
                <code style="display:block;margin-top:0.25rem;word-break:break-all">${escapeHtml(json.data.deviceToken)}</code>
              </div>
            </div>
          `;
        }
        await initDevices();
        socketCtrl?.subscribe(activeDeviceId);
        await loadData(true);
      } else {
        showToast(json.message || 'Registration failed', 'error');
      }
    } catch {
      showToast('Failed to register device', 'error');
    }
  });

  const handleResize = () => {
    if (!page.isConnected) {
      window.removeEventListener('resize', handleResize);
      return;
    }
    renderCharts();
  };
  window.addEventListener('resize', handleResize);

  // Initialize data + real-time Socket.IO stream
  await initDevices();
  await loadData();
  setupSocket();

  // Live freshness ticker (every 5s) + resilient HTTP fallback poll (every 30s)
  clockTimer = setInterval(() => {
    if (!page.isConnected) {
      clearInterval(clockTimer);
      clearInterval(fallbackPollTimer);
      socketCtrl?.disconnect();
      return;
    }
    if (latestReading) renderTelemetry();
  }, 5000);

  fallbackPollTimer = setInterval(() => {
    if (!page.isConnected) return;
    if (socketState !== 'CONNECTED') {
      loadData(false);
    }
  }, 30000);
}

function renderGaugeSkeletons() {
  return Array(6).fill(0).map(() =>
    `<div class="iot-gauge-card skeleton"><div class="gauge-skeleton-inner"></div></div>`
  ).join('');
}
