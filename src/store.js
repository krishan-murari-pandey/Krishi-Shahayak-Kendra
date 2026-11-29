// ============================================================
// Global Application Store — Krishi Sahayak Kendra
// ============================================================

export function getApiBaseUrl() {
  if (typeof window !== 'undefined' && window.location.hostname === 'localhost' && window.location.port === '5173') {
    return 'http://localhost:8787';
  }
  return '';
}

const SERVER = getApiBaseUrl();

const KEYS = {
  CURRENT_USER: 'ksk_current_user',
  LANGUAGE: 'ksk_language',
  AUTH_TOKEN: 'ksk_auth_token'
};

// ---- Session (localStorage) ----
export function getCurrentUser() {
  return JSON.parse(localStorage.getItem(KEYS.CURRENT_USER) || 'null');
}

export function getAuthToken() {
  const user = getCurrentUser();
  return user?.token || localStorage.getItem(KEYS.AUTH_TOKEN) || '';
}

export function getAuthHeaders() {
  const token = getAuthToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export function setCurrentUser(user) {
  if (!user) {
    localStorage.removeItem(KEYS.CURRENT_USER);
    localStorage.removeItem(KEYS.AUTH_TOKEN);
    return;
  }
  if (user.token) {
    localStorage.setItem(KEYS.AUTH_TOKEN, user.token);
  }
  localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
}

export function updateCurrentUser(updates) {
  const user = getCurrentUser();
  if (!user) return;
  const updated = { ...user, ...updates };
  setCurrentUser(updated);
}

export function logout() {
  localStorage.removeItem(KEYS.CURRENT_USER);
  localStorage.removeItem(KEYS.AUTH_TOKEN);
}

// ---- Language ----
export function getLanguage() {
  const user = getCurrentUser();
  return user?.language || localStorage.getItem(KEYS.LANGUAGE) || 'en';
}

export function setLanguage(lang) {
  localStorage.setItem(KEYS.LANGUAGE, lang);
  updateCurrentUser({ language: lang });
}

// ============================================================
// Auth API — MongoDB
// ============================================================
export async function apiRegister(data) {
  const res = await fetch(`${SERVER}/api/auth/v2/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const json = await res.json();
  if (json.success && json.user) {
    const userWithToken = { ...json.user, token: json.token };
    setCurrentUser(userWithToken);
  }
  return json;
}

export async function apiLogin(email, password) {
  const res = await fetch(`${SERVER}/api/auth/v2/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const json = await res.json();
  if (json.success && json.user) {
    const userWithToken = { ...json.user, token: json.token };
    setCurrentUser(userWithToken);
  }
  return json;
}

// ============================================================
// Products API — MongoDB
// ============================================================
export async function apiFetchProducts(sellerId = null) {
  const url = sellerId
    ? `${SERVER}/api/products?sellerId=${encodeURIComponent(sellerId)}`
    : `${SERVER}/api/products`;
  const res = await fetch(url, { headers: getAuthHeaders() });
  const json = await res.json();
  return json.ok ? json.data : [];
}

export async function apiSaveProduct(productOrProducts) {
  const res = await fetch(`${SERVER}/api/products`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(productOrProducts)
  });
  return res.json();
}

export async function apiDeleteProduct(productId) {
  const res = await fetch(`${SERVER}/api/products/${productId}`, {
    method: 'DELETE',
    headers: getAuthHeaders()
  });
  return res.json();
}

// ============================================================
// Purchases API — MongoDB
// ============================================================
export async function apiBuyProduct(purchaseData) {
  const res = await fetch(`${SERVER}/api/purchases`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(purchaseData)
  });
  return res.json();
}

export async function apiFetchMyPurchases(buyerId) {
  const res = await fetch(`${SERVER}/api/purchases/buyer/${encodeURIComponent(buyerId)}`, {
    headers: getAuthHeaders()
  });
  const json = await res.json();
  return json.ok ? json.data : [];
}

export async function apiFetchSellerOrders(sellerId) {
  const res = await fetch(`${SERVER}/api/purchases/seller/${encodeURIComponent(sellerId)}`, {
    headers: getAuthHeaders()
  });
  const json = await res.json();
  return json.ok ? json.data : [];
}

// ---- Legacy: kept so existing code doesn't break during transition ----
export function getProducts() { return []; }
export function saveProduct() {}
export function getSellerProducts() { return []; }
export function deleteProduct() {}
export function seedDemoData() {}
export function getUsers() { return []; }
export function findUser() { return null; }
export function findUserByEmail() { return null; }
export function saveUser() {}
