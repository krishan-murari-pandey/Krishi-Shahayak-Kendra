// ============================================================
// Weather Widget Component — Hyperlocal Forecast & Advisory
// Krishi Sahayak Kendra
// ============================================================
import { getUserLocationWeather, fetchWeatherByCity, fetchWeatherByLocation } from '../api/weather.js';
import { getLanguage, getCurrentUser } from '../store.js';
import { t } from '../i18n/index.js';

function formatLocation(loc) {
  if (!loc) return 'New Delhi';
  return String(loc).replace(/\b\w/g, (char) => char.toUpperCase());
}

export function createWeatherWidget({ title = null } = {}) {
  const container = document.createElement('div');
  container.className = 'weather-widget-card card animate-up';
  container.id = 'weather-widget';

  const lang = getLanguage() || 'en';
  const user = getCurrentUser();
  const rawUserLocation = [user?.village, user?.district, user?.state].filter(Boolean).join(', ') || 'New Delhi';
  const userLocation = formatLocation(rawUserLocation);

  container.innerHTML = `
    <div class="weather-widget-header">
      <div class="weather-widget-title">
        <span class="weather-header-icon">🌤️</span>
        <div>
          <h3>${title || (lang === 'hi' ? 'मौसम पूर्वानुमान एवं कृषि सलाह' : 'Weather Forecast & Farming Advisory')}</h3>
          <p class="weather-location-label" id="weather-location-display">📍 ${userLocation}</p>
        </div>
      </div>
      <div class="weather-header-actions">
        <div class="weather-search-box">
          <input type="text" id="weather-city-input" class="form-input form-input-sm" placeholder="${lang === 'hi' ? 'शहर/ज़िला खोजें...' : 'Search city/district...'}" />
          <button class="btn btn-sm btn-primary" id="weather-search-btn">🔍</button>
        </div>
        <button class="btn btn-sm btn-outline" id="weather-gps-btn" title="${lang === 'hi' ? 'मेरा स्थान (GPS)' : 'Use My Location'}">
          📍 ${lang === 'hi' ? 'मेरा स्थान' : 'Use My Location'}
        </button>
        <button class="btn btn-sm btn-ghost" id="weather-refresh-btn" title="Refresh Location Weather">🔄</button>
      </div>
    </div>

    <div class="weather-body" id="weather-body">
      <div class="weather-loading">
        <div class="spinner spinner-sm"></div>
        <span>${lang === 'hi' ? 'मौसम का हाल लोड हो रहा है...' : 'Fetching live weather data...'}</span>
      </div>
    </div>
  `;

  let currentCity = user?.district || 'New Delhi';

  async function loadWeather(dataPromise) {
    const body = container.querySelector('#weather-body');
    body.innerHTML = `
      <div class="weather-loading">
        <div class="spinner spinner-sm"></div>
        <span>${lang === 'hi' ? 'मौसम का हाल लोड हो रहा है...' : 'Fetching live weather data...'}</span>
      </div>
    `;

    try {
      const data = await dataPromise;
      if (!data || !data.current) {
        throw new Error('Weather data unavailable');
      }
      renderWeatherData(body, data);
    } catch (err) {
      body.innerHTML = `
        <div class="weather-error">
          <p>⚠️ ${lang === 'hi' ? 'मौसम डेटा लोड करने में असमर्थ' : 'Unable to fetch live weather data'}</p>
          <button class="btn btn-sm btn-outline" id="weather-retry-btn">🔄 ${lang === 'hi' ? 'पुनः प्रयास करें' : 'Retry'}</button>
        </div>
      `;
      body.querySelector('#weather-retry-btn')?.addEventListener('click', () => {
        loadWeather(getUserLocationWeather(lang));
      });
    }
  }

  function renderWeatherData(body, data) {
    if (data?.isGps) {
      container.querySelector('#weather-location-display').textContent = `📍 ${lang === 'hi' ? 'वर्तमान स्थान (लाइव GPS)' : 'Current Location (Live GPS)'}`;
    } else if (data?.resolvedLocation) {
      container.querySelector('#weather-location-display').textContent = `📍 ${formatLocation(data.resolvedLocation)}`;
    }

    const current = data.current;
    const days = data.days || [];
    const todayAdvice = days[0]?.advice || [];

    body.innerHTML = `
      <div class="weather-current-panel">
        <div class="weather-temp-main">
          <span class="weather-main-icon">${current.icon}</span>
          <div class="weather-temp-number">${current.temp}°C</div>
          <div class="weather-condition">${current.desc}</div>
        </div>
        <div class="weather-stats-grid">
          <div class="w-stat">
            <span class="w-stat-label">💨 ${lang === 'hi' ? 'हवा की गति' : 'Wind Speed'}</span>
            <span class="w-stat-val">${current.windSpeed} km/h</span>
          </div>
          <div class="w-stat">
            <span class="w-stat-label">🌧️ ${lang === 'hi' ? 'बारिश (आज)' : 'Rain Today'}</span>
            <span class="w-stat-val">${days[0]?.precipitation || 0} mm</span>
          </div>
          <div class="w-stat">
            <span class="w-stat-label">🌡️ ${lang === 'hi' ? 'तापमान (न्यून/अधिक)' : 'Min/Max Temp'}</span>
            <span class="w-stat-val">${days[0]?.minTemp ?? '—'}° / ${days[0]?.maxTemp ?? '—'}°C</span>
          </div>
        </div>
      </div>

      ${todayAdvice.length > 0 ? `
      <div class="weather-advisory-box">
        <h4>📋 ${lang === 'hi' ? 'किसान कृषि सलाह' : 'Farmer Advisory'}</h4>
        <ul>
          ${todayAdvice.map(tip => `<li>${tip}</li>`).join('')}
        </ul>
      </div>` : ''}

      ${days.length > 0 ? `
      <div class="weather-forecast-section">
        <h4>📅 ${lang === 'hi' ? '5-दिनों का मौसम पूर्वानुमान' : '5-Day Forecast'}</h4>
        <div class="weather-forecast-grid">
          ${days.map(d => `
            <div class="forecast-day-card">
              <div class="f-date">${d.date}</div>
              <div class="f-icon">${d.icon}</div>
              <div class="f-temp">${d.maxTemp}° / ${d.minTemp}°C</div>
              <div class="f-rain">${d.precipitation > 0 ? `💧 ${d.precipitation}mm` : (d.desc || (lang === 'hi' ? 'शुष्क' : 'Dry'))}</div>
            </div>
          `).join('')}
        </div>
      </div>` : ''}
    `;
  }

  // Event Listeners
  container.querySelector('#weather-search-btn').addEventListener('click', () => {
    const input = container.querySelector('#weather-city-input');
    const city = input.value.trim();
    if (city) {
      currentCity = city;
      container.querySelector('#weather-location-display').textContent = `📍 ${formatLocation(city)}`;
      loadWeather(fetchWeatherByCity(city, lang));
    }
  });

  container.querySelector('#weather-city-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      container.querySelector('#weather-search-btn').click();
    }
  });

  container.querySelector('#weather-gps-btn')?.addEventListener('click', () => {
    loadWeather(getUserLocationWeather(lang, userLocation));
  });

  container.querySelector('#weather-refresh-btn').addEventListener('click', () => {
    loadWeather(getUserLocationWeather(lang, userLocation));
  });

  // Initial Load with hybrid GPS + manual profile fallback
  loadWeather(getUserLocationWeather(lang, userLocation));

  return container;
}
