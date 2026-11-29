// ============================================================
// Settings Page
// ============================================================
import { navigate } from '../router.js';
import { t, getCurrentLang } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { getCurrentUser } from '../store.js';
import { showToast } from '../components/Toast.js';

function formatLocation(loc) {
  if (!loc) return '—';
  return String(loc).replace(/\b\w/g, (char) => char.toUpperCase());
}

export function renderSettingsPage() {
  const user = getCurrentUser();
  if (!user) {
    navigate('/auth');
    return;
  }

  const isHi = getCurrentLang() === 'hi';
  const rawLocation = [user.village, user.district, user.state].filter(Boolean).join(', ');
  const formattedLocation = formatLocation(rawLocation);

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
          <div class="result-row"><span class="row-label">${t('location')}</span><span class="row-val">${formattedLocation}</span></div>
        </div>

        <div class="card" style="margin-bottom:1.25rem">
          <h3 style="margin-bottom:1rem">${t('language')}</h3>
          <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:1rem">${t('changeAppLanguage')}</p>
          <button class="btn btn-outline w-full" id="change-lang-btn">${t('changeLanguage')}</button>
        </div>

        <div class="card" style="margin-bottom:1.25rem">
          <h3 style="margin-bottom:0.5rem">🌾 ${isHi ? 'कृषि सलाह एवं सहायता' : 'Quick Krishi Tips & Support'}</h3>
          <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:1rem">
            ${isHi ? 'मौसम अनुसार त्वरित कृषि परामर्श एवं सरकारी किसान हेल्पलाइन नंबर।' : 'Essential seasonal agricultural advisories and verified farmer helpline numbers.'}
          </p>
          <div style="display:flex;flex-direction:column;gap:0.75rem;font-size:0.875rem;color:var(--text-secondary)">
            <div style="background:var(--bg-card);padding:0.75rem 1rem;border-radius:8px;border:1px solid var(--border)">
              <strong>📞 ${isHi ? 'किसान कॉल सेंटर (टोल-फ्री):' : 'Kisan Call Center (Toll-Free):'}</strong>
              <span style="color:var(--green-500);font-weight:600;margin-left:0.35rem">1800-180-1551</span>
              <div style="font-size:0.78rem;color:var(--text-muted);margin-top:0.25rem">${isHi ? 'सुबह 6:00 से रात 10:00 तक सभी 22 भारतीय भाषाओं में उपलब्ध' : 'Available 6:00 AM – 10:00 PM in 22 Indian languages'}</div>
            </div>
            <div style="background:var(--bg-card);padding:0.75rem 1rem;border-radius:8px;border:1px solid var(--border)">
              <strong>🌱 ${isHi ? 'वर्तमान मौसमी सलाह:' : 'Current Seasonal Tip:'}</strong>
              <div style="font-size:0.82rem;margin-top:0.25rem;line-height:1.45">
                ${isHi ? 'रबी फसलों (गेहूं, सरसों) में पहली सिंचाई के समय संतुलित यूरिया और जिंक का प्रयोग करें। कीटों के शुरुआती लक्षण दिखने पर तुरंत जैविक नीम तेल का छिड़काव करें।' : 'For Rabi crops (wheat, mustard), apply balanced nitrogen and zinc during initial crown-root irrigation. Monitor leaf undersides regularly for early aphid activity.'}
              </div>
            </div>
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

  page.querySelector('#clear-data-btn').addEventListener('click', () => {
    if (confirm(t('confirmClearAllData'))) {
      localStorage.clear();
      showToast(t('dataCleared'), 'info');
      navigate('/');
    }
  });

  app.appendChild(page);
}

