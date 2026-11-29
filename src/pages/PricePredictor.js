// ============================================================
// AI Price Predictor Page
// ============================================================
import { navigate } from '../router.js';
import { t, getCurrentLang } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { getCurrentUser } from '../store.js';
import { predictPrice, predictPriceFromImage } from '../api/gemini.js';

export function renderPricePredictorPage() {
  const user = getCurrentUser();
  if (!user) {
    navigate('/auth');
    return;
  }

  const app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(renderNavbar());

  const page = document.createElement('div');
  page.className = 'ai-page page-enter';
  app.appendChild(page);

  let activeTab = 'manual';
  let imageBase64 = null;
  let imageMime = 'image/jpeg';
  let result = null;
  let loading = false;
  let apiKeyNeeded = false;

  function render() {
    const seasons = t('seasons');
    const grades = t('gradeOptions');
    const seasonOpts = Array.isArray(seasons) ? seasons.map((s) => `<option>${s}</option>`).join('') : '';
    const gradeOpts = Array.isArray(grades) ? grades.map((g) => `<option>${g}</option>`).join('') : '';

    page.innerHTML = `
      <div class="container">
        <div class="ai-page-header">
          <button class="btn btn-ghost btn-sm back-btn" id="back-btn">${t('back')}</button>
          <div class="ai-icon-big" style="background:rgba(245,158,11,0.15)">AI</div>
          <div class="page-title-block">
            <h1>${t('pricePredictorTitle')}</h1>
            <p>${t('pricePredictorPageDesc')}</p>
          </div>
        </div>

        <div class="ai-layout">
          <div class="ai-input-card">
            <div class="tabs" style="margin-bottom:1.5rem">
              <button class="tab-btn ${activeTab === 'manual' ? 'active' : ''}" id="tab-manual">${t('manualInput')}</button>
              <button class="tab-btn ${activeTab === 'image' ? 'active' : ''}" id="tab-image">${t('uploadImage')}</button>
            </div>
            ${activeTab === 'manual' ? renderManualForm(seasonOpts, gradeOpts) : renderImageForm()}
          </div>

          <div class="ai-result-card">
            <h2>${t('predictedPrice')}</h2>
            ${loading ? renderLoading() : result ? renderPriceResult(result) : apiKeyNeeded ? renderApiKeyNotice() : renderPlaceholder()}
          </div>
        </div>
      </div>
    `;

    page.querySelector('#back-btn').addEventListener('click', () => navigate('/seller'));
    page.querySelector('#tab-manual').addEventListener('click', () => {
      activeTab = 'manual';
      render();
    });
    page.querySelector('#tab-image').addEventListener('click', () => {
      activeTab = 'image';
      render();
    });

    if (activeTab === 'manual') {
      page.querySelector('#predict-form').addEventListener('submit', handleManualPredict);
    } else {
      setupImageUpload();
      page.querySelector('#predict-image-btn')?.addEventListener('click', handleImagePredict);
    }
  }

  function renderManualForm(seasonOpts, gradeOpts) {
    const loc = [user.village, user.district, user.state].filter(Boolean).join(', ') || '';
    return `
      <form id="predict-form" novalidate>
        <div style="display:flex;flex-direction:column;gap:1rem">
          <div class="form-group">
            <label class="form-label" for="crop-name">${t('cropName')} *</label>
            <input class="form-input" type="text" id="crop-name" placeholder="${t('cropNameExample')}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="crop-location">${t('location')}</label>
            <input class="form-input" type="text" id="crop-location" placeholder="${t('locationExample')}" value="${loc}" />
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label" for="crop-moisture">${t('moisture')}</label>
              <input class="form-input" type="number" id="crop-moisture" placeholder="12" min="0" max="100" value="14" />
            </div>
            <div class="form-group">
              <label class="form-label" for="crop-qty">${t('quantityKg')}</label>
              <input class="form-input" type="number" id="crop-qty" placeholder="500" min="1" value="500" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="crop-grade">${t('cropSize')}</label>
            <select class="form-select" id="crop-grade">${gradeOpts}</select>
          </div>
          <div class="form-group">
            <label class="form-label" for="crop-season">${t('season')}</label>
            <select class="form-select" id="crop-season">${seasonOpts}</select>
          </div>
          <button class="btn btn-gold btn-lg w-full" type="submit">${t('predict')}</button>
        </div>
      </form>
    `;
  }

  function renderImageForm() {
    return `
      <div style="display:flex;flex-direction:column;gap:1.25rem">
        <div class="upload-zone" id="price-upload-zone">
          ${imageBase64
            ? `<img src="${imageBase64}" class="upload-preview" style="margin:0 auto;display:block" />`
            : `<div class="upload-icon" style="font-size:2rem">📷</div><p>${t('dragDrop')}</p><p style="font-size:0.8rem;color:var(--text-muted)">${t('uploadClearCropPhoto')}</p>`
          }
          <input type="file" id="price-img-input" accept="image/*" style="display:none" />
        </div>
        <button class="btn btn-gold btn-lg w-full" id="predict-image-btn" ${!imageBase64 ? 'disabled' : ''}>
          ${t('predict')}
        </button>
      </div>
    `;
  }

  function renderLoading() {
    return `
      <div class="loader-overlay">
        <div class="spinner animate-glow"></div>
        <p style="color:var(--text-secondary)">${t('analyzing')}</p>
        <p style="font-size:0.8rem;color:var(--text-muted)">${t('analyzingMarketData')}</p>
      </div>
    `;
  }

  function renderPlaceholder() {
    return `
      <div class="result-placeholder">
        <div class="ph-icon">AI</div>
        <p>${t('pricePredictorPlaceholder')}</p>
      </div>
    `;
  }

  function renderApiKeyNotice() {
    const isHi = getCurrentLang() === 'hi';
    return `
      <div class="result-placeholder" style="border: 1px dashed var(--accent); padding: 2rem 1.25rem; border-radius: 12px; text-align: center">
        <div style="font-size: 2.5rem; margin-bottom: 0.5rem">🔑</div>
        <h3 style="margin-bottom: 0.5rem; font-size: 1.15rem">${isHi ? 'लाइव AI API Key आवश्यक' : 'Live Gemini AI Key Required'}</h3>
        <p style="color: var(--text-secondary); max-width: 440px; margin: 0 auto 1.5rem auto; font-size: 0.9rem; line-height: 1.5">
          ${isHi ? 'सटीक रियल-टाइम मंडी भाव अनुमान प्राप्त करने के लिए सेटिंग्स में अपनी Google Gemini API Key दर्ज करें।' : 'To generate live real-time crop market predictions, please configure your Google Gemini API key in Settings.'}
        </p>
        <a href="#/settings" class="btn btn-primary btn-sm" style="display: inline-block">⚙️ ${isHi ? 'सेटिंग्स में जाएं' : 'Go to Settings'}</a>
      </div>
    `;
  }

  function renderPriceResult(r) {
    const trendClass = r.trend === 'rising' ? 'trend-rising' : r.trend === 'falling' ? 'trend-falling' : 'trend-stable';
    const trendLabel = r.trend === 'rising' ? t('rising') : r.trend === 'falling' ? t('falling') : t('stable');
    return `
      <div class="price-result animate-up">
        ${r.cropDetected ? `<div class="badge badge-green" style="margin-bottom:1rem">${r.cropDetected}</div>` : ''}
        <div class="price-main">
          <div class="price-box">
            <div class="price-label">${t('minPrice')}</div>
            <div class="price-value">₹${r.minPrice?.toLocaleString('en-IN') || '—'}</div>
            <div class="price-unit">${t('perQuintal')}</div>
          </div>
          <div class="price-box highlight">
            <div class="price-label">${t('recommended')}</div>
            <div class="price-value">₹${r.recommended?.toLocaleString('en-IN') || '—'}</div>
            <div class="price-unit">${t('perQuintal')}</div>
          </div>
          <div class="price-box">
            <div class="price-label">${t('maxPrice')}</div>
            <div class="price-value">₹${r.maxPrice?.toLocaleString('en-IN') || '—'}</div>
            <div class="price-unit">${t('perQuintal')}</div>
          </div>
        </div>

        <div style="background:rgba(0,0,0,0.2);border-radius:var(--radius-md);padding:1rem;margin-bottom:1rem">
          <div class="result-row">
            <span class="row-label">${t('trend')}</span>
            <span class="row-val ${trendClass}">${trendLabel}</span>
          </div>
          <div class="result-row">
            <span class="row-label">${t('confidence')}</span>
            <span class="row-val">
              <div style="display:flex;align-items:center;gap:0.5rem">
                <div class="progress-bar" style="width:100px">
                  <div class="progress-fill" style="width:${r.confidence || 0}%"></div>
                </div>
                ${r.confidence || 0}%
              </div>
            </span>
          </div>
          ${r.quality ? `<div class="result-row"><span class="row-label">${t('quality')}</span><span class="row-val">${r.quality}</span></div>` : ''}
        </div>

        ${r.summary ? `<p style="font-size:0.875rem;color:var(--text-secondary);line-height:1.6;margin-bottom:1rem">${r.summary}</p>` : ''}

        ${r.tips?.length ? `
          <h4 style="font-size:0.85rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-muted);margin-bottom:0.6rem">${t('tipsLabel')}</h4>
          <ul class="tips-list">
            ${r.tips.map((tip) => `<li>${tip}</li>`).join('')}
          </ul>
        ` : ''}
      </div>
    `;
  }

  async function handleManualPredict(event) {
    event.preventDefault();
    const cropName = page.querySelector('#crop-name').value.trim();
    if (!cropName) return;

    loading = true;
    result = null;
    apiKeyNeeded = false;
    render();

    const data = await predictPrice({
      cropName,
      location: page.querySelector('#crop-location').value,
      moisture: page.querySelector('#crop-moisture').value,
      size: page.querySelector('#crop-grade').value,
      quantity: page.querySelector('#crop-qty').value,
      season: page.querySelector('#crop-season').value,
      lang: getCurrentLang()
    });

    loading = false;
    if (data && (data.recommendedPrice || data.recommended || data.minPrice)) {
      result = {
        ...data,
        recommended: data.recommended || data.recommendedPrice,
        minPrice: data.minPrice,
        maxPrice: data.maxPrice
      };
    } else {
      apiKeyNeeded = true;
    }
    render();
  }

  async function handleImagePredict() {
    if (!imageBase64) return;

    loading = true;
    result = null;
    apiKeyNeeded = false;
    render();

    const base64 = imageBase64.split(',')[1];
    const data = await predictPriceFromImage(base64, imageMime, getCurrentLang());

    loading = false;
    if (data && (data.recommendedPrice || data.recommended || data.minPrice)) {
      result = {
        ...data,
        recommended: data.recommended || data.recommendedPrice,
        minPrice: data.minPrice,
        maxPrice: data.maxPrice
      };
    } else {
      apiKeyNeeded = true;
    }
    render();
  }

  function setupImageUpload() {
    const zone = page.querySelector('#price-upload-zone');
    const input = page.querySelector('#price-img-input');

    zone?.addEventListener('click', () => input?.click());
    zone?.addEventListener('dragover', (event) => {
      event.preventDefault();
      zone.classList.add('drag-over');
    });
    zone?.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone?.addEventListener('drop', (event) => {
      event.preventDefault();
      zone.classList.remove('drag-over');
      if (event.dataTransfer.files[0]) processImage(event.dataTransfer.files[0]);
    });
    input?.addEventListener('change', (event) => {
      if (event.target.files[0]) processImage(event.target.files[0]);
    });
  }

  function processImage(file) {
    imageMime = file.type || 'image/jpeg';
    const reader = new FileReader();
    reader.onload = (event) => {
      imageBase64 = event.target.result;
      render();
    };
    reader.readAsDataURL(file);
  }

  render();
}
