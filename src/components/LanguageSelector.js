// ============================================================
// Language Selector Component
// ============================================================
import { LANGUAGES, getCurrentLang, setLocale, t } from '../i18n/index.js';
import { setLanguage } from '../store.js';
import { showToast } from './Toast.js';

let isOpen = false;

export function createLanguageSelector(options = {}) {
  const {
    compact = false,
    onSelect = null,
    placement = 'bottom-right'
  } = options;

  const currentLang = getCurrentLang();
  const currentLangObj = LANGUAGES.find((lang) => lang.code === currentLang);

  const selectorContainer = document.createElement('div');
  selectorContainer.className = `language-selector ${compact ? 'compact' : 'full'} placement-${placement}`;
  selectorContainer.id = 'language-selector';

  selectorContainer.innerHTML = `
    <div class="language-selector-trigger" id="lang-trigger">
      <span class="lang-flag">${currentLangObj?.flag || 'EN'}</span>
      ${!compact ? `<span class="lang-name">${currentLangObj?.native || 'English'}</span>` : ''}
      <span class="lang-arrow">&#9662;</span>
    </div>
    <div class="language-selector-dropdown" id="lang-dropdown" style="display: none;">
      <div class="lang-dropdown-search">
        <input
          type="text"
          placeholder="${t('searchLanguage')}"
          id="lang-search"
          class="lang-search-input"
        />
      </div>
      <div class="lang-dropdown-list" id="lang-list">
        ${LANGUAGES.map((lang) => `
          <div
            class="lang-option ${lang.code === currentLang ? 'active' : ''}"
            data-lang="${lang.code}"
            title="${lang.fullName}"
          >
            <span class="lang-option-flag">${lang.flag}</span>
            <div class="lang-option-info">
              <div class="lang-option-name">${lang.native}</div>
              <div class="lang-option-en">${lang.name}</div>
            </div>
            ${lang.code === currentLang ? '<span class="lang-option-check">&#10003;</span>' : ''}
          </div>
        `).join('')}
      </div>
    </div>
  `;

  setupLanguageSelectorEvents(selectorContainer, onSelect);
  return selectorContainer;
}

function setupLanguageSelectorEvents(container, onSelectCallback) {
  const trigger = container.querySelector('#lang-trigger');
  const dropdown = container.querySelector('#lang-dropdown');
  const options = container.querySelectorAll('.lang-option');
  const searchInput = container.querySelector('#lang-search');

  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    isOpen = !isOpen;
    dropdown.style.display = isOpen ? 'block' : 'none';
    if (isOpen && searchInput) {
      searchInput.focus();
    }
  });

  document.addEventListener('click', () => {
    if (!isOpen) return;
    isOpen = false;
    dropdown.style.display = 'none';
  }, { once: false });

  if (searchInput) {
    searchInput.addEventListener('input', (event) => {
      const query = event.target.value.toLowerCase().trim();
      options.forEach((option) => {
        const langName = option.textContent.toLowerCase();
        const langCode = option.dataset.lang.toLowerCase();
        option.style.display = langName.includes(query) || langCode.includes(query) ? 'flex' : 'none';
      });
    });
  }

  options.forEach((option) => {
    option.addEventListener('click', async (event) => {
      event.stopPropagation();
      await selectLanguage(option.dataset.lang, container, onSelectCallback);
    });
  });
}

async function selectLanguage(langCode, container, onSelectCallback) {
  try {
    setLocale(langCode);
    setLanguage(langCode);
    localStorage.setItem('krishi_language', langCode);
    updateSelectorUI(container);

    isOpen = false;
    const dropdown = container.querySelector('#lang-dropdown');
    if (dropdown) dropdown.style.display = 'none';

    const langObj = LANGUAGES.find((lang) => lang.code === langCode);
    showToast(t('languageChangedTo', { language: langObj?.native || langCode }), 'success');

    if (typeof onSelectCallback === 'function') {
      onSelectCallback(langCode);
    }

    window.dispatchEvent(new CustomEvent('languageChanged', { detail: { language: langCode } }));
  } catch (error) {
    console.error('[lang-selector] Error selecting language:', error);
    showToast(t('failedToChangeLanguage'), 'error');
  }
}

function updateSelectorUI(container) {
  const currentLang = getCurrentLang();
  const currentLangObj = LANGUAGES.find((lang) => lang.code === currentLang);
  const trigger = container.querySelector('#lang-trigger');
  const options = container.querySelectorAll('.lang-option');

  if (trigger) {
    trigger.innerHTML = `
      <span class="lang-flag">${currentLangObj?.flag || 'EN'}</span>
      <span class="lang-name">${currentLangObj?.native || 'English'}</span>
      <span class="lang-arrow">&#9662;</span>
    `;
  }

  options.forEach((option) => {
    const active = option.dataset.lang === currentLang;
    option.classList.toggle('active', active);
    const check = option.querySelector('.lang-option-check');

    if (active && !check) {
      const newCheck = document.createElement('span');
      newCheck.className = 'lang-option-check';
      newCheck.textContent = '✓';
      option.appendChild(newCheck);
    }

    if (!active && check) {
      check.remove();
    }
  });
}

export function getLanguageSelector() {
  return document.getElementById('language-selector');
}

export function toggleLanguageSelector(show) {
  const selector = document.getElementById('language-selector');
  if (selector) {
    selector.style.display = show ? 'block' : 'none';
  }
}

export function renderLanguageSelector(parentElement, options = {}) {
  if (!parentElement) return null;

  const existing = parentElement.querySelector('#language-selector');
  if (existing) {
    existing.remove();
  }

  const selector = createLanguageSelector(options);
  parentElement.appendChild(selector);
  return selector;
}
