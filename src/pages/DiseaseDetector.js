// ============================================================
// Disease Detector Page
// ============================================================
import { navigate } from '../router.js';
import { t, getCurrentLang } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { getCurrentUser } from '../store.js';
import { detectDisease } from '../api/gemini.js';
import { showToast } from '../components/Toast.js';
import { compressImage, validatePlantLeafStructure } from '../utils/image.js';

export function renderDiseaseDetectorPage() {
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

  let imageBase64 = null;
  let imageMime = 'image/jpeg';
  let isLeafValid = null;
  let result = null;
  let loading = false;
  let apiKeyNeeded = false;
  let cameraOpen = false;
  let cameraStream = null;

  function render() {
    page.innerHTML = `
      <div class="container">
        <div class="ai-page-header">
          <button class="btn btn-ghost btn-sm" id="back-btn">${t('back')}</button>
          <div class="ai-icon-big" style="background:rgba(239,68,68,0.1)">AI</div>
          <div class="page-title-block">
            <h1>${t('diseaseDetectorTitle')}</h1>
            <p>${t('diseaseDetectorPageDesc')}</p>
          </div>
        </div>

        <div class="ai-layout">
          <div class="ai-input-card">
            <h2>${t('uploadPhoto')}</h2>

            <div class="upload-zone" id="disease-upload-zone">
              ${imageBase64
                ? `<img src="${imageBase64}" class="upload-preview" style="max-height:220px;margin:0 auto;display:block" />
                   ${isLeafValid === false
                     ? `<div style="background:#fee2e2;color:#991b1b;border:1px solid #f87171;padding:0.4rem 0.75rem;border-radius:6px;font-size:0.8rem;margin-top:0.75rem;font-weight:600;text-align:center">❌ ${t('noPlantDetectedTitle') || 'Not a Leaf or Plant Image'}</div>`
                     : isLeafValid === true
                       ? `<div style="background:#dcfce7;color:#166534;border:1px solid #86efac;padding:0.4rem 0.75rem;border-radius:6px;font-size:0.8rem;margin-top:0.75rem;font-weight:600;text-align:center">🌿 Leaf / Crop Structure Verified</div>`
                       : ''
                   }`
                : `<div class="upload-icon" style="font-size:2rem">📷</div>
                   <p>${t('dragDrop')}</p>
                   <p style="font-size:0.8rem;color:var(--text-muted)">${t('uploadAffectedCropPhoto')}</p>`
              }
              <input type="file" id="disease-img-input" accept="image/*" capture="environment" style="display:none" />
            </div>

            <div style="display:flex;gap:0.75rem;margin-top:1rem">
              <button class="btn btn-ghost w-full" id="camera-btn">${t('takePhoto')}</button>
              <button class="btn btn-ghost w-full" id="upload-btn">${t('uploadPhoto')}</button>
            </div>

            <button class="btn btn-danger btn-lg w-full" style="margin-top:1rem" id="detect-btn" ${!imageBase64 || isLeafValid === false ? 'disabled' : ''}>
              ${isLeafValid === false ? '⚠️ ' + (t('noPlantDetectedTitle') || 'Invalid Image (Not a Leaf)') : t('analyzeDisease')}
            </button>

            ${imageBase64 ? `
              <button class="btn btn-ghost btn-sm w-full" style="margin-top:0.5rem" id="clear-btn">
                ${t('clearImage')}
              </button>
            ` : ''}
          </div>

          <div class="ai-result-card">
            <h2>${t('diseaseResult')}</h2>
            ${loading ? renderLoading() : result ? renderDiseaseResult(result) : apiKeyNeeded ? renderApiKeyNotice() : renderPlaceholder()}
          </div>
        </div>
      </div>

      ${cameraOpen ? renderCameraModal() : ''}
    `;

    page.querySelector('#back-btn').addEventListener('click', () => navigate('/seller'));

    const zone = page.querySelector('#disease-upload-zone');
    const input = page.querySelector('#disease-img-input');

    zone?.addEventListener('click', () => {
      if (!imageBase64) input?.click();
    });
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

    page.querySelector('#upload-btn')?.addEventListener('click', () => input?.click());
    page.querySelector('#clear-btn')?.addEventListener('click', () => {
      imageBase64 = null;
      isLeafValid = null;
      result = null;
      apiKeyNeeded = false;
      render();
    });

    page.querySelector('#detect-btn')?.addEventListener('click', async () => {
      if (!imageBase64 || isLeafValid === false) return;
      loading = true;
      result = null;
      apiKeyNeeded = false;
      render();

      const base64 = imageBase64.split(',')[1];
      const res = await detectDisease(base64, imageMime, getCurrentLang(), { isPlant: true });
      loading = false;
      if (!res || res?.apiKeyNeeded) {
        apiKeyNeeded = true;
        result = null;
      } else {
        result = res;
      }
      render();
    });

    page.querySelector('#camera-btn')?.addEventListener('click', openCamera);

    if (cameraOpen) {
      page.querySelector('#close-camera')?.addEventListener('click', closeCamera);
      page.querySelector('#capture-btn')?.addEventListener('click', capturePhoto);
    }
  }

  function renderLoading() {
    return `
      <div class="loader-overlay">
        <div class="spinner animate-glow"></div>
        <p style="color:var(--text-secondary)">${t('analyzing')}</p>
        <p style="font-size:0.8rem;color:var(--text-muted)">${t('aiScanningDiseases')}</p>
      </div>
    `;
  }

  function renderPlaceholder() {
    return `
      <div class="result-placeholder">
        <div class="ph-icon">AI</div>
        <p>${t('diseaseDetectorPlaceholder')}</p>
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
          ${isHi ? 'सटीक रियल-टाइम फसल रोग निदान प्राप्त करने के लिए सेटिंग्स में अपनी Google Gemini API Key दर्ज करें।' : 'To generate live real-time disease diagnosis, please configure your Google Gemini API key in Settings.'}
        </p>
        <a href="#/settings" class="btn btn-primary btn-sm" style="display: inline-block">⚙️ ${isHi ? 'सेटिंग्स में जाएं' : 'Go to Settings'}</a>
      </div>
    `;
  }

  function renderDiseaseResult(r) {
    if (r.isPlant === false) {
      return `
        <div class="animate-up">
          <div class="disease-banner" style="background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.35);color:#d97706">
            <span class="d-icon" style="background:#f59e0b;color:#fff">⚠️</span>
            <div>
              <h3 style="color:#d97706;margin:0 0 0.25rem 0">${t('noPlantDetectedTitle') || 'No Plant or Leaf Structure Detected'}</h3>
              <p style="margin:0;font-size:0.9rem;color:var(--text-secondary);line-height:1.4">
                ${r.description || t('noPlantDetectedDesc') || 'The uploaded photo does not appear to contain a crop plant or leaf structure. Please upload a clear photo of an agricultural plant, leaf, or farm produce.'}
              </p>
            </div>
          </div>

          <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:1.25rem;margin-top:1.25rem">
            <h4 style="font-size:0.85rem;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-muted);margin:0 0 0.75rem 0">
              📷 ${t('photoGuidelines') || 'Photo Guidelines'}
            </h4>
            <ul style="margin:0;padding-left:1.2rem;font-size:0.875rem;color:var(--text-secondary);line-height:1.7">
              <li>${t('photoGuideline1') || 'Upload a clear, focused photo of a crop plant or leaf.'}</li>
              <li>${t('photoGuideline2') || 'Ensure the leaf or affected plant part is clearly visible.'}</li>
              <li>${t('photoGuideline3') || 'Avoid photos of non-agricultural objects, people, artwork, or animals.'}</li>
            </ul>
          </div>
        </div>
      `;
    }

    const sev = (r.severity || 'none').toLowerCase();
    const urg = (r.urgency || 'none').toLowerCase();
    const isHealthy = r.healthy === true || sev === 'none';
    const isHi = getCurrentLang() === 'hi';
    return `
      <div class="animate-up">
        <div class="disease-banner ${isHealthy ? 'healthy' : 'infected'}">
          <span class="d-icon">${isHealthy ? 'OK' : '!'}</span>
          <div>
            <h3>${isHealthy ? t('healthyCrop') : (r.disease || t('diseaseDetected'))}</h3>
            <p>${r.cropDetected ? `${t('cropDetected')}: ${r.cropDetected}` : ''}</p>
          </div>
        </div>

        ${!isHealthy ? `
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:1rem">
            <span class="severity-badge severity-${sev}">${r.severityLabel || r.severity}</span>
            <span class="badge badge-blue">${r.affectedPartLabel || r.affectedPart || '—'}</span>
            <span class="urgency-${urg}">${r.urgencyLabel || r.urgency}</span>
          </div>

          <div class="result-row">
            <span class="row-label">${t('confidence')}</span>
            <span class="row-val">
              <div style="display:flex;align-items:center;gap:0.5rem">
                <div class="progress-bar" style="width:80px"><div class="progress-fill" style="width:${r.confidence || 0}%"></div></div>
                ${r.confidence || 0}%
              </div>
            </span>
          </div>

          ${r.description ? `<p style="font-size:0.875rem;color:var(--text-secondary);line-height:1.6;margin:0.75rem 0">${r.description}</p>` : ''}

          <h4 style="font-size:0.8rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-muted);margin:1rem 0 0.6rem">${t('treatment')}</h4>
          <ol class="treatment-steps">
            ${(r.treatment || []).map((step, index) => `<li><span class="step-num">${index + 1}</span>${step}</li>`).join('')}
          </ol>

          <h4 style="font-size:0.8rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-muted);margin:1rem 0 0.5rem">${t('prevention')}</h4>
          <ul class="prevention-list">
            ${(r.prevention || []).map((item) => `<li>${item}</li>`).join('')}
          </ul>
        ` : `<p style="color:var(--green-400);margin-top:0.5rem;font-size:0.9rem">${t('healthyCropMonitoring')}</p>`}
      </div>
    `;
  }

  function renderCameraModal() {
    return `
      <div class="camera-modal-overlay" id="camera-overlay">
        <div class="camera-modal animate-up">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem">
            <h3>${t('takePhoto')}</h3>
            <button class="btn btn-ghost btn-sm" id="close-camera">${t('close')}</button>
          </div>
          <video id="camera-video" class="camera-preview" autoplay playsinline style="max-height:320px"></video>
          <canvas id="camera-canvas" style="display:none"></canvas>
          <div class="camera-controls">
            <button class="btn btn-primary btn-lg" id="capture-btn">${t('capturePhoto')}</button>
          </div>
        </div>
      </div>
    `;
  }

  async function openCamera() {
    cameraOpen = true;
    render();
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      const video = page.querySelector('#camera-video');
      if (video) {
        video.srcObject = cameraStream;
      }
    } catch {
      showToast(t('cameraAccessDenied'), 'error');
      cameraOpen = false;
      render();
    }
  }

  function closeCamera() {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      cameraStream = null;
    }
    cameraOpen = false;
    render();
  }

  async function capturePhoto() {
    const video = page.querySelector('#camera-video');
    const canvas = page.querySelector('#camera-canvas');
    if (!video || !canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    imageBase64 = canvas.toDataURL('image/jpeg');
    imageMime = 'image/jpeg';
    closeCamera();

    apiKeyNeeded = false;
    loading = true;
    render();

    const check = await validatePlantLeafStructure(imageBase64);
    isLeafValid = check.isPlant;

    if (!check.isPlant) {
      result = {
        isPlant: false,
        healthy: false,
        cropDetected: '',
        disease: t('noPlantDetectedTitle') || 'No Plant or Leaf Structure Detected',
        severity: 'None',
        affectedPart: '—',
        confidence: 0,
        description: t('noPlantDetectedDesc') || 'The uploaded photo does not appear to contain a crop plant or leaf structure. Please upload a clear photo of an agricultural plant, leaf, or farm produce.',
        treatment: [],
        prevention: [
          t('photoGuideline1') || 'Upload a clear, focused photo of a crop plant or leaf.',
          t('photoGuideline2') || 'Ensure the leaf or affected plant part is clearly visible.',
          t('photoGuideline3') || 'Avoid photos of non-agricultural objects, people, artwork, or animals.'
        ],
        urgency: 'None'
      };
      showToast('⚠️ अमान्य तस्वीर: यह पौधा या पत्ती नहीं है (Not a leaf photo)', 'error');
    } else {
      result = null;
      showToast('🌿 पत्ती/पौधा पहचाना गया (Leaf verified)', 'success');
    }

    loading = false;
    render();
  }

  async function processImage(file) {
    imageMime = 'image/jpeg';
    loading = true;
    result = null;
    apiKeyNeeded = false;
    isLeafValid = null;
    render();

    try {
      imageBase64 = await compressImage(file, { maxWidth: 800, maxHeight: 800, quality: 0.75 });
      const check = await validatePlantLeafStructure(imageBase64);
      isLeafValid = check.isPlant;

      if (!check.isPlant) {
        result = {
          isPlant: false,
          healthy: false,
          cropDetected: '',
          disease: t('noPlantDetectedTitle') || 'No Plant or Leaf Structure Detected',
          severity: 'None',
          affectedPart: '—',
          confidence: 0,
          description: t('noPlantDetectedDesc') || 'The uploaded photo does not appear to contain a crop plant or leaf structure. Please upload a clear photo of an agricultural plant, leaf, or farm produce.',
          treatment: [],
          prevention: [
            t('photoGuideline1') || 'Upload a clear, focused photo of a crop plant or leaf.',
            t('photoGuideline2') || 'Ensure the leaf or affected plant part is clearly visible.',
            t('photoGuideline3') || 'Avoid photos of non-agricultural objects, people, artwork, or animals.'
          ],
          urgency: 'None'
        };
        showToast('⚠️ अमान्य तस्वीर: यह पौधा या पत्ती नहीं है (Not a leaf photo)', 'error');
      } else {
        result = null;
        showToast('🌿 पत्ती/पौधा पहचाना गया (Leaf verified)', 'success');
      }
    } catch (e) {
      console.error(e);
      showToast(t('imageCompressionFailed') || 'Failed to process image', 'error');
    }
    loading = false;
    render();
  }

  render();
}
