// ============================================================
// Weather Advisory Page — Krishi Sahayak Kendra
// ============================================================
import { t } from '../i18n/index.js';
import { createAppShell } from '../components/AppShell.js';
import { createWeatherWidget } from '../components/WeatherWidget.js';

export function renderWeatherPage() {
  const { main } = createAppShell({ pageClass: 'weather-page page-enter' });

  const page = document.createElement('div');
  page.className = 'weather-shell';
  page.innerHTML = `
    <div class="container" style="padding-top: 6rem; padding-bottom: 3rem;">
      <div class="ai-page-header">
        <div class="page-title-block">
          <h1>🌤️ ${t('weather') || 'Weather Advisory'}</h1>
          <p>${t('featureWeatherDesc') || 'Hyperlocal weather forecasts and alerts to plan your farming activities.'}</p>
        </div>
      </div>
      <div id="weather-page-widget-container"></div>
    </div>
  `;

  const widget = createWeatherWidget();
  page.querySelector('#weather-page-widget-container').appendChild(widget);

  main.appendChild(page);
}
