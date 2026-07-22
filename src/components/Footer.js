import { navigate } from '../router.js';
import { t } from '../i18n/index.js';

const FOOTER_LINKS = [
  { labelKey: 'home', route: '/' },
  { labelKey: 'marketplace', route: '/buyer' },
  { labelKey: 'schemes', route: '/schemes' },
  { labelKey: 'settings', route: '/settings' },
];

export function renderFooter() {
  const footer = document.createElement('footer');
  footer.className = 'site-footer';

  footer.innerHTML = `
    <div class="container site-footer-inner">
      <div class="site-footer-brand">
        <div class="site-footer-mark">KS</div>
        <div>
          <strong>${t('appName')}</strong>
          <p>${t('footerTagline')}</p>
        </div>
      </div>
      <nav class="site-footer-nav" aria-label="${t('footerNavigation')}">
        ${FOOTER_LINKS.map((link) => `
          <button type="button" class="site-footer-link" data-route="${link.route}">
            ${t(link.labelKey)}
          </button>
        `).join('')}
      </nav>
      <div class="site-footer-meta">
        <span>${t('footerBuiltWith')}</span>
        <span>${t('footerSupportLine')}</span>
      </div>
    </div>
  `;

  footer.querySelectorAll('.site-footer-link').forEach((link) => {
    link.addEventListener('click', () => navigate(link.dataset.route));
  });

  return footer;
}
