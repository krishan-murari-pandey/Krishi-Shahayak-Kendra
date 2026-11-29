// ============================================================
// Translation Manager - Multilingual Support with Caching
// ============================================================

const TRANSLATION_CACHE_KEY = 'krishi_translations_cache';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const DEBOUNCE_DELAY_MS = 300;
const GOOGLE_TRANSLATE_WEB_ENDPOINT = 'https://translate.googleapis.com/translate_a/single';

let translationCache = {};
let debounceTimers = {};
let pendingRequests = {};

function normalizeTargetLanguage(targetLanguage = 'en') {
  const normalized = String(targetLanguage || 'en').toLowerCase().trim();
  const base = normalized.split('-')[0];
  const googleMap = {
    kok: 'gom',
    mni: 'mni-Mtei'
  };
  return googleMap[normalized] || googleMap[base] || base || 'en';
}

function parseGoogleTranslateWebResponse(data) {
  if (!Array.isArray(data) || !Array.isArray(data[0])) return null;

  const translatedText = data[0]
    .map((entry) => Array.isArray(entry) ? String(entry[0] || '') : '')
    .join('')
    .trim();

  return translatedText || null;
}

export function initializeTranslationCache() {
  try {
    const stored = localStorage.getItem(TRANSLATION_CACHE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed && typeof parsed === 'object') {
        translationCache = parsed;
      }
    }
  } catch (err) {
    console.warn('[translator] Failed to load cache:', err);
  }
}

function saveCache() {
  try {
    localStorage.setItem(TRANSLATION_CACHE_KEY, JSON.stringify(translationCache));
  } catch (err) {
    console.warn('[translator] Failed to save cache:', err);
  }
}

function getCacheKey(text, targetLang) {
  const hash = text
    .toLowerCase()
    .trim()
    .split('')
    .reduce((acc, char) => ((acc << 5) - acc) + char.charCodeAt(0), 0);

  return `${targetLang}_${Math.abs(hash)}`;
}

function isCacheValid(cacheEntry) {
  if (!cacheEntry || !cacheEntry.timestamp) return false;
  return (Date.now() - cacheEntry.timestamp) < CACHE_TTL_MS;
}

function getCachedTranslation(text, targetLang) {
  const key = getCacheKey(text, targetLang);
  const cached = translationCache[key];

  if (cached && isCacheValid(cached)) {
    return cached.translatedText;
  }

  if (cached && !isCacheValid(cached)) {
    delete translationCache[key];
    saveCache();
  }

  return null;
}

function cacheTranslation(text, targetLang, translatedText) {
  const key = getCacheKey(text, targetLang);
  translationCache[key] = {
    text,
    targetLang,
    translatedText,
    timestamp: Date.now()
  };
  saveCache();
}

import { getApiBaseUrl } from '../store.js';

async function translateViaBackend(text, targetLanguage) {
  const response = await fetch(`${getApiBaseUrl()}/api/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      targetLanguage,
      userId: localStorage.getItem('krishi_user_id') || ''
    })
  });

  if (!response.ok) {
    let errorMessage = `HTTP ${response.status}`;
    try {
      const error = await response.json();
      errorMessage = error?.error || errorMessage;
    } catch {
      // ignore json parse errors
    }
    throw new Error(errorMessage);
  }

  const result = await response.json();
  if (!result.ok || !result.data?.translatedText) {
    throw new Error('Invalid API response');
  }

  return result.data.translatedText;
}

async function translateViaGoogleWeb(text, targetLanguage) {
  const url = new URL(GOOGLE_TRANSLATE_WEB_ENDPOINT);
  url.searchParams.set('client', 'gtx');
  url.searchParams.set('sl', 'auto');
  url.searchParams.set('tl', normalizeTargetLanguage(targetLanguage));
  url.searchParams.set('dt', 't');
  url.searchParams.set('q', text);

  const response = await fetch(url.toString(), { method: 'GET' });
  if (!response.ok) {
    throw new Error(`Google Translate HTTP ${response.status}`);
  }

  const data = await response.json();
  const translatedText = parseGoogleTranslateWebResponse(data);
  if (!translatedText) {
    throw new Error('Invalid Google Translate response');
  }

  return translatedText;
}

async function translateViaAPI(text, targetLanguage) {
  try {
    return await translateViaBackend(text, targetLanguage);
  } catch (backendError) {
    console.warn('[translator] Backend translation failed, trying Google web endpoint:', backendError);
    return translateViaGoogleWeb(text, targetLanguage);
  }
}

export async function translateText(text, targetLanguage, options = {}) {
  if (!text || typeof text !== 'string') return '';
  if (!targetLanguage) return text;
  if (targetLanguage === 'en') return text;

  const trimmedText = text.trim();
  if (!trimmedText) return '';

  const cached = getCachedTranslation(trimmedText, targetLanguage);
  if (cached) {
    return cached;
  }

  const cacheKey = getCacheKey(trimmedText, targetLanguage);
  const requestKey = `${cacheKey}_request`;

  if (pendingRequests[requestKey]) {
    return pendingRequests[requestKey];
  }

  const translatePromise = (async () => {
    try {
      const translated = await translateViaAPI(trimmedText, targetLanguage);
      cacheTranslation(trimmedText, targetLanguage, translated);
      delete pendingRequests[requestKey];
      return translated;
    } catch (error) {
      delete pendingRequests[requestKey];
      console.warn(`[translator] Translation failed for ${targetLanguage}, using original text`);
      return trimmedText;
    }
  })();

  pendingRequests[requestKey] = translatePromise;
  return translatePromise;
}

export function translateTextDebounced(text, targetLanguage, callback, delay = DEBOUNCE_DELAY_MS) {
  if (!text || typeof text !== 'string') {
    callback('');
    return;
  }

  const debounceKey = `debounce_${targetLanguage}`;
  if (debounceTimers[debounceKey]) {
    clearTimeout(debounceTimers[debounceKey]);
  }

  debounceTimers[debounceKey] = setTimeout(async () => {
    try {
      const translated = await translateText(text, targetLanguage);
      callback(translated);
    } catch (error) {
      console.error('[translator] Debounced translation failed:', error);
      callback(text);
    }
    delete debounceTimers[debounceKey];
  }, delay);
}

export async function translateBatch(texts, targetLanguage) {
  if (!Array.isArray(texts) || targetLanguage === 'en') {
    return texts;
  }

  try {
    const results = await Promise.allSettled(
      texts.map((text) => translateText(text, targetLanguage))
    );

    return results.map((result, index) => (
      result.status === 'fulfilled' ? result.value : (texts[index] || '')
    ));
  } catch (error) {
    console.error('[translator] Batch translation error:', error);
    return texts;
  }
}

export function clearTranslationCache() {
  translationCache = {};
  try {
    localStorage.removeItem(TRANSLATION_CACHE_KEY);
  } catch (err) {
    console.warn('[translator] Failed to clear cache:', err);
  }
}

export function getCacheStats() {
  const entries = Object.keys(translationCache).length;
  const validEntries = Object.values(translationCache).filter(isCacheValid).length;
  const cacheSize = new Blob([JSON.stringify(translationCache)]).size;

  return {
    totalEntries: entries,
    validEntries,
    expiredEntries: entries - validEntries,
    cacheSize: `${(cacheSize / 1024).toFixed(2)} KB`,
    pendingRequests: Object.keys(pendingRequests).length
  };
}
