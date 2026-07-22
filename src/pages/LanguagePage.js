// ============================================================
// Language Selection Page
// ============================================================
import { navigate } from '../router.js';
import { t, LANGUAGES, setLocale } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { setLanguage, getCurrentUser } from '../store.js';
import { showToast } from '../components/Toast.js';

export function renderLanguagePage() {
  const user = getCurrentUser();
  if (!user) {
    navigate('/auth');
    return;
  }

  const app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(renderNavbar());

  let selected = user.language || 'en';

  const page = document.createElement('div');
  page.className = 'language-page page-enter';
  app.appendChild(page);

  function render() {
    page.innerHTML = `
      <div class="container language-page-container">
        <div class="card language-card animate-up">
          <span style="font-size:3rem;display:block;margin-bottom:1rem">${t('language')}</span>
          <h1>${t('chooseLanguage')}</h1>
          <p class="subtitle">${t('languageHint')}</p>
          <div class="language-grid">
          ${LANGUAGES.map((lang) => `
            <div class="language-page-option ${selected === lang.code ? 'selected' : ''}" data-lang="${lang.code}">
              <div class="language-page-flag">${lang.flag}</div>
              <span class="language-page-native">${lang.native}</span>
              <span class="language-page-english">${lang.name}</span>
            </div>
          `).join('')}
          </div>
          <button class="btn btn-primary btn-lg w-full" id="lang-continue">
            ${t('continueIn')} ${LANGUAGES.find((lang) => lang.code === selected)?.native || 'English'}
          </button>
        </div>
      </div>
    `;

    page.querySelectorAll('.language-page-option').forEach((option) => {
      option.addEventListener('click', () => {
        selected = option.dataset.lang;
        render();
      });
    });

    page.querySelector('#lang-continue').addEventListener('click', () => {
      setLanguage(selected);
      setLocale(selected);
      showToast(t('languageSetSuccessfully'), 'success');
      navigate(user.role === 'seller' ? '/seller' : '/buyer');
    });
  }

  render();
}
