// ============================================================
// Soil Analysis Page — Farmer-Friendly UI + Text-to-Speech
// ============================================================
import { navigate } from '../router.js';
import { t, getCurrentLang } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { getCurrentUser } from '../store.js';
import { analyzeSoil } from '../api/gemini.js';
import { compressImage } from '../utils/image.js';
import { showToast } from '../components/Toast.js';

// BCP-47 language map for SpeechSynthesis
const LANG_BCP47 = {
  hi: 'hi-IN', pa: 'pa-IN', mr: 'mr-IN', bn: 'bn-IN', te: 'te-IN',
  ta: 'ta-IN', gu: 'gu-IN', kn: 'kn-IN', ml: 'ml-IN', or: 'or-IN',
  as: 'as-IN', ur: 'ur-PK', en: 'en-IN', ne: 'ne-NP', sa: 'sa-IN'
};

// Visual soil type options with icons
const SOIL_TYPE_CARDS = [
  { value: 'Alluvial Soil', icon: '🟤', label: 'soilAlluvial', hint: 'soilAlluvialHint' },
  { value: 'Black Soil', icon: '⚫', label: 'soilBlack', hint: 'soilBlackHint' },
  { value: 'Red Soil', icon: '🔴', label: 'soilRed', hint: 'soilRedHint' },
  { value: 'Sandy Soil', icon: '🏜️', label: 'soilSandy', hint: 'soilSandyHint' },
  { value: 'Laterite Soil', icon: '🟠', label: 'soilLaterite', hint: 'soilLateriteHint' },
  { value: 'Clay Soil', icon: '🫙', label: 'soilClay', hint: 'soilClayHint' },
];

const WATER_CARDS = [
  { value: 'Abundant', icon: '💧💧💧', label: 'waterAbundant' },
  { value: 'Moderate', icon: '💧💧', label: 'waterModerate' },
  { value: 'Scarce', icon: '💧', label: 'waterScarce' },
  { value: 'Rain-fed only', icon: '🌧️', label: 'waterRainfed' },
];

const SEASON_CARDS = [
  { value: 'Kharif (Summer)', icon: '☀️', label: 'seasonKharif' },
  { value: 'Rabi (Winter)', icon: '❄️', label: 'seasonRabi' },
  { value: 'Zaid (Spring)', icon: '🌸', label: 'seasonZaid' },
  { value: 'Year-round', icon: '🌿', label: 'seasonYearRound' },
];

let ttsUtterance = null;
let ttsPlaying = false;

export function renderSoilAnalysisPage() {
  const user = getCurrentUser();
  if (!user) { navigate('/auth'); return; }

  const app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(renderNavbar());

  const page = document.createElement('div');
  page.className = 'ai-page page-enter';
  app.appendChild(page);

  let result = null;
  let loading = false;
  let apiKeyNeeded = false;
  let phValue = 6.5;
  let selectedSoilType = SOIL_TYPE_CARDS[0].value;
  let selectedWater = WATER_CARDS[1].value;
  let selectedSeason = SEASON_CARDS[0].value;
  let uploadedPhoto = null;
  let photoBase64 = null;

  function stopTTS() {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    ttsPlaying = false;
    ttsUtterance = null;
  }

  function buildSpeechText(r) {
    const lines = [];
    if (r.soilHealth) lines.push(`Soil health: ${r.soilHealth}.`);
    if (r.soilDescription) lines.push(r.soilDescription);
    if (r.recommendations?.length) {
      lines.push('Recommended crops:');
      r.recommendations.forEach((c, i) => {
        lines.push(`${i + 1}. ${c.crop}. Suitability: ${c.suitability} percent. ${c.tips || ''}`);
      });
    }
    if (r.improvements?.length) {
      lines.push('Soil improvements:');
      r.improvements.forEach((imp) => lines.push(imp));
    }
    return lines.join(' ');
  }

  function startTTS(r) {
    if (!window.speechSynthesis) {
      alert('Text-to-speech is not supported in this browser.');
      return;
    }
    stopTTS();
    const lang = getCurrentLang() || 'en';
    const bcp47 = LANG_BCP47[lang] || 'en-IN';
    const text = buildSpeechText(r);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = bcp47;
    utterance.rate = 0.9;
    utterance.pitch = 1.0;
    utterance.onend = () => {
      ttsPlaying = false;
      updateTTSButton();
    };
    utterance.onerror = () => {
      ttsPlaying = false;
      updateTTSButton();
    };
    ttsUtterance = utterance;
    ttsPlaying = true;
    window.speechSynthesis.speak(utterance);
    updateTTSButton();
  }

  function updateTTSButton() {
    const btn = page.querySelector('#tts-btn');
    if (!btn) return;
    if (ttsPlaying) {
      btn.innerHTML = '⏹️ <span>' + (t('stopListening') || 'Rokein') + '</span>';
      btn.classList.add('tts-playing');
    } else {
      btn.innerHTML = '🔊 <span>' + (t('listenResult') || 'Suniye') + '</span>';
      btn.classList.remove('tts-playing');
    }
  }

  function render() {
    page.innerHTML = `
      <div class="container">
        <div class="ai-page-header">
          <button class="btn btn-ghost btn-sm" id="back-btn">${t('back')}</button>
          <div class="ai-icon-big" style="background:rgba(34,197,94,0.15);font-size:1.8rem">🌱</div>
          <div class="page-title-block">
            <h1>${t('soilAnalysisTitle')}</h1>
            <p>${t('soilAnalysisPageDesc')}</p>
          </div>
        </div>

        <div class="ai-layout">
          <!-- LEFT: Farmer-Friendly Form -->
          <div class="ai-input-card">
            <h2 style="margin-bottom:1.5rem">${t('soilParameters')}</h2>
            <form id="soil-form" novalidate>

              <!-- Region -->
              <div class="form-group">
                <label class="form-label soil-field-label">📍 ${t('region')}</label>
                <input class="form-input" type="text" id="soil-region"
                  placeholder="${t('locationExample')}"
                  value="${[user.district, user.state].filter(Boolean).join(', ')}" />
              </div>

              <!-- Soil Type — Visual Cards -->
              <div class="form-group">
                <label class="form-label soil-field-label">🪨 ${t('soilType')}</label>
                <div class="soil-type-grid">
                  ${SOIL_TYPE_CARDS.map(s => `
                    <button type="button" class="soil-type-card ${selectedSoilType === s.value ? 'selected' : ''}" data-soil="${s.value}">
                      <span class="soil-type-icon">${s.icon}</span>
                      <span class="soil-type-name">${t(s.label) || s.value}</span>
                    </button>
                  `).join('')}
                </div>
              </div>

              <!-- pH Slider -->
              <div class="form-group">
                <label class="form-label soil-field-label">
                  ⚗️ ${t('phLevel')}:
                  <strong id="ph-display" style="color:var(--accent);font-size:1.1rem;margin-left:0.5rem">${phValue}</strong>
                  <span id="ph-emoji" style="margin-left:0.4rem;font-size:1.2rem">${phValue < 6 ? '🍋' : phValue > 7.5 ? '🌿' : '😊'}</span>
                </label>
                <div class="ph-slider-wrap">
                  <input type="range" id="ph-slider" class="ph-slider" min="4" max="10" step="0.1" value="${phValue}" />
                  <div class="ph-labels">
                    <span>4 🍋 ${t('acidicRange') || 'Acidic'}</span>
                    <span>7 😊 ${t('neutralRange') || 'Neutral'}</span>
                    <span>10 🌿 ${t('alkalineRange') || 'Alkaline'}</span>
                  </div>
                </div>
              </div>

              <!-- Water Availability — Visual Buttons -->
              <div class="form-group">
                <label class="form-label soil-field-label">💧 ${t('waterAvail')}</label>
                <div class="water-grid">
                  ${WATER_CARDS.map(w => `
                    <button type="button" class="water-card ${selectedWater === w.value ? 'selected' : ''}" data-water="${w.value}">
                      <span style="font-size:1.4rem">${w.icon}</span>
                      <span>${t(w.label) || w.value}</span>
                    </button>
                  `).join('')}
                </div>
              </div>

              <!-- Season — Visual Cards -->
              <div class="form-group">
                <label class="form-label soil-field-label">📅 ${t('season')}</label>
                <div class="season-grid">
                  ${SEASON_CARDS.map(s => `
                    <button type="button" class="season-card ${selectedSeason === s.value ? 'selected' : ''}" data-season="${s.value}">
                      <span style="font-size:1.8rem">${s.icon}</span>
                      <span>${t(s.label) || s.value}</span>
                    </button>
                  `).join('')}
                </div>
              </div>

              <!-- Soil Color & Texture -->
              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label soil-field-label">🎨 ${t('soilColor')}</label>
                  <select class="form-select" id="soil-color">
                    ${(t('soilColorOptions') || []).map(c => `<option>${c}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label soil-field-label">✋ ${t('soilTexture')}</label>
                  <select class="form-select" id="soil-texture">
                    ${(t('soilTextureOptions') || []).map(c => `<option>${c}</option>`).join('')}
                  </select>
                </div>
              </div>

              <!-- Irrigation Method -->
              <div class="form-group">
                <label class="form-label soil-field-label">🚿 ${t('irrigationMethod')}</label>
                <select class="form-select" id="soil-irrigation">
                  ${(t('irrigationOptions') || []).map(i => `<option>${i}</option>`).join('')}
                </select>
              </div>

              <!-- Photo Upload -->
              <div class="form-group">
                <label class="form-label soil-field-label">📷 ${t('uploadSoilPhoto')}</label>
                <p style="font-size:0.82rem;color:var(--text-muted);margin-bottom:0.75rem">${t('soilPhotoHint')}</p>
                <div class="soil-photo-zone ${uploadedPhoto ? 'has-photo' : ''}" id="soil-photo-zone">
                  ${uploadedPhoto
                    ? `<img id="soil-photo-preview" src="${photoBase64}" style="max-width:100%;max-height:160px;border-radius:0.75rem;object-fit:cover" />`
                    : `<div style="text-align:center;padding:1.5rem">
                        <div style="font-size:2.5rem">📷</div>
                        <p style="margin:0.5rem 0 0;color:var(--text-muted);font-size:0.875rem">${t('dragDrop') || 'Click or drag photo here'}</p>
                       </div>`
                  }
                  <input type="file" id="soil-photo" accept="image/*" style="display:none" />
                </div>
                ${uploadedPhoto ? `<p style="font-size:0.8rem;color:var(--accent);margin-top:0.4rem">✓ ${uploadedPhoto.name}</p>` : ''}
              </div>

              <button class="btn btn-primary btn-lg w-full" type="submit" id="soil-submit-btn" style="margin-top:0.5rem">
                🔍 ${t('getSoilCropSuggestions')}
              </button>
            </form>
          </div>

          <!-- RIGHT: Results -->
          <div class="ai-result-card">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:1rem;flex-wrap:wrap;gap:0.75rem">
              <h2 style="margin:0">${t('cropRecommendations')}</h2>
              ${result && !loading ? `
                <button id="tts-btn" class="tts-btn">
                  🔊 <span>${t('listenResult') || 'Suniye'}</span>
                </button>` : ''}
            </div>
            ${loading ? renderLoading() : result ? renderSoilResult(result) : apiKeyNeeded ? renderApiKeyNotice() : renderPlaceholder()}
          </div>
        </div>
      </div>
    `;

    // Back button
    page.querySelector('#back-btn').addEventListener('click', () => { stopTTS(); navigate('/seller'); });

    // Soil type cards
    page.querySelectorAll('.soil-type-card').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedSoilType = btn.dataset.soil;
        page.querySelectorAll('.soil-type-card').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    // Water cards
    page.querySelectorAll('.water-card').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedWater = btn.dataset.water;
        page.querySelectorAll('.water-card').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    // Season cards
    page.querySelectorAll('.season-card').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedSeason = btn.dataset.season;
        page.querySelectorAll('.season-card').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
    });

    // pH slider
    const phSlider = page.querySelector('#ph-slider');
    phSlider?.addEventListener('input', () => {
      phValue = parseFloat(phSlider.value);
      const display = page.querySelector('#ph-display');
      const emoji = page.querySelector('#ph-emoji');
      if (display) display.textContent = phValue;
      if (emoji) emoji.textContent = phValue < 6 ? '🍋' : phValue > 7.5 ? '🌿' : '😊';
    });

    // Photo upload
    const photoZone = page.querySelector('#soil-photo-zone');
    const photoInput = page.querySelector('#soil-photo');
    photoZone?.addEventListener('click', () => photoInput?.click());
    photoZone?.addEventListener('dragover', e => { e.preventDefault(); photoZone.classList.add('drag-over'); });
    photoZone?.addEventListener('dragleave', () => photoZone.classList.remove('drag-over'));
    photoZone?.addEventListener('drop', e => {
      e.preventDefault();
      photoZone.classList.remove('drag-over');
      const file = e.dataTransfer?.files?.[0];
      if (file) handlePhoto(file);
    });
    photoInput?.addEventListener('change', e => {
      const file = e.target.files?.[0];
      if (file) handlePhoto(file);
    });

    // TTS button
    page.querySelector('#tts-btn')?.addEventListener('click', () => {
      if (ttsPlaying) { stopTTS(); updateTTSButton(); }
      else if (result) startTTS(result);
    });

    // Form submit
    page.querySelector('#soil-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      stopTTS();
      loading = true;
      result = null;
      apiKeyNeeded = false;
      render();

      try {
        result = await analyzeSoil({
          soilType: selectedSoilType,
          soilColor: page.querySelector('#soil-color')?.value || '',
          soilTexture: page.querySelector('#soil-texture')?.value || '',
          ph: phValue,
          region: page.querySelector('#soil-region').value,
          season: selectedSeason,
          water: selectedWater,
          irrigation: page.querySelector('#soil-irrigation')?.value || '',
          soilPhoto: photoBase64,
          lang: getCurrentLang()
        });
        if (!result) {
          apiKeyNeeded = true;
        }
      } catch (err) {
        result = null;
        apiKeyNeeded = true;
        console.error('Soil analysis error:', err);
      }

      loading = false;
      render();
    });
  }

  async function handlePhoto(file) {
    loading = true;
    render();
    try {
      photoBase64 = await compressImage(file, { maxWidth: 800, maxHeight: 800, quality: 0.75 });
      uploadedPhoto = file;
    } catch (e) {
      console.error(e);
      showToast(t('imageCompressionFailed') || 'Failed to process image', 'error');
    }
    loading = false;
    render();
  }

  function renderLoading() {
    return `
      <div class="loader-overlay">
        <div class="spinner animate-glow"></div>
        <p style="color:var(--text-secondary);margin-top:1rem">${t('analyzing')}</p>
        <p style="font-size:0.8rem;color:var(--text-muted)">${t('analyzingSoilParameters')}</p>
      </div>
    `;
  }

  function renderPlaceholder() {
    return `
      <div class="result-placeholder">
        <div style="font-size:3rem;margin-bottom:1rem">🌱</div>
        <p style="color:var(--text-muted)">${t('soilAnalysisPlaceholder')}</p>
        <div style="margin-top:1.5rem;padding:1rem;background:var(--surface);border-radius:0.75rem;font-size:0.82rem;color:var(--text-muted);line-height:1.8;text-align:left">
          <strong style="color:var(--text-secondary)">📋 ${t('howToFill') || 'Form bharne ka tarika'}:</strong><br>
          1. 🪨 ${t('selectSoilType') || 'Apni mitti ka prakar chunen'}<br>
          2. ⚗️ ${t('adjustPh') || 'pH slider kheenchein'}<br>
          3. 💧 ${t('selectWater') || 'Paani ki uplabdhata chunen'}<br>
          4. 📷 ${t('optionalPhoto') || 'Mitti ki photo upload karen (optional)'}<br>
          5. 🔍 ${t('clickAnalyze') || 'Button dabayein aur result paayein'}
        </div>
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
          ${isHi ? 'सटीक रियल-टाइम मृदा विश्लेषण प्राप्त करने के लिए सेटिंग्स में अपनी Google Gemini API Key दर्ज करें।' : 'To generate live real-time soil recommendations, please configure your Google Gemini API key in Settings.'}
        </p>
        <a href="#/settings" class="btn btn-primary btn-sm" style="display: inline-block">⚙️ ${isHi ? 'सेटिंग्स में जाएं' : 'Go to Settings'}</a>
      </div>
    `;
  }

  function renderSoilResult(r) {
    const healthClass = `health-${(r.soilHealth || 'good').toLowerCase()}`;
    const healthIcon = r.soilHealth === 'Excellent' ? '🌟' : r.soilHealth === 'Good' ? '✅' : r.soilHealth === 'Average' ? '⚠️' : '❌';
    return `
      <div class="animate-up">
        <div style="margin-bottom:1.25rem">
          <div class="soil-health-badge ${healthClass}">${healthIcon} ${r.soilHealth || t('good')}</div>
          <p style="font-size:0.875rem;color:var(--text-secondary);line-height:1.7;margin-top:0.75rem">${r.soilDescription || ''}</p>
        </div>

        ${r.nutrients ? `
          <h4 style="font-size:0.8rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-muted);margin-bottom:0.75rem">${t('nutrients')}</h4>
          <div class="nutrients-row">
            ${['N','P','K'].map(key => `
              <div class="nutrient-chip">
                <div class="n-label">${key === 'N' ? '🌿 N' : key === 'P' ? '🔵 P' : '🟡 K'}</div>
                <div class="n-val" style="background:${r.nutrients[key] === 'High' ? '#22c55e' : r.nutrients[key] === 'Medium' ? '#f59e0b' : '#ef4444'};color:white;padding:0.3rem 0.5rem;border-radius:0.35rem;font-weight:600">${r.nutrients[key]}</div>
              </div>`).join('')}
          </div>` : ''}

        <h4 style="font-size:0.85rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-muted);margin:1.25rem 0 0.75rem">${t('cropRecommendations')}</h4>
        ${(r.recommendations || []).map((crop, index) => `
          <div class="crop-rec-card">
            <div class="crop-rec-header">
              <span class="crop-rec-name">🌾 ${index + 1}. ${crop.crop}</span>
              <span class="crop-rec-score">${crop.suitability}% ${t('suitability')}</span>
            </div>
            <div class="progress-bar" style="margin-bottom:0.75rem">
              <div class="progress-fill" style="width:${crop.suitability}%"></div>
            </div>
            <div class="crop-rec-details">
              <span>💧 ${crop.waterNeeded}</span>
              <span>📅 ${crop.growthPeriod}</span>
              <span>📦 ${crop.expectedYield}</span>
            </div>
            ${crop.tips ? `<p class="crop-rec-tip">💡 ${crop.tips}</p>` : ''}
          </div>
        `).join('')}

        ${r.improvements?.length ? `
          <h4 style="font-size:0.8rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-muted);margin:1.25rem 0 0.5rem">${t('improvements')}</h4>
          <ul class="tips-list">
            ${r.improvements.map((imp) => `<li>✅ ${imp}</li>`).join('')}
          </ul>` : ''}
      </div>
    `;
  }

  render();
}
