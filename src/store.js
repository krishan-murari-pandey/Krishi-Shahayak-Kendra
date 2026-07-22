// ============================================================
// Global Application Store — Krishi Sahayak Kendra
// ============================================================

const SERVER = '';  // Vite proxy routes /api to backend

const KEYS = {
  CURRENT_USER: 'ksk_current_user',
  LANGUAGE: 'ksk_language',
};

// ---- Session (localStorage) ----
export function getCurrentUser() {
  return JSON.parse(localStorage.getItem(KEYS.CURRENT_USER) || 'null');
}
export function setCurrentUser(user) {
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
  const res = await fetch(`${SERVER}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return res.json();
}

export async function apiLogin(email, password) {
  const res = await fetch(`${SERVER}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  return res.json();
}

// ============================================================
// Products API — MongoDB
// ============================================================
export async function apiFetchProducts(sellerId = null) {
  const url = sellerId
    ? `${SERVER}/api/products?sellerId=${encodeURIComponent(sellerId)}`
    : `${SERVER}/api/products`;
  const res = await fetch(url);
  const json = await res.json();
  return json.ok ? json.data : [];
}

export async function apiSaveProduct(product) {
  const res = await fetch(`${SERVER}/api/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(product)
  });
  return res.json();
}

export async function apiDeleteProduct(productId) {
  const res = await fetch(`${SERVER}/api/products/${productId}`, { method: 'DELETE' });
  return res.json();
}

// ============================================================
// Purchases API — MongoDB
// ============================================================
export async function apiBuyProduct(purchaseData) {
  const res = await fetch(`${SERVER}/api/purchases`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(purchaseData)
  });
  return res.json();
}

export async function apiFetchMyPurchases(buyerId) {
  const res = await fetch(`${SERVER}/api/purchases/buyer/${encodeURIComponent(buyerId)}`);
  const json = await res.json();
  return json.ok ? json.data : [];
}

export async function apiFetchSellerOrders(sellerId) {
  const res = await fetch(`${SERVER}/api/purchases/seller/${encodeURIComponent(sellerId)}`);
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
