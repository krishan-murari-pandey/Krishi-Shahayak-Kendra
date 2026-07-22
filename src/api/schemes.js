// ============================================================
// Schemes API — Krishi Sahayak Kendra
// ============================================================

const SERVER = '';

export async function fetchSchemes(state = '', category = '') {
  try {
    const params = new URLSearchParams();
    if (state) params.set('state', state);
    if (category) params.set('category', category);
    const res = await fetch(`${SERVER}/api/schemes?${params}`);
    if (!res.ok) throw new Error('fetch_failed');
    const json = await res.json();
    if (json.success) return json.data;
  } catch {
    // fall through to static import
  }

  // Fallback: return empty, components handle it
  return [];
}

export async function markSchemeApplied(schemeId) {
  try {
    const stored = JSON.parse(localStorage.getItem('ksk_applied_schemes') || '[]');
    if (!stored.includes(schemeId)) {
      stored.push(schemeId);
      localStorage.setItem('ksk_applied_schemes', JSON.stringify(stored));
    }
  } catch {
    // ignore
  }
}

export function getAppliedSchemes() {
  try {
    return JSON.parse(localStorage.getItem('ksk_applied_schemes') || '[]');
  } catch {
    return [];
  }
}
