// ============================================================
// Navbar Component
// ============================================================
import { navigate } from '../router.js';
import { getCurrentUser, logout } from '../store.js';
import { t, LANGUAGES, getCurrentLang } from '../i18n/index.js';
import { showToast } from './Toast.js';
import { createLanguageSelector } from './LanguageSelector.js';
import { icon } from './icons.js';

let dropdownOpen = false;
let mobileMenuOpen = false;
let globalClickHandler = null;
let globalKeyHandler = null;

const NAV_LINKS = [
  { id: 'nav-link-home', labelKey: 'home', href: '#/', icon: 'home', matchRoutes: ['#/', '#/seller', '#/admin'] },
  {
    id: 'nav-link-services',
    labelKey: 'services',
    href: '#/services',
    icon: 'grid',
    matchRoutes: ['#/services', '#/price-predictor', '#/soil-analysis', '#/disease-detector', '#/iot', '#/iot-dashboard', '#/voice', '#/voice-assistant']
  },
  { id: 'nav-link-market', labelKey: 'marketplace', href: '#/buyer', icon: 'store', matchRoutes: ['#/buyer', '#/seller-profile', '#/add-product'] },
  { id: 'nav-link-schemes', labelKey: 'schemes', href: '#/schemes', icon: 'landmark', matchRoutes: ['#/schemes', '#/gov-schemes'] },
  { id: 'nav-link-knowledge', labelKey: 'knowledge', href: '#/knowledge', icon: 'book-open', matchRoutes: ['#/knowledge'] },
  { id: 'nav-link-weather', labelKey: 'weather', href: '#/weather', icon: 'cloud-sun', matchRoutes: ['#/weather'] },
];

export function renderNavbar() {
  dropdownOpen = false;
  mobileMenuOpen = false;

  const user = getCurrentUser();
  const nav = document.createElement('nav');
  nav.className = 'navbar';
  nav.setAttribute('aria-label', t('mainNavigation'));
  nav.innerHTML = `
    <div class="container navbar-container">
      <a class="navbar-brand" href="#/" id="nav-brand">
        <span class="brand-icon">${icon('sprout', 20)}</span>
        <div class="brand-text">
          <div class="brand-title">${t('appName')}</div>
          <div class="brand-sub">${t('brandSubtitle')}</div>
        </div>
      </a>

      <div class="navbar-links" role="menubar">
        ${renderNavLinks()}
      </div>

      <div class="navbar-actions">
        ${user ? renderUserMenu(user) : renderGuestMenu()}
        <button class="navbar-mobile-toggle" id="nav-mobile-toggle" type="button" aria-expanded="false" aria-controls="nav-mobile-drawer" aria-label="${t('openMenu')}">
          ${icon('menu', 20)}
        </button>
      </div>
    </div>

    <div class="navbar-mobile-backdrop" id="nav-mobile-backdrop" hidden></div>
    <aside class="navbar-mobile-drawer" id="nav-mobile-drawer" aria-hidden="true">
      <div class="navbar-mobile-header">
        <div>
          <strong>${t('appName')}</strong>
          <p>${t('footerTagline')}</p>
        </div>
        <button class="navbar-mobile-close" id="nav-mobile-close" type="button" aria-label="${t('closeMenu')}">
          ${icon('x', 18)}
        </button>
      </div>
      <div class="navbar-mobile-links">
        ${renderNavLinks('mobile')}
      </div>
      <div class="navbar-mobile-footer">
        ${user ? renderMobileUserActions(user) : renderMobileGuestActions()}
      </div>
    </aside>
  `;

  highlightActiveLinks(nav);
  wireCommonEvents(nav, user);
  wireDropdownEvents(nav, user);
  wireMobileMenu(nav);

  return nav;
}

function renderNavLinks(kind = 'desktop') {
  return NAV_LINKS.map((link) => `
    <a href="${link.href}" class="nav-link ${kind === 'mobile' ? 'nav-link-mobile' : ''}" id="${kind === 'mobile' ? `${link.id}-mobile` : link.id}">
      <span class="nav-link-icon">${icon(link.icon, 16)}</span>
      <span class="nav-link-label">${t(link.labelKey)}</span>
    </a>
  `).join('');
}

function wireCommonEvents(nav, user) {
  nav.querySelector('#nav-brand')?.addEventListener('click', (event) => {
    event.preventDefault();
    if (user) {
      navigate(user.role === 'admin' ? '/admin' : user.role === 'seller' ? '/seller' : '/buyer');
    } else {
      navigate('/');
    }
  });

  const guestLangSelector = nav.querySelector('#nav-lang-selector-container');
  if (guestLangSelector) {
    guestLangSelector.appendChild(createLanguageSelector({ compact: true }));
  }

  const mobileLangSelector = nav.querySelector('#nav-mobile-lang-selector');
  if (mobileLangSelector) {
    mobileLangSelector.appendChild(createLanguageSelector({ compact: false }));
  }

  nav.querySelectorAll('.nav-link-mobile').forEach((link) => {
    link.addEventListener('click', () => closeMobileMenu());
  });

  const themeToggles = nav.querySelectorAll('[data-theme-toggle]');
  themeToggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const isNight = document.body.classList.toggle('night-mode');
      document.documentElement.classList.toggle('night-mode', isNight);
      localStorage.setItem('ksk_theme', isNight ? 'night' : 'day');
      syncThemeIcons(nav, isNight);
      window.dispatchEvent(new CustomEvent('themeChange', { detail: { theme: isNight ? 'night' : 'day' } }));
    });
  });
}

function wireDropdownEvents(nav, user) {
  if (!user) {
    nav.querySelector('#nav-login')?.addEventListener('click', () => navigate('/auth'));
    nav.querySelector('#nav-register')?.addEventListener('click', () => navigate('/auth?tab=register'));
    nav.querySelector('#nav-mobile-login')?.addEventListener('click', () => {
      closeMobileMenu();
      navigate('/auth');
    });
    nav.querySelector('#nav-mobile-register')?.addEventListener('click', () => {
      closeMobileMenu();
      navigate('/auth?tab=register');
    });
    return;
  }

  const avatar = nav.querySelector('#nav-avatar');
  const dropdown = nav.querySelector('#nav-dropdown');

  const closeDropdown = () => {
    dropdownOpen = false;
    if (dropdown) dropdown.style.display = 'none';
    avatar?.setAttribute('aria-expanded', 'false');
  };

  avatar?.addEventListener('click', (event) => {
    event.stopPropagation();
    dropdownOpen = !dropdownOpen;
    if (dropdown) dropdown.style.display = dropdownOpen ? 'block' : 'none';
    avatar.setAttribute('aria-expanded', dropdownOpen ? 'true' : 'false');
  });

  if (globalClickHandler) document.removeEventListener('click', globalClickHandler);
  globalClickHandler = (event) => {
    if (nav.isConnected && !nav.querySelector('.navbar-menu')?.contains(event.target)) {
      closeDropdown();
    }
  };
  document.addEventListener('click', globalClickHandler);

  if (globalKeyHandler) document.removeEventListener('keydown', globalKeyHandler);
  globalKeyHandler = (event) => {
    if (event.key === 'Escape') {
      closeDropdown();
      closeMobileMenu();
    }
  };
  document.addEventListener('keydown', globalKeyHandler);

  nav.querySelector('#nav-settings')?.addEventListener('click', () => { closeDropdown(); navigate('/settings'); });
  nav.querySelector('#nav-lang')?.addEventListener('click', () => { closeDropdown(); navigate('/language'); });
  nav.querySelector('#nav-iot')?.addEventListener('click', () => { closeDropdown(); navigate('/iot'); });
  nav.querySelector('#nav-ai-query')?.addEventListener('click', () => { closeDropdown(); navigate('/services'); });
  nav.querySelector('#nav-dashboard')?.addEventListener('click', () => {
    closeDropdown();
    navigate(user.role === 'admin' ? '/admin' : user.role === 'seller' ? '/seller' : '/buyer');
  });
  nav.querySelector('#nav-logout')?.addEventListener('click', () => {
    closeDropdown();
    logout();
    showToast(t('loggedOutSuccessfully'), 'success');
    navigate('/');
  });

  nav.querySelector('#nav-mobile-dashboard')?.addEventListener('click', () => {
    closeMobileMenu();
    navigate(user.role === 'admin' ? '/admin' : user.role === 'seller' ? '/seller' : '/buyer');
  });
  nav.querySelector('#nav-mobile-iot')?.addEventListener('click', () => {
    closeMobileMenu();
    navigate('/iot');
  });
  nav.querySelector('#nav-mobile-settings')?.addEventListener('click', () => {
    closeMobileMenu();
    navigate('/settings');
  });
  nav.querySelector('#nav-mobile-language')?.addEventListener('click', () => {
    closeMobileMenu();
    navigate('/language');
  });
  nav.querySelector('#nav-mobile-logout')?.addEventListener('click', () => {
    closeMobileMenu();
    logout();
    showToast(t('loggedOutSuccessfully'), 'success');
    navigate('/');
  });
}

function wireMobileMenu(nav) {
  const drawer = nav.querySelector('#nav-mobile-drawer');
  const backdrop = nav.querySelector('#nav-mobile-backdrop');
  const toggle = nav.querySelector('#nav-mobile-toggle');

  const open = () => {
    mobileMenuOpen = true;
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    backdrop.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    document.body.classList.add('body-lock');
  };

  const close = () => {
    mobileMenuOpen = false;
    drawer?.classList.remove('open');
    drawer?.setAttribute('aria-hidden', 'true');
    if (backdrop) backdrop.hidden = true;
    toggle?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('body-lock');
  };

  nav.querySelector('#nav-mobile-toggle')?.addEventListener('click', () => {
    if (mobileMenuOpen) close();
    else open();
  });
  nav.querySelector('#nav-mobile-close')?.addEventListener('click', close);
  backdrop?.addEventListener('click', close);

  closeMobileMenu = close;
}

let closeMobileMenu = () => {};

function highlightActiveLinks(nav) {
  const hash = (window.location.hash || '#/').split('?')[0];
  NAV_LINKS.forEach((linkDef) => {
    const isMatch = linkDef.matchRoutes.some((route) => {
      if (route === '#/') return hash === '#/' || hash === '';
      return hash === route || hash.startsWith(`${route}/`);
    });
    nav.querySelector(`#${linkDef.id}`)?.classList.toggle('active', isMatch);
    nav.querySelector(`#${linkDef.id}-mobile`)?.classList.toggle('active', isMatch);
  });
}

function renderUserMenu(user) {
  const initials = user.name
    ? user.name.split(' ').map((word) => word[0]).join('').substring(0, 2).toUpperCase()
    : '?';
  const langInfo = LANGUAGES.find((lang) => lang.code === (user.language || 'en'));
  const themeIcon = getThemeIcon();
  const isHi = getCurrentLang() === 'hi';
  const roleLabel = user.role === 'admin'
    ? (isHi ? 'प्रशासक' : 'ADMIN')
    : user.role === 'seller'
      ? t('seller')
      : t('buyer');

  return `
    <div class="navbar-user">
      <button class="btn-theme-toggle" type="button" data-theme-toggle title="${t('toggleTheme')}" aria-label="${t('toggleTheme')}">${themeIcon}</button>
      <div class="user-info">
        <div class="user-name">${user.name || t('user')}</div>
        <div class="user-role">${roleLabel}</div>
      </div>
      <div class="navbar-menu">
        <button class="navbar-avatar" id="nav-avatar" title="${t('menu')}" aria-haspopup="true" aria-expanded="false" type="button">${initials}</button>
        <div class="navbar-dropdown" id="nav-dropdown" style="display:none;">
          <button class="dropdown-item" id="nav-dashboard" type="button">${icon('layout-dashboard', 16)}<span>${t('dashboard')}</span></button>
          <button class="dropdown-item" id="nav-iot" type="button">${icon('cpu', 16)}<span>${isHi ? 'स्मार्ट IoT निगरानी' : 'Smart IoT Monitor'}</span></button>
          <button class="dropdown-item" id="nav-ai-query" type="button">${icon('grid', 16)}<span>${t('services')}</span></button>
          <button class="dropdown-item" id="nav-lang" type="button">${icon('globe', 16)}<span>${langInfo?.flag || ''} ${t('language')} (${langInfo?.native || 'English'})</span></button>
          <button class="dropdown-item" id="nav-settings" type="button">${icon('settings', 16)}<span>${t('settings')}</span></button>
          <div class="dropdown-divider"></div>
          <button class="dropdown-item danger" id="nav-logout" type="button">${icon('log-out', 16)}<span>${t('logout')}</span></button>
        </div>
      </div>
    </div>
  `;
}

function renderGuestMenu() {
  const themeIcon = getThemeIcon();
  return `
    <div id="nav-lang-selector-container"></div>
    <button class="btn-theme-toggle" type="button" data-theme-toggle title="${t('toggleTheme')}" aria-label="${t('toggleTheme')}">${themeIcon}</button>
    <button class="btn btn-ghost btn-sm navbar-auth-btn" id="nav-login">${t('login')}</button>
    <button class="btn btn-primary btn-sm navbar-auth-btn" id="nav-register">${t('register')}</button>
  `;
}

function renderMobileUserActions(user) {
  const isHi = getCurrentLang() === 'hi';
  return `
    <div class="navbar-mobile-user-card">
      <strong>${user.name || t('user')}</strong>
      <span>${user.role === 'admin' ? 'ADMIN' : user.role === 'seller' ? t('seller') : t('buyer')}</span>
    </div>
    <div class="navbar-mobile-tools">
      <div id="nav-mobile-lang-selector"></div>
      <button class="btn-theme-toggle btn-theme-toggle-block" type="button" data-theme-toggle>${getThemeIcon()} ${t('toggleTheme')}</button>
    </div>
    <button class="dropdown-item" id="nav-mobile-dashboard" type="button">${icon('layout-dashboard', 16)}<span>${t('dashboard')}</span></button>
    <button class="dropdown-item" id="nav-mobile-iot" type="button">${icon('cpu', 16)}<span>${isHi ? 'स्मार्ट IoT निगरानी' : 'Smart IoT Monitor'}</span></button>
    <button class="dropdown-item" id="nav-mobile-language" type="button">${icon('globe', 16)}<span>${t('language')}</span></button>
    <button class="dropdown-item" id="nav-mobile-settings" type="button">${icon('settings', 16)}<span>${t('settings')}</span></button>
    <button class="dropdown-item danger" id="nav-mobile-logout" type="button">${icon('log-out', 16)}<span>${t('logout')}</span></button>
  `;
}

function renderMobileGuestActions() {
  return `
    <div class="navbar-mobile-tools">
      <div id="nav-mobile-lang-selector"></div>
      <button class="btn-theme-toggle btn-theme-toggle-block" type="button" data-theme-toggle>${getThemeIcon()} ${t('toggleTheme')}</button>
    </div>
    <button class="btn btn-ghost w-full" id="nav-mobile-login" type="button">${t('login')}</button>
    <button class="btn btn-primary w-full" id="nav-mobile-register" type="button">${t('register')}</button>
  `;
}

function getThemeIcon() {
  return (localStorage.getItem('ksk_theme') || 'day') === 'night' ? '☀️' : '🌙';
}

function syncThemeIcons(nav, isNight) {
  nav.querySelectorAll('[data-theme-toggle]').forEach((toggle) => {
    const iconStr = isNight ? '☀️' : '🌙';
    const label = toggle.classList.contains('btn-theme-toggle-block')
      ? `${iconStr} ${t('toggleTheme')}`
      : iconStr;
    toggle.textContent = label;
  });
}
