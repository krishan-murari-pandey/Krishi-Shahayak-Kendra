// ============================================================
// Settings Page
// ============================================================
import { navigate } from '../router.js';
import { t } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { getCurrentUser, getAuthHeaders } from '../store.js';
import { showToast } from '../components/Toast.js';

async function fetchKeyStatus(userId) {
  try {
    const res = await fetch(`/api/settings/gemini-key-status?userId=${encodeURIComponent(userId)}`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function saveGeminiKey(userId, apiKey) {
  try {
    const res = await fetch('/api/settings/gemini-key', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ userId, apiKey })
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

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
          <h3 style="margin-bottom:0.5rem">${t('apiKeyLabel')}</h3>
          <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:1rem">${t('apiKeyStoredSecurely')}</p>
          <div style="display:flex;gap:0.75rem">
            <input class="form-input" type="password" id="api-key-input" placeholder="AIza..." value="" style="flex:1" />
            <button class="btn btn-gold" id="save-key-btn">${t('saveKey')}</button>
          </div>
          <div id="key-status" style="font-size:0.82rem;margin-top:0.5rem;display:none;color:var(--green-400)"></div>
        </div>

        <div class="card" style="margin-bottom:1.25rem">
          <h3 style="margin-bottom:1rem">${t('language')}</h3>
          <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:1rem">${t('changeAppLanguage')}</p>
          <button class="btn btn-outline w-full" id="change-lang-btn">${t('changeLanguage')}</button>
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

  const statusNode = page.querySelector('#key-status');

  const showStatus = (message, isError = false) => {
    statusNode.textContent = message;
    statusNode.style.display = 'block';
    statusNode.style.color = isError ? 'var(--red-400)' : 'var(--green-400)';
  };

  page.querySelector('#save-key-btn').addEventListener('click', async () => {
    const input = page.querySelector('#api-key-input');
    const key = input.value.trim();

    if (!key) {
      showStatus(t('enterGeminiKeyFirst'), true);
      return;
    }

    const button = page.querySelector('#save-key-btn');
    button.disabled = true;
    button.textContent = t('loading');

    const result = await saveGeminiKey(user.email, key);
    button.disabled = false;
    button.textContent = t('saveKey');

    if (result?.ok) {
      input.value = '';
      showStatus(t('keySavedSecurelyOnBackend'));
      showToast(t('keySaved'), 'success');
      return;
    }

    showStatus(t('couldNotSaveKey'), true);
    showToast(t('error'), 'error');
  });

  fetchKeyStatus(user.email).then((status) => {
    if (!status?.ok) return;
    if (status.hasStoredKey) {
      showStatus(t('usingStoredBackendKey'));
      return;
    }
    if (status.usingServerKey) {
      showStatus(t('usingServerGeminiKey'));
    }
  });

  page.querySelector('#change-lang-btn').addEventListener('click', () => navigate('/language'));

  page.querySelector('#clear-data-btn').addEventListener('click', () => {
    if (confirm(t('confirmClearAllData'))) {
      localStorage.clear();
      showToast(t('dataCleared'), 'info');
      navigate('/');
    }
  });

  app.appendChild(page);
}
