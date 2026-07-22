// ============================================================
// Auth Page - Register and Login
// ============================================================
import { navigate } from '../router.js';
import { t } from '../i18n/index.js';
import { createAppShell } from '../components/AppShell.js';
import { apiRegister, apiLogin, setCurrentUser, getLanguage } from '../store.js';
import { showToast } from '../components/Toast.js';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
  'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
  'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan',
  'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu & Kashmir', 'Ladakh', 'Chandigarh', 'Puducherry'
];

export function renderAuthPage(params = {}) {
  const { main } = createAppShell({ pageClass: 'auth-page page-enter' });

  let activeTab = params.tab === 'register' ? 'register' : 'login';
  let selectedRole = 'seller';

  const page = document.createElement('div');
  page.className = 'auth-panel';
  main.appendChild(page);

  function render() {
    page.innerHTML = `
      <div class="auth-card animate-up">
        <div class="auth-logo">
          <div class="logo-emoji">KS</div>
          <h1>${activeTab === 'login' ? t('welcomeBack') : t('createAccount')}</h1>
          <p style="color:var(--text-muted);font-size:0.9rem;margin-top:0.25rem">${t('appName')}</p>
        </div>

        <div class="tabs auth-tabs">
          <button class="tab-btn ${activeTab === 'login' ? 'active' : ''}" id="tab-login">${t('login')}</button>
          <button class="tab-btn ${activeTab === 'register' ? 'active' : ''}" id="tab-register">${t('register')}</button>
        </div>

        <div style="animation: slideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;">
          ${activeTab === 'login' ? renderLoginForm() : renderRegisterForm()}
        </div>
      </div>
    `;

    page.querySelector('#tab-login').addEventListener('click', () => {
      activeTab = 'login';
      render();
    });

    page.querySelector('#tab-register').addEventListener('click', () => {
      activeTab = 'register';
      render();
    });

    if (activeTab === 'register') {
      page.querySelectorAll('.role-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedRole = btn.dataset.role;
          page.querySelectorAll('.role-btn').forEach((item) => item.classList.remove('active'));
          btn.classList.add('active');
        });
      });

      page.querySelector(`[data-role="${selectedRole}"]`)?.classList.add('active');
      page.querySelector('#register-form').addEventListener('submit', handleRegister);
    } else {
      page.querySelector('#login-form').addEventListener('submit', handleLogin);
    }
  }

  function renderLoginForm() {
    return `
      <form id="login-form" class="auth-form" novalidate>
        <div class="form-group">
          <label class="form-label" for="login-email">${t('email')}</label>
          <input class="form-input" type="email" id="login-email" placeholder="farmer@example.com" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="login-password">${t('password')}</label>
          <input class="form-input" type="password" id="login-password" placeholder="********" required />
        </div>
        <div id="login-error" class="form-error" style="display:none"></div>
        <button class="btn btn-primary w-full btn-lg" type="submit" id="login-btn">${t('loginBtn')}</button>
        <div class="divider">${t('or')}</div>
        <div class="auth-switch">${t('noAccount')} <button type="button" id="switch-register">${t('register')}</button></div>
      </form>
    `;
  }

  function renderRegisterForm() {
    const stateOptions = INDIAN_STATES.map((state) => `<option value="${state}">${state}</option>`).join('');
    return `
      <form id="register-form" class="auth-form" novalidate>
        <div class="form-group">
          <label class="form-label">${t('selectRole')}</label>
          <div class="role-grid">
            <button type="button" class="role-btn" data-role="seller">
              <span class="role-icon">F</span>${t('seller')}
            </button>
            <button type="button" class="role-btn" data-role="buyer">
              <span class="role-icon">B</span>${t('buyer')}
            </button>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="reg-name">${t('name')}</label>
          <input class="form-input" type="text" id="reg-name" placeholder="Ramesh Kumar" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="reg-email">${t('email')}</label>
          <input class="form-input" type="email" id="reg-email" placeholder="farmer@example.com" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="reg-password">${t('password')}</label>
          <input class="form-input" type="password" id="reg-password" placeholder="${t('minSixCharacters')}" required minlength="6" />
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="reg-mobile">${t('mobile')}</label>
            <input class="form-input" type="tel" id="reg-mobile" placeholder="+91 98765 43210" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-whatsapp">${t('whatsapp')}</label>
            <input class="form-input" type="tel" id="reg-whatsapp" placeholder="+91 98765 43210" />
          </div>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="reg-state">${t('state')}</label>
            <select class="form-select" id="reg-state">
              <option value="">${t('selectState')}</option>
              ${stateOptions}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="reg-district">${t('district')}</label>
            <input class="form-input" type="text" id="reg-district" placeholder="${t('districtExample')}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="reg-village">${t('village')}</label>
          <input class="form-input" type="text" id="reg-village" placeholder="${t('villageTownName')}" />
        </div>
        <div id="register-error" class="form-error" style="display:none"></div>
        <button class="btn btn-primary w-full btn-lg" type="submit" id="register-btn">${t('registerBtn')}</button>
        <div class="auth-switch">${t('haveAccount')} <button type="button" id="switch-login">${t('login')}</button></div>
      </form>
    `;
  }

  async function handleLogin(event) {
    event.preventDefault();
    const email = page.querySelector('#login-email').value.trim();
    const password = page.querySelector('#login-password').value;
    const errEl = page.querySelector('#login-error');
    const btn = page.querySelector('#login-btn');
    errEl.style.display = 'none';
    btn.textContent = t('loggingIn');
    btn.disabled = true;
    try {
      const res = await apiLogin(email, password);
      if (!res.ok) {
        errEl.textContent = res.error === 'invalid_credentials' ? t('invalidCreds') : (res.error || t('serverError'));
        errEl.style.display = 'block';
        btn.textContent = t('loginBtn');
        btn.disabled = false;
        return;
      }
      setCurrentUser(res.user);
      showToast(`${t('welcomeBack')}, ${res.user.name}!`, 'success');
      setTimeout(() => {
        if (!res.user.language) navigate('/language');
        else navigate(res.user.role === 'seller' ? '/seller' : '/buyer');
      }, 500);
    } catch {
      errEl.textContent = t('serverError') || 'Server error. Is the server running?';
      errEl.style.display = 'block';
      btn.textContent = t('loginBtn');
      btn.disabled = false;
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    const errEl = page.querySelector('#register-error');
    const btn = page.querySelector('#register-btn');
    const email = page.querySelector('#reg-email').value.trim();
    const name = page.querySelector('#reg-name').value.trim();
    const password = page.querySelector('#reg-password').value;
    const mobile = page.querySelector('#reg-mobile').value.trim();
    const whatsapp = page.querySelector('#reg-whatsapp').value.trim() || mobile;
    const state = page.querySelector('#reg-state').value;
    const district = page.querySelector('#reg-district').value.trim();
    const village = page.querySelector('#reg-village').value.trim();
    if (!name || !email || !password || !mobile) {
      errEl.textContent = t('pleaseFillRequiredFields');
      errEl.style.display = 'block';
      return;
    }
    errEl.style.display = 'none';
    btn.textContent = t('creatingAccount');
    btn.disabled = true;
    try {
      const res = await apiRegister({ name, email, password, mobile, whatsapp, state, district, village, role: selectedRole, language: getLanguage() || 'en' });
      if (!res.ok) {
        errEl.textContent = res.error === 'email_taken' ? t('emailExists') : (res.error || t('serverError'));
        errEl.style.display = 'block';
        btn.textContent = t('registerBtn');
        btn.disabled = false;
        return;
      }
      setCurrentUser(res.user);
      showToast(`${t('welcome')}, ${name}!`, 'success');
      setTimeout(() => navigate('/language'), 600);
    } catch {
      errEl.textContent = t('serverError') || 'Server error. Is the server running?';
      errEl.style.display = 'block';
      btn.textContent = t('registerBtn');
      btn.disabled = false;
    }
  }

  page.addEventListener('click', (event) => {
    if (event.target.id === 'switch-register') {
      activeTab = 'register';
      render();
    }

    if (event.target.id === 'switch-login') {
      activeTab = 'login';
      render();
    }
  });

  render();
}
