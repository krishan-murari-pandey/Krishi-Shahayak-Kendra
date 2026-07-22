// ============================================================
// Client-Side Hash Router — Krishi Sahayak Kendra
// ============================================================

const routes = {};
let currentRoute = null;

export function registerRoute(path, handler) {
  routes[path] = handler;
}

export function navigate(path) {
  window.location.hash = path;
}

export function getCurrentPath() {
  return window.location.hash.replace('#', '') || '/';
}

function handleRoute() {
  const path = getCurrentPath();
  const basePath = path.split('?')[0];

  if (currentRoute === basePath) return;
  currentRoute = basePath;

  const handler = routes[basePath] || routes['/404'] || routes['/'];
  if (handler) {
    handler(getQueryParams());
  }
}

function getQueryParams() {
  const hash = window.location.hash;
  const qIdx = hash.indexOf('?');
  if (qIdx < 0) return {};
  const params = {};
  new URLSearchParams(hash.slice(qIdx + 1)).forEach((v, k) => params[k] = v);
  return params;
}

export function initRouter() {
  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}

export function rerenderCurrentRoute() {
  currentRoute = null;
  handleRoute();
}
