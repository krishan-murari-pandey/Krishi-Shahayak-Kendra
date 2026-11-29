// ============================================================
// Settings Page
// ============================================================
import { navigate } from '../router.js';
import { t } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { getCurrentUser, getAuthHeaders, getApiBaseUrl } from '../store.js';
import { showToast } from '../components/Toast.js';

export function renderSettingsPage() {
  const user = getCurrentUser();
  if (!user) {
    navigate('/auth');
    return;
  }

  const app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(renderNavbar());

  const page = document.createElement('div');
  page.className = 'settings-page page-enter';
  page.innerHTML = `
    <div class="container">
      <div class="ai-page-header">
        <button class="btn btn-ghost btn-sm" id="back-btn">${t('back')}</button>
        <div class="page-title-block">
          <h1>${t('settingsTitle')}</h1>
          <p>${t('settingsPageDesc')}</p>
        </div>
      </div>

      <div class="settings-card">
        <div class="card" style="margin-bottom:1.25rem">
          <h3 style="margin-bottom:1rem">${t('profile')}</h3>
          <div class="result-row"><span class="row-label">${t('name')}</span><span class="row-val">${user.name}</span></div>
          <div class="result-row"><span class="row-label">${t('email')}</span><span class="row-val">${user.email}</span></div>
          <div class="result-row"><span class="row-label">${t('role')}</span><span class="row-val">${user.role === 'seller' ? t('seller') : t('buyer')}</span></div>
          <div class="result-row"><span class="row-label">${t('mobile')}</span><span class="row-val">${user.mobile || '—'}</span></div>
          <div class="result-row"><span class="row-label">${t('location')}</span><span class="row-val">${[user.village, user.district, user.state].filter(Boolean).join(', ') || '—'}</span></div>
        </div>

        <div class="card" style="margin-bottom:1.25rem">
          <h3 style="margin-bottom:1rem">${t('language')}</h3>
          <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:1rem">${t('changeAppLanguage')}</p>
          <button class="btn btn-outline w-full" id="change-lang-btn">${t('changeLanguage')}</button>
        </div>

        <div class="card" style="margin-bottom:1.25rem">
          <h3 style="margin-bottom:0.5rem">🔑 AI Advisory API Key</h3>
          <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:1rem">
            Add your personal Google Gemini API key to enable live crop disease analysis, voice assistant, and AI market advisory without quotas.
          </p>
          <div id="gemini-key-status-badge" style="font-size:0.85rem;margin-bottom:0.75rem;padding:0.4rem 0.75rem;border-radius:6px;background:var(--bg-card);display:inline-block">
            Checking status...
          </div>
          <div style="display:flex;gap:0.5rem">
            <input type="password" id="gemini-key-input" class="input" placeholder="AIzaSy... or AQ..." style="flex:1" />
            <button class="btn btn-primary" id="save-gemini-key-btn">Save Key</button>
          </div>
        </div>

        <div class="card" style="border-color:rgba(239,68,68,0.3)">
          <h3 style="margin-bottom:1rem;color:var(--red-400)">${t('dangerZone')}</h3>
          <button class="btn btn-danger w-full" id="clear-data-btn">${t('clearAllMyData')}</button>
        </div>
      </div>
    </div>
  `;

  page.querySelector('#back-btn').addEventListener('click', () => {
    navigate(user.role === 'seller' ? '/seller' : '/buyer');
  });

  page.querySelector('#change-lang-btn').addEventListener('click', () => navigate('/language'));

  // Gemini API key status and save handlers
  const statusBadge = page.querySelector('#gemini-key-status-badge');
  const keyInput = page.querySelector('#gemini-key-input');
  const saveKeyBtn = page.querySelector('#save-gemini-key-btn');

  async function checkKeyStatus() {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/settings/gemini-key-status`, { headers: getAuthHeaders() });
      const json = await res.json();
      if (json.hasStoredKey) {
        statusBadge.textContent = '🟢 User API Key Active (Encrypted)';
        statusBadge.style.color = 'var(--green-500)';
      } else if (json.usingServerKey) {
        statusBadge.textContent = '🟢 Live Gemini Key Configured & Active';
        statusBadge.style.color = 'var(--green-500)';
      } else {
        statusBadge.textContent = '🔴 No API Key Configured (Live API Key Required)';
        statusBadge.style.color = 'var(--red-400)';
      }
    } catch {
      statusBadge.textContent = '⚠️ Could not verify key status';
    }
  }
  checkKeyStatus();

  saveKeyBtn?.addEventListener('click', async () => {
    const key = keyInput.value.trim();
    if ((!key.startsWith('AIza') && !key.startsWith('AQ.')) || key.length < 25) {
      showToast('Please enter a valid Google Gemini API Key (starts with AIza or AQ...)', 'error');
      return;
    }
    try {
      saveKeyBtn.disabled = true;
      saveKeyBtn.textContent = 'Saving...';
      const res = await fetch(`${getApiBaseUrl()}/api/settings/gemini-key`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ apiKey: key })
      });
      const json = await res.json();
      if (json.ok || json.saved) {
        showToast('Gemini API key encrypted and saved securely!', 'success');
        keyInput.value = '';
        checkKeyStatus();
      } else {
        showToast(json.message || 'Failed to save key', 'error');
      }
    } catch (err) {
      showToast('Network error saving API key', 'error');
    } finally {
      saveKeyBtn.disabled = false;
      saveKeyBtn.textContent = 'Save Key';
    }
  });

  page.querySelector('#clear-data-btn').addEventListener('click', () => {
    if (confirm(t('confirmClearAllData'))) {
      localStorage.clear();
      showToast(t('dataCleared'), 'info');
      navigate('/');
    }
  });

  app.appendChild(page);
}

