import { t } from '../i18n/index.js';
import { renderNavbar } from './Navbar.js';
import { renderFooter } from './Footer.js';

export function createAppShell({ pageClass = '', withFooter = true } = {}) {
  const app = document.getElementById('app');
  app.innerHTML = '';

  const skipLink = document.createElement('a');
  skipLink.href = '#main-content';
  skipLink.className = 'skip-link';
  skipLink.textContent = t('skipToContent');

  const main = document.createElement('main');
  main.id = 'main-content';
  main.className = pageClass;
  main.tabIndex = -1;

  app.appendChild(skipLink);
  app.appendChild(renderNavbar());
  app.appendChild(main);

  if (withFooter) {
    app.appendChild(renderFooter());
  }

  return { app, main };
}
