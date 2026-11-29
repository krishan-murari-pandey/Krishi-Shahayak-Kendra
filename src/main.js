// ============================================================
// Krishi Sahayak Kendra - App Entry Point
// ============================================================
import './styles/index.css';
import './styles/components.css';
import './styles/auth.css';
import './styles/dashboard.css';
import './styles/ai-tools.css';
import './styles/iot.css';
import './styles/voice.css';
import './styles/admin.css';
import './styles/schemes.css';

import { initRouter, registerRoute, navigate, rerenderCurrentRoute } from './router.js';
import { getCurrentUser, getLanguage } from './store.js';
import { setLocale, t } from './i18n/index.js';
import { initializeTranslationCache } from './api/translator.js';

// Pages
import { renderHomePage } from './pages/HomePage.js';
import { renderAuthPage } from './pages/AuthPage.js';
import { renderLanguagePage } from './pages/LanguagePage.js';
import { renderSellerDashboard } from './pages/SellerDashboard.js';
import { renderBuyerDashboard } from './pages/BuyerDashboard.js';
import { renderSellerProfile } from './pages/SellerProfile.js';
import { renderAddProductPage } from './pages/AddProduct.js';
import { renderPricePredictorPage } from './pages/PricePredictor.js';
import { renderSoilAnalysisPage } from './pages/SoilAnalysis.js';
import { renderDiseaseDetectorPage } from './pages/DiseaseDetector.js';
import { renderSettingsPage } from './pages/SettingsPage.js';
import { renderVoiceAssistant } from './pages/VoiceAssistant.js';
import { renderIotDashboard } from './pages/IotDashboard.js';
import { renderGovSchemes } from './pages/GovSchemes.js';
import { renderAdminDashboard } from './pages/AdminDashboard.js';
import { renderWeatherPage } from './pages/WeatherPage.js';
import { renderKnowledgePage } from './pages/KnowledgePage.js';
import { renderServicesPage } from './pages/ServicesPage.js';

// Initialize
initializeTranslationCache();

// Set language from stored preference
const savedLang = getLanguage();
setLocale(savedLang);

// Set theme from stored preference
const savedTheme = localStorage.getItem('ksk_theme') || 'day';
if (savedTheme === 'night') {
  document.documentElement.classList.add('night-mode');
  document.body.classList.add('night-mode');
} else {
  document.documentElement.classList.remove('night-mode');
  document.body.classList.remove('night-mode');
}

function requireAuth(renderFn, role = null) {
  return (params) => {
    const user = getCurrentUser();
    if (!user) {
      navigate('/auth');
      return;
    }
    if (role && role !== 'admin' && user.role !== role && user.role !== 'admin') {
      navigate(user.role === 'seller' ? '/seller' : '/buyer');
      return;
    }
    if (role === 'admin' && user.role !== 'admin') {
      navigate(user.role === 'seller' ? '/seller' : '/buyer');
      return;
    }
    renderFn(params);
  };
}

registerRoute('/', () => {
  const user = getCurrentUser();
  if (user) {
    navigate(user.role === 'seller' ? '/seller' : '/buyer');
  } else {
    renderHomePage();
  }
});

registerRoute('/auth', (params) => {
  const user = getCurrentUser();
  if (user) {
    navigate(user.role === 'seller' ? '/seller' : '/buyer');
    return;
  }
  renderAuthPage(params);
});

registerRoute('/language', requireAuth(renderLanguagePage));
registerRoute('/seller', requireAuth((params) => renderSellerDashboard(params), 'seller'));
registerRoute('/seller-profile', requireAuth((params) => renderSellerProfile(params)));
registerRoute('/buyer', requireAuth((params) => renderBuyerDashboard(params)));
registerRoute('/add-product', requireAuth(renderAddProductPage, 'seller'));
registerRoute('/price-predictor', requireAuth(renderPricePredictorPage));
registerRoute('/soil-analysis', requireAuth(renderSoilAnalysisPage));
registerRoute('/disease-detector', requireAuth(renderDiseaseDetectorPage));
registerRoute('/settings', requireAuth(renderSettingsPage));

// New Feature Routes
registerRoute('/services', renderServicesPage);
registerRoute('/#hp-features', renderServicesPage);
registerRoute('/voice', requireAuth(renderVoiceAssistant));
registerRoute('/voice-assistant', requireAuth(renderVoiceAssistant));
registerRoute('/iot', requireAuth(renderIotDashboard));
registerRoute('/iot-dashboard', requireAuth(renderIotDashboard));
registerRoute('/schemes', renderGovSchemes); // Public - accessible without login
registerRoute('/gov-schemes', renderGovSchemes);
registerRoute('/knowledge', renderKnowledgePage); // Public - accessible without login
registerRoute('/weather', renderWeatherPage);
registerRoute('/admin', requireAuth(renderAdminDashboard, 'admin'));

registerRoute('/404', () => {
  const app = document.getElementById('app');
  app.innerHTML = `
    <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center;padding:2rem">
      <div>
        <div style="font-size:5rem;margin-bottom:1rem">🌾</div>
        <h1 style="margin-bottom:0.5rem;color:var(--text-primary)">${t('pageNotFound')}</h1>
        <p style="color:var(--text-muted);margin-bottom:2rem">${t('thisPageDoesNotExist')}</p>
        <button class="btn btn-primary" onclick="window.location.hash='/'">🏠 ${t('goHome')}</button>
      </div>
    </div>
  `;
});

let pendingRouteRerender = false;

function scheduleRouteRerender() {
  if (pendingRouteRerender) return;
  pendingRouteRerender = true;

  window.setTimeout(() => {
    pendingRouteRerender = false;
    rerenderCurrentRoute();
  }, 0);
}

window.addEventListener('languageChange', scheduleRouteRerender);
window.addEventListener('translationsUpdated', scheduleRouteRerender);

initRouter();

// Night sky element generator
function updateNightSky(isNight) {
  let layer = document.getElementById('night-sky-layer');
  if (isNight) {
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'night-sky-layer';
      layer.innerHTML = `
        <div class="night-moon"></div>
        <div class="night-cloud-1"></div>
        <div class="night-cloud-2"></div>
        <div class="fireflies">
          <div class="firefly ff-1"></div>
          <div class="firefly ff-2"></div>
          <div class="firefly ff-3"></div>
          <div class="firefly ff-4"></div>
          <div class="firefly ff-5"></div>
        </div>
      `;
      document.body.appendChild(layer);
    }
  } else {
    layer?.remove();
  }
}

// Initial theme mount sky update
updateNightSky(localStorage.getItem('ksk_theme') === 'night');

window.addEventListener('themeChange', (e) => {
  updateNightSky(e.detail.theme === 'night');
});

// Service Worker registration & localhost cache flush
if ('serviceWorker' in navigator) {
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      for (const registration of registrations) {
        registration.unregister();
      }
    });
    if ('caches' in window) {
      caches.keys().then((names) => {
        for (const name of names) caches.delete(name);
      });
    }
  } else {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('[PWA] Service worker registration failed:', err);
      });
    });
  }
}
