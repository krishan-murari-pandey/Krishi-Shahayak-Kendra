// ============================================================
// Navbar Component
// ============================================================
import { navigate } from '../router.js';
import { getCurrentUser, logout } from '../store.js';
import { t, LANGUAGES } from '../i18n/index.js';
import { showToast } from './Toast.js';
import { createLanguageSelector } from './LanguageSelector.js';
import { icon } from './icons.js';

let dropdownOpen = false;
let mobileMenuOpen = false;

const NAV_LINKS = [
  { id: 'nav-link-home', labelKey: 'home', href: '#/' },
  { id: 'nav-link-services', labelKey: 'services', href: '#/services' },
  { id: 'nav-link-market', labelKey: 'marketplace', href: '#/buyer' },
  { id: 'nav-link-schemes', labelKey: 'schemes', href: '#/schemes' },
  { id: 'nav-link-knowledge', labelKey: 'knowledge', href: '#/knowledge' },
  { id: 'nav-link-weather', labelKey: 'weather', href: '#/weather' },
];

export function renderNavbar() {
  const user = getCurrentUser();
  const nav = document.createElement('nav');
  nav.className = 'navbar';
  nav.setAttribute('aria-label', t('mainNavigation'));
  nav.innerHTML = `
    <div class="container navbar-container">
      <a class="navbar-brand" href="#/" id="nav-brand">
        <span class="brand-icon">KS</span>
        <div class="brand-text">
          <div>${t('appName')}</div>
          <div class="brand-sub">${t('brandSubtitle')}</div>
        </div>
      </a>

      <div class="navbar-links">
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
      ${t(link.labelKey)}
    </a>
  `).join('');
}

function wireCommonEvents(nav, user) {
  nav.querySelector('#nav-brand').addEventListener('click', (event) => {
    event.preventDefault();
    if (user) {
      navigate(user.role === 'seller' ? '/seller' : '/buyer');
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
    link.addEventListener('click', closeMobileMenu);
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

  avatar?.addEventListener('click', (event) => {
    event.stopPropagation();
    dropdownOpen = !dropdownOpen;
    dropdown.style.display = dropdownOpen ? 'block' : 'none';
  });

  document.addEventListener('click', () => {
    dropdownOpen = false;
    if (dropdown) dropdown.style.display = 'none';
  }, { once: false });

  nav.querySelector('#nav-settings')?.addEventListener('click', () => navigate('/settings'));
  nav.querySelector('#nav-lang')?.addEventListener('click', () => navigate('/language'));
  nav.querySelector('#nav-ai-query')?.addEventListener('click', () => navigate('/price-predictor'));
  nav.querySelector('#nav-dashboard')?.addEventListener('click', () => {
    navigate(user.role === 'seller' ? '/seller' : '/buyer');
  });
  nav.querySelector('#nav-logout')?.addEventListener('click', () => {
    logout();
    showToast(t('loggedOutSuccessfully'), 'success');
    navigate('/');
  });

  nav.querySelector('#nav-mobile-dashboard')?.addEventListener('click', () => {
    closeMobileMenu();
    navigate(user.role === 'seller' ? '/seller' : '/buyer');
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
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    backdrop.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('body-lock');
  };

  nav.querySelector('#nav-mobile-toggle')?.addEventListener('click', () => {
    if (mobileMenuOpen) close();
    else open();
  });
  nav.querySelector('#nav-mobile-close')?.addEventListener('click', close);
  backdrop?.addEventListener('click', close);

  window.addEventListener('hashchange', close, { once: false });

  closeMobileMenu = close;
}

let closeMobileMenu = () => {};

function highlightActiveLinks(nav) {
  const hash = (window.location.hash || '#/').split('?')[0];
  nav.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.remove('active');
    const href = (link.getAttribute('href') || '').split('?')[0];
    if (!href) return;
    if (href === '#/' && hash === '#/') {
      link.classList.add('active');
    } else if (href !== '#/' && (hash === href || hash.startsWith(href + '/'))) {
      link.classList.add('active');
    }
  });
}

function renderUserMenu(user) {
  const initials = user.name
    ? user.name.split(' ').map((word) => word[0]).join('').substring(0, 2).toUpperCase()
    : '?';
  const langInfo = LANGUAGES.find((lang) => lang.code === (user.language || 'en'));
  const themeIcon = getThemeIcon();

  return `
    <div class="navbar-user" style="display:flex;align-items:center;gap:1rem;flex-shrink:0">
      <button class="btn-theme-toggle" type="button" data-theme-toggle title="${t('toggleTheme')}">${themeIcon}</button>
      <div class="user-info" style="white-space:nowrap;line-height:1.25;text-align:right">
        <div class="user-name" style="white-space:nowrap">${user.name || t('user')}</div>
        <div class="user-role" style="white-space:nowrap">${user.role === 'seller' ? t('seller') : t('buyer')}</div>
      </div>
      <div class="navbar-menu">
        <button class="navbar-avatar" id="nav-avatar" title="${t('menu')}" type="button">${initials}</button>
        <div class="navbar-dropdown" id="nav-dropdown" style="display:none;">
          <button class="dropdown-item" id="nav-dashboard"><span>${t('dashboard')}</span></button>
          <button class="dropdown-item" id="nav-ai-query"><span>${t('aiAssistantTitle')}</span></button>
          <button class="dropdown-item" id="nav-lang"><span>${langInfo?.flag || ''}</span> ${t('language')} - ${langInfo?.native || 'English'}</button>
          <button class="dropdown-item" id="nav-settings"><span>${t('settings')}</span></button>
          <div class="dropdown-divider"></div>
          <button class="dropdown-item danger" id="nav-logout"><span>${t('logout')}</span></button>
        </div>
      </div>
    </div>
  `;
}

function renderGuestMenu() {
  const themeIcon = getThemeIcon();
  return `
    <div id="nav-lang-selector-container"></div>
    <button class="btn-theme-toggle" type="button" data-theme-toggle title="${t('toggleTheme')}">${themeIcon}</button>
    <button class="btn btn-ghost btn-sm navbar-auth-btn" id="nav-login">${t('login')}</button>
    <button class="btn btn-primary btn-sm navbar-auth-btn" id="nav-register">${t('register')}</button>
  `;
}

function renderMobileUserActions(user) {
  return `
    <div class="navbar-mobile-user-card">
      <strong>${user.name || t('user')}</strong>
      <span>${user.role === 'seller' ? t('seller') : t('buyer')}</span>
    </div>
    <div class="navbar-mobile-tools">
      <div id="nav-mobile-lang-selector"></div>
      <button class="btn-theme-toggle btn-theme-toggle-block" type="button" data-theme-toggle>${getThemeIcon()} ${t('toggleTheme')}</button>
    </div>
    <button class="dropdown-item" id="nav-mobile-dashboard" type="button">${t('dashboard')}</button>
    <button class="dropdown-item" id="nav-mobile-language" type="button">${t('language')}</button>
    <button class="dropdown-item" id="nav-mobile-settings" type="button">${t('settings')}</button>
    <button class="dropdown-item danger" id="nav-mobile-logout" type="button">${t('logout')}</button>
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
