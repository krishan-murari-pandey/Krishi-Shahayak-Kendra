// ============================================================
// Home Page — Krishi Sahayak Kendra
// Premium agriculture landing page
// ============================================================
import { navigate } from '../router.js';
import { t, getCurrentLang } from '../i18n/index.js';
import { createAppShell } from '../components/AppShell.js';
import { icon } from '../components/icons.js';
import { getMarketSnapshot } from '../api/gemini.js';
import heroImage from '../assets/hero.png';
import heroNightImage from '../assets/hero_night.png';

// ── Utility helpers (reused from before, proven correct) ──

const LANG_TO_LOCALE = {
  en: 'en-IN', hi: 'hi-IN', pa: 'pa-IN',
  mr: 'mr-IN', bn: 'bn-IN', te: 'te-IN'
};

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getLocale(lang) {
  const safe = (lang || 'en').toLowerCase();
  return LANG_TO_LOCALE[safe] || LANG_TO_LOCALE[safe.split('-')[0]] || 'en-IN';
}

function formatInr(value, lang) {
  const locale = getLocale(lang);
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '--';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
}

function formatUpdatedAt(value, lang) {
  const locale = getLocale(lang);
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleString(locale, {
    day: '2-digit', month: 'short',
    hour: '2-digit', minute: '2-digit'
  });
}

function trendBadge(trend) {
  if (trend === 'rising') return { cls: 'rising', label: t('rising') };
  if (trend === 'falling') return { cls: 'falling', label: t('falling') };
  return { cls: 'stable', label: t('stable') };
}

// ── Market snapshot card rendering ──

function renderLoadingSnapshotCard() {
  return `
    <div class="market-card-head">
      <h3>${t('dailyMarketSnapshot')}</h3>
      <button class="market-refresh-btn" id="refresh-market-btn" disabled>↻</button>
    </div>
    <p class="market-summary">${t('loading')}</p>
    <ul><li><span>...</span><strong>...</strong></li><li><span>...</span><strong>...</strong></li><li><span>...</span><strong>...</strong></li></ul>
  `;
}

function renderSnapshotCard(snapshot, lang) {
  if (!snapshot || !Array.isArray(snapshot.items) || !snapshot.items.length) {
    return `
      <div class="market-card-head">
        <h3>${t('dailyMarketSnapshot')}</h3>
        <button class="market-refresh-btn" id="refresh-market-btn">↻</button>
      </div>
      <p class="market-summary">${t('error')}</p>
    `;
  }

  const itemRows = snapshot.items.map((item) => {
    const trend = trendBadge(item.trend);
    return `
      <li>
        <div class="market-item-main">
          <span>${escapeHtml(item.crop)}</span>
          <small class="market-trend market-trend-${trend.cls}">${escapeHtml(trend.label)}</small>
        </div>
        <strong>${escapeHtml(formatInr(item.pricePerQuintal, lang))} ${escapeHtml(t('perQuintal'))}</strong>
      </li>
    `;
  }).join('');

  const highlights = Array.isArray(snapshot.highlights) && snapshot.highlights.length
    ? `<ul class="market-highlights">${snapshot.highlights.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>`
    : '';

  return `
    <div class="market-card-head">
      <h3>${escapeHtml(snapshot.title || t('dailyMarketSnapshot'))}</h3>
      <button class="market-refresh-btn" id="refresh-market-btn">↻</button>
    </div>
    ${snapshot.summary ? `<p class="market-summary">${escapeHtml(snapshot.summary)}</p>` : ''}
    <ul>${itemRows}</ul>
    ${highlights}
    <div class="market-meta">
      <span>${escapeHtml(snapshot.marketRegion || t('india'))}</span>
      <span>${escapeHtml(formatUpdatedAt(snapshot.updatedAt, lang))}</span>
    </div>
    ${snapshot.sourceNote ? `<p class="market-source">${escapeHtml(snapshot.sourceNote)}</p>` : ''}
  `;
}

// ── Feature data (icons + i18n keys) ──

function getFeatures() {
  return [
    { icon: 'trending-up', titleKey: 'featurePrice', descKey: 'featurePriceDesc', color: 'green', route: '/price-predictor' },
    { icon: 'beaker',      titleKey: 'featureSoil',    descKey: 'featureSoilDesc',    color: 'earth', route: '/soil-analysis' },
    { icon: 'bug',         titleKey: 'featureDisease',  descKey: 'featureDiseaseDesc',  color: 'red',   route: '/disease-detector' },
    { icon: 'store',       titleKey: 'featureMarket',   descKey: 'featureMarketDesc',   color: 'amber', route: '/buyer' },
    { icon: 'landmark',    titleKey: 'featureSchemes',  descKey: 'featureSchemesDesc',  color: 'blue',  route: '/schemes' },
    { icon: 'cloud-sun',   titleKey: 'featureWeather',  descKey: 'featureWeatherDesc',  color: 'sky',   route: '/buyer' },
  ];
}

// ── Main render ──

export function renderHomePage() {
  const { main } = createAppShell({ pageClass: 'home-page page-enter' });

  const page = document.createElement('div');
  page.className = 'home-page-content';

  const features = getFeatures();
  const featureCards = features.map((f) => `
    <div class="hp-feature-card hp-feature--${f.color}" data-route="${f.route}" style="cursor: pointer;">
      <div class="hp-feature-icon">${icon(f.icon, 24)}</div>
      <h3>${t(f.titleKey)}</h3>
      <p>${t(f.descKey)}</p>
    </div>
  `).join('');

  page.innerHTML = `
    <!-- ═══ Hero Section ═══ -->
    <section class="hp-hero" id="hp-hero">
      <div class="hp-hero-bg">
        <img src="${heroImage}" alt="${t('heroTitle')}" class="hp-hero-img hp-hero-img-day" loading="eager" />
        <img src="${heroNightImage}" alt="${t('heroTitle')}" class="hp-hero-img hp-hero-img-night" loading="lazy" />
        <div class="hp-hero-overlay"></div>
      </div>

      <!-- Floating decorations (CSS-only) -->
      <div class="hp-hero-particles" aria-hidden="true">
        <span class="hp-particle hp-particle--1"></span>
        <span class="hp-particle hp-particle--2"></span>
        <span class="hp-particle hp-particle--3"></span>
        <span class="hp-particle hp-particle--4"></span>
        <span class="hp-particle hp-particle--5"></span>
        <span class="hp-leaf hp-leaf--1">🌿</span>
        <span class="hp-leaf hp-leaf--2">🍃</span>
        <span class="hp-leaf hp-leaf--3">🌾</span>
      </div>

      <div class="container hp-hero-container">
        <div class="hp-hero-content">
          <div class="hp-hero-badge">
            ${icon('shield-check', 16)} ${t('appName')}
          </div>
          <h1 class="hp-hero-title">${t('heroTitle')}</h1>
          <p class="hp-hero-subtitle">${t('heroSubtitle')}</p>
          <div class="hp-hero-actions">
            <button class="btn btn-primary btn-lg hp-cta-primary" id="hero-cta-diagnosis">
              ${icon('scan-line', 18)} ${t('startDiagnosis')}
            </button>
            <button class="btn hp-cta-secondary btn-lg" id="hero-cta-market">
              ${icon('store', 18)} ${t('exploreMarketplace')}
            </button>
          </div>
        </div>

        <aside class="hp-hero-aside">
          <div class="hero-market-card" id="home-market-card">
            ${renderLoadingSnapshotCard()}
          </div>
        </aside>
      </div>

      <div class="hp-scroll-indicator" aria-hidden="true">
        <span>${t('scrollToExplore')}</span>
        ${icon('chevron-down', 16)}
      </div>
    </section>

    <!-- ═══ Trust Bar ═══ -->
    <section class="hp-trust-bar">
      <div class="container hp-trust-grid">
        <div class="hp-trust-item">
          <strong>${t('trustFarmersValue')}</strong>
          <span>${t('trustFarmers')}</span>
        </div>
        <div class="hp-trust-item">
          <strong>${t('trustMandisValue')}</strong>
          <span>${t('trustMandis')}</span>
        </div>
        <div class="hp-trust-item">
          <strong>${t('trustAdvisoryValue')}</strong>
          <span>${t('trustAdvisory')}</span>
        </div>
        <div class="hp-trust-item">
          <strong>${t('trustLanguagesValue')}</strong>
          <span>${t('trustLanguages')}</span>
        </div>
      </div>
    </section>

    <!-- ═══ Features ═══ -->
    <section class="hp-features" id="hp-features">
      <div class="container">
        <div class="hp-section-header">
          <h2>${t('agricultureFocusedPlatform')}</h2>
          <p>${t('agricultureFocusedPlatformDesc')}</p>
        </div>
        <div class="hp-features-grid">
          ${featureCards}
        </div>
      </div>
    </section>

    <!-- ═══ How It Works ═══ -->
    <section class="hp-how-it-works">
      <div class="container">
        <div class="hp-section-header">
          <h2>${t('howItWorksTitle')}</h2>
          <p>${t('howItWorksSubtitle')}</p>
        </div>
        <div class="hp-steps-grid">
          <div class="hp-step-card">
            <div class="hp-step-number">1</div>
            <h3>${t('step1Title')}</h3>
            <p>${t('step1Desc')}</p>
          </div>
          <div class="hp-step-connector" aria-hidden="true">${icon('chevron-right', 24)}</div>
          <div class="hp-step-card">
            <div class="hp-step-number">2</div>
            <h3>${t('step2Title')}</h3>
            <p>${t('step2Desc')}</p>
          </div>
          <div class="hp-step-connector" aria-hidden="true">${icon('chevron-right', 24)}</div>
          <div class="hp-step-card">
            <div class="hp-step-number">3</div>
            <h3>${t('step3Title')}</h3>
            <p>${t('step3Desc')}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══ Footer ═══ -->
    <footer class="hp-footer">
      <div class="container hp-footer-inner">
        <div class="hp-footer-brand">
          <strong>${t('appName')}</strong>
          <p>${t('footerTagline')}</p>
        </div>
        <p class="hp-footer-copy">${t('footerBuiltWith')}</p>
      </div>
    </footer>
  `;

  // ── Wire events ──
  page.querySelector('#hero-cta-diagnosis').addEventListener('click', () => navigate('/disease-detector'));
  page.querySelector('#hero-cta-market').addEventListener('click', () => navigate('/auth?tab=register'));

  page.querySelectorAll('.hp-feature-card').forEach((card) => {
    card.addEventListener('click', () => {
      const route = card.dataset.route;
      if (route) navigate(route);
    });
  });

  main.appendChild(page);

  // ── Market snapshot async loader (kept from original — it works well) ──
  const marketCard = page.querySelector('#home-market-card');
  let requestId = 0;

  const wireRefreshButton = () => {
    const refreshBtn = page.querySelector('#refresh-market-btn');
    if (!refreshBtn) return;
    refreshBtn.addEventListener('click', () => loadMarketSnapshot({ forceRefresh: true }));
  };

  const loadMarketSnapshot = async ({ forceRefresh = false, silent = false } = {}) => {
    const currentRequest = ++requestId;
    const lang = getCurrentLang();

    if (!silent && marketCard) {
      marketCard.innerHTML = renderLoadingSnapshotCard();
      wireRefreshButton();
    }

    try {
      const snapshot = await getMarketSnapshot({ lang, region: t('india'), forceRefresh });
      if (!page.isConnected || currentRequest !== requestId || !marketCard) return;
      marketCard.innerHTML = renderSnapshotCard(snapshot, lang);
      wireRefreshButton();
    } catch {
      if (!page.isConnected || currentRequest !== requestId || !marketCard) return;
      marketCard.innerHTML = `
        <div class="market-card-head">
          <h3>${t('dailyMarketSnapshot')}</h3>
          <button class="market-refresh-btn" id="refresh-market-btn">↻</button>
        </div>
        <p class="market-summary">${t('error')}</p>
      `;
      wireRefreshButton();
    }
  };

  loadMarketSnapshot();

  const autoRefreshTimer = setInterval(() => {
    if (!page.isConnected) {
      clearInterval(autoRefreshTimer);
      return;
    }
    loadMarketSnapshot({ forceRefresh: true, silent: true });
  }, 5 * 60 * 1000);
}
