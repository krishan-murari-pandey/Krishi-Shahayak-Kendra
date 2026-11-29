// ============================================================
// Gemini API Integration (Backend Proxy) - Krishi Sahayak Kendra
// ============================================================

import { getCurrentUser, getAuthHeaders, getApiBaseUrl } from '../store.js';
import { translateBatch, translateText } from './translator.js';

const MARKET_CACHE_KEY = 'ksk_market_snapshot_v1';
const MARKET_CACHE_TTL_MS = 10 * 60 * 1000;

function getUserId() {
  const user = getCurrentUser();
  return user?.email || '';
}

function normalizeTrend(trend) {
  const safe = String(trend || '').toLowerCase().trim();
  if (safe === 'rising' || safe === 'falling' || safe === 'stable') return safe;
  return 'stable';
}

function normalizeMarketSnapshot(snapshot, lang, region = 'India') {
  if (!snapshot || typeof snapshot !== 'object') return null;

  const items = Array.isArray(snapshot.items)
    ? snapshot.items
      .slice(0, 3)
      .map(item => {
        const price = Number(item?.pricePerQuintal ?? item?.price ?? item?.rate);
        return {
          crop: String(item?.crop || item?.name || '').trim(),
          pricePerQuintal: Number.isFinite(price) ? Math.round(price) : null,
          trend: normalizeTrend(item?.trend)
        };
      })
      .filter(item => item.crop && Number.isFinite(item.pricePerQuintal))
    : [];

  if (!items.length) return null;

  const updatedAt = !Number.isNaN(Date.parse(snapshot.updatedAt))
    ? new Date(snapshot.updatedAt).toISOString()
    : new Date().toISOString();

  const highlights = Array.isArray(snapshot.highlights)
    ? snapshot.highlights.map(h => String(h).trim()).filter(Boolean).slice(0, 2)
    : [];

  return {
    title: String(snapshot.title || 'Daily Market Snapshot').trim(),
    marketRegion: String(snapshot.marketRegion || region).trim(),
    updatedAt,
    summary: String(snapshot.summary || '').trim(),
    items,
    highlights,
    sourceNote: String(snapshot.sourceNote || '').trim(),
    lang
  };
}

function getCachedMarketSnapshot(lang) {
  try {
    const raw = localStorage.getItem(MARKET_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.lang !== lang || !parsed.savedAt || !parsed.data) return null;
    const age = Date.now() - parsed.savedAt;
    if (age > MARKET_CACHE_TTL_MS) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function cacheMarketSnapshot(lang, data) {
  try {
    localStorage.setItem(MARKET_CACHE_KEY, JSON.stringify({
      lang,
      savedAt: Date.now(),
      data
    }));
  } catch {
    // ignore cache write errors
  }
}

async function postBackend(path, body) {
  const url = `${getApiBaseUrl()}${path}`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      if (res.status === 422 || res.status === 401) {
        const json = await res.json().catch(() => null);
        if (json?.error?.code === 'api_key_required' || String(json?.error || '').includes('API key') || String(json?.message || '').includes('API key')) {
          return { apiKeyNeeded: true };
        }
      }
      return null;
    }
    const json = await res.json();
    return json?.ok ? json.data : null;
  } catch {
    return null;
  }
}

async function localizeDiseaseResult(result, lang) {
  const safeLang = String(lang || 'en').toLowerCase().trim().split('-')[0] || 'en';
  const normalized = {
    ...result,
    severityLabel: result?.severityLabel || result?.severity || 'None',
    urgencyLabel: result?.urgencyLabel || result?.urgency || 'None',
    affectedPartLabel: result?.affectedPartLabel || result?.affectedPart || '—'
  };

  if (normalized.localizedLang === safeLang) {
    return normalized;
  }

  if (safeLang === 'en') {
    return { ...normalized, localizedLang: 'en' };
  }

  const [cropDetected, disease, description, severityLabel, urgencyLabel, affectedPartLabel] = await Promise.all([
    normalized.cropDetected ? translateText(normalized.cropDetected, safeLang) : Promise.resolve(normalized.cropDetected || ''),
    normalized.disease ? translateText(normalized.disease, safeLang) : Promise.resolve(normalized.disease || ''),
    normalized.description ? translateText(normalized.description, safeLang) : Promise.resolve(normalized.description || ''),
    normalized.severityLabel ? translateText(normalized.severityLabel, safeLang) : Promise.resolve(normalized.severityLabel || ''),
    normalized.urgencyLabel ? translateText(normalized.urgencyLabel, safeLang) : Promise.resolve(normalized.urgencyLabel || ''),
    normalized.affectedPartLabel ? translateText(normalized.affectedPartLabel, safeLang) : Promise.resolve(normalized.affectedPartLabel || '')
  ]);

  const treatment = Array.isArray(normalized.treatment) && normalized.treatment.length
    ? await translateBatch(normalized.treatment, safeLang)
    : [];
  const prevention = Array.isArray(normalized.prevention) && normalized.prevention.length
    ? await translateBatch(normalized.prevention, safeLang)
    : [];

  return {
    ...normalized,
    localizedLang: safeLang,
    cropDetected: cropDetected || normalized.cropDetected,
    disease: disease || normalized.disease,
    description: description || normalized.description,
    severityLabel: severityLabel || normalized.severityLabel,
    urgencyLabel: urgencyLabel || normalized.urgencyLabel,
    affectedPartLabel: affectedPartLabel || normalized.affectedPartLabel,
    treatment: treatment.length ? treatment : normalized.treatment,
    prevention: prevention.length ? prevention : normalized.prevention
  };
}

async function localizeSoilResult(result, lang) {
  const safeLang = String(lang || 'en').toLowerCase().trim().split('-')[0] || 'en';
  const normalized = {
    ...result,
    soilHealth: result?.soilHealth || 'Good',
    soilDescription: result?.soilDescription || ''
  };

  if (normalized.localizedLang === safeLang) {
    return normalized;
  }

  if (safeLang === 'en') {
    return { ...normalized, localizedLang: 'en' };
  }

  const [soilHealth, soilDescription] = await Promise.all([
    normalized.soilHealth ? translateText(normalized.soilHealth, safeLang) : Promise.resolve(normalized.soilHealth || ''),
    normalized.soilDescription ? translateText(normalized.soilDescription, safeLang) : Promise.resolve(normalized.soilDescription || '')
  ]);

  const recommendations = Array.isArray(normalized.recommendations) && normalized.recommendations.length
    ? await Promise.all(normalized.recommendations.map(async (rec) => ({
        ...rec,
        crop: rec.crop ? await translateText(rec.crop, safeLang) : rec.crop,
        waterNeeded: rec.waterNeeded ? await translateText(rec.waterNeeded, safeLang) : rec.waterNeeded,
        growthPeriod: rec.growthPeriod ? await translateText(rec.growthPeriod, safeLang) : rec.growthPeriod,
        expectedYield: rec.expectedYield ? await translateText(rec.expectedYield, safeLang) : rec.expectedYield,
        tips: rec.tips ? await translateText(rec.tips, safeLang) : rec.tips
      })))
    : [];

  const improvements = Array.isArray(normalized.improvements) && normalized.improvements.length
    ? await translateBatch(normalized.improvements, safeLang)
    : [];

  return {
    ...normalized,
    localizedLang: safeLang,
    soilHealth: soilHealth || normalized.soilHealth,
    soilDescription: soilDescription || normalized.soilDescription,
    recommendations: recommendations.length ? recommendations : normalized.recommendations,
    improvements: improvements.length ? improvements : normalized.improvements
  };
}

export async function predictPrice({ cropName, location, moisture, size, quantity, season, lang }) {
  const data = await postBackend('/api/predict', {
    task: 'price',
    lang,
    userId: getUserId(),
    payload: { cropName, location, moisture, size, quantity, season }
  });

  return data;
}

export async function predictPriceFromImage(imageBase64, mimeType, lang) {
  const data = await postBackend('/api/predict', {
    task: 'price_image',
    lang,
    userId: getUserId(),
    payload: { imageBase64, mimeType }
  });

  return data;
}

export async function analyzeSoil({ soilType, soilColor, soilTexture, ph, region, season, water, irrigation, soilPhoto, lang }) {
  const data = await postBackend('/api/predict', {
    task: 'soil',
    lang,
    userId: getUserId(),
    payload: { soilType, soilColor, soilTexture, ph, region, season, water, irrigation, soilPhoto }
  });

  if (data) return localizeSoilResult(data, lang);
  return null;
}

export async function detectDisease(imageBase64, mimeType, lang, plantCheck) {
  if (plantCheck && plantCheck.isPlant === false) {
    return {
      isPlant: false,
      healthy: false,
      cropDetected: '',
      disease: 'Not a Plant or Leaf',
      severity: 'None',
      affectedPart: '—',
      confidence: 0,
      description: 'The uploaded image does not appear to contain a crop plant or leaf structure. Please upload a clear photo of an agricultural plant, leaf, or farm produce to detect diseases.',
      treatment: [],
      prevention: [
        'Upload a clear, focused photo of a crop plant or leaf.',
        'Ensure the leaf or affected plant part is clearly visible.',
        'Avoid photos of non-agricultural objects, people, artwork, or animals.'
      ],
      urgency: 'None'
    };
  }

  const data = await postBackend('/api/predict', {
    task: 'disease',
    lang,
    userId: getUserId(),
    payload: { imageBase64, mimeType, isPlant: plantCheck?.isPlant ?? true }
  });

  if (data) return localizeDiseaseResult(data, lang);
  return null;
}

export async function getProductPriceAdvisory({ productName, location, unit, enteredPrice }) {
  return postBackend('/api/product-price-advisory', {
    productName,
    location,
    unit,
    enteredPrice,
    userId: getUserId()
  });
}

export async function getMarketSnapshot({ lang = 'en', region = 'India', forceRefresh = false } = {}) {
  if (!forceRefresh) {
    const cached = getCachedMarketSnapshot(lang);
    if (cached) return cached;
  }

  const data = await postBackend('/api/market-snapshot', {
    lang,
    region,
    userId: getUserId()
  });

  const normalized = normalizeMarketSnapshot(data, lang, region);
  if (normalized) {
    cacheMarketSnapshot(lang, normalized);
    return normalized;
  }

  return null;
}
