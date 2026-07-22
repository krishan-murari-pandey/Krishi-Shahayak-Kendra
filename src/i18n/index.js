// ============================================================
// i18n System - Krishi Sahayak Kendra
// ============================================================

import en from './en.js';
import hi from './hi.js';
import { translateBatch } from '../api/translator.js';

const translations = { en, hi };
const RUNTIME_TRANSLATION_CACHE_KEY = 'ksk_runtime_i18n_v2';

let currentLang = 'en';
let runtimeTranslations = loadRuntimeTranslations();
const pendingRuntimeTranslations = {};

function normalizeLanguageCode(lang = 'en') {
  return String(lang || 'en').toLowerCase().trim() || 'en';
}

function getBaseLanguageCode(lang = 'en') {
  return normalizeLanguageCode(lang).split('-')[0] || 'en';
}

function loadRuntimeTranslations() {
  try {
    const stored = localStorage.getItem(RUNTIME_TRANSLATION_CACHE_KEY);
    if (!stored) return {};
    const parsed = JSON.parse(stored);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveRuntimeTranslations() {
  try {
    localStorage.setItem(RUNTIME_TRANSLATION_CACHE_KEY, JSON.stringify(runtimeTranslations));
  } catch {
    // ignore cache write errors
  }
}

function getStaticDictionary(lang = currentLang) {
  return translations[getBaseLanguageCode(lang)] || null;
}

function getRuntimeDictionary(lang = currentLang) {
  const base = getBaseLanguageCode(lang);
  if (!runtimeTranslations[base] || typeof runtimeTranslations[base] !== 'object') {
    runtimeTranslations[base] = {};
  }
  return runtimeTranslations[base];
}

function interpolateValue(value, vars = {}) {
  if (Array.isArray(value)) {
    return value.map((item) => interpolateValue(item, vars));
  }

  if (typeof value !== 'string') {
    return value;
  }

  let output = value;
  Object.entries(vars).forEach(([k, v]) => {
    output = output.replace(new RegExp(`\\{${k}\\}`, 'g'), v);
  });
  return output;
}

function ensurePendingState(lang) {
  if (!pendingRuntimeTranslations[lang]) {
    pendingRuntimeTranslations[lang] = { entries: {}, timerId: null, inFlight: false };
  }
  return pendingRuntimeTranslations[lang];
}

function queueRuntimeTranslation(key, englishValue) {
  const lang = getBaseLanguageCode(currentLang);
  if (lang === 'en') return;
  if (!(typeof englishValue === 'string' || Array.isArray(englishValue))) return;

  const runtimeDict = getRuntimeDictionary(lang);
  if (runtimeDict[key] !== undefined) return;

  const state = ensurePendingState(lang);
  if (state.entries[key] !== undefined) return;

  state.entries[key] = englishValue;

  if (state.timerId) return;
  state.timerId = window.setTimeout(() => {
    state.timerId = null;
    flushRuntimeTranslations(lang);
  }, 0);
}

function preloadRuntimeTranslations(lang) {
  const base = getBaseLanguageCode(lang);
  if (base === 'en') return;

  const runtimeDict = getRuntimeDictionary(base);
  const state = ensurePendingState(base);

  Object.entries(en).forEach(([key, value]) => {
    if (runtimeDict[key] !== undefined) return;
    if (!(typeof value === 'string' || Array.isArray(value))) return;
    state.entries[key] = value;
  });

  flushRuntimeTranslations(base);
}

async function flushRuntimeTranslations(lang) {
  const state = pendingRuntimeTranslations[lang];
  if (!state || state.inFlight) return;

  const keys = Object.keys(state.entries);
  if (!keys.length) return;

  const payload = keys.map((key) => [key, state.entries[key]]);
  state.entries = {};
  state.inFlight = true;

  const requests = [];
  const requestMap = [];

  payload.forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item, index) => {
        requests.push(String(item || ''));
        requestMap.push({ key, index });
      });
      return;
    }

    requests.push(String(value || ''));
    requestMap.push({ key, index: null });
  });

  try {
    const translated = await translateBatch(requests, lang);
    const runtimeDict = getRuntimeDictionary(lang);
    let changed = false;

    requestMap.forEach((entry, index) => {
      const translatedValue = translated[index];
      if (entry.index === null) {
        if (runtimeDict[entry.key] !== translatedValue) {
          runtimeDict[entry.key] = translatedValue;
          changed = true;
        }
        return;
      }

      const nextArray = Array.isArray(runtimeDict[entry.key]) ? [...runtimeDict[entry.key]] : [];
      if (nextArray[entry.index] !== translatedValue) {
        nextArray[entry.index] = translatedValue;
        runtimeDict[entry.key] = nextArray;
        changed = true;
      }
    });

    if (changed) {
      saveRuntimeTranslations();
      window.dispatchEvent(new CustomEvent('translationsUpdated', { detail: { lang } }));
    }
  } catch (error) {
    console.warn('[i18n] Runtime translation failed:', error);
  } finally {
    state.inFlight = false;
    if (Object.keys(state.entries).length) {
      flushRuntimeTranslations(lang);
    }
  }
}

export function setLocale(lang) {
  currentLang = normalizeLanguageCode(lang);
  document.documentElement.lang = currentLang;
  localStorage.setItem('krishi_language', currentLang);

  const fontMap = {
    hi: 'Noto Sans Devanagari',
    pa: 'Noto Sans Gurmukhi',
    mr: 'Noto Sans Devanagari',
    bn: 'Noto Sans Bengali',
    te: 'Noto Sans Telugu',
    gu: 'Noto Sans Gujarati',
    kn: 'Noto Sans Kannada',
    ml: 'Noto Sans Malayalam',
    ta: 'Noto Sans Tamil',
    ur: 'Noto Naskh Arabic',
    or: 'Noto Sans Odia',
    as: 'Noto Sans Bengali',
    sa: 'Noto Sans Devanagari',
    kok: 'Noto Sans Devanagari',
    sd: 'Noto Naskh Arabic',
    mni: 'Noto Sans Meetei Mayek',
    brx: 'Noto Sans Devanagari',
    doi: 'Noto Sans Devanagari',
    mai: 'Noto Sans Devanagari',
    sat: 'Noto Sans Ol Chiki',
    ks: 'Noto Naskh Arabic',
    en: 'Inter'
  };

  const scriptLang = getBaseLanguageCode(currentLang);
  document.body.style.fontFamily = `'${fontMap[scriptLang] || 'Inter'}', 'Inter', system-ui, sans-serif`;
  preloadRuntimeTranslations(currentLang);
  window.dispatchEvent(new CustomEvent('languageChange', { detail: { lang: currentLang } }));
}

export function t(key, vars = {}) {
  const staticDict = getStaticDictionary(currentLang);
  const runtimeDict = getRuntimeDictionary(currentLang);
  const englishValue = en[key] !== undefined ? en[key] : key;

  let value = staticDict?.[key];
  if (value === undefined && runtimeDict[key] !== undefined) {
    value = runtimeDict[key];
  }

  if (value === undefined && getBaseLanguageCode(currentLang) !== 'en') {
    queueRuntimeTranslation(key, englishValue);
  }

  return interpolateValue(value !== undefined ? value : englishValue, vars);
}

export function getCurrentLang() {
  return currentLang;
}

export const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', flag: 'EN', script: 'Latin', fullName: 'English' },
  { code: 'hi', name: 'Hindi', native: '\u0939\u093f\u0902\u0926\u0940', flag: 'HI', script: 'Devanagari', fullName: 'Hindi' },
  { code: 'pa', name: 'Punjabi', native: '\u0a2a\u0a70\u0a1c\u0a3e\u0a2c\u0a40', flag: 'PA', script: 'Gurmukhi', fullName: 'Punjabi' },
  { code: 'mr', name: 'Marathi', native: '\u092e\u0930\u093e\u0920\u0940', flag: 'MR', script: 'Devanagari', fullName: 'Marathi' },
  { code: 'bn', name: 'Bengali', native: '\u09ac\u09be\u0982\u09b2\u09be', flag: 'BN', script: 'Bengali', fullName: 'Bengali' },
  { code: 'te', name: 'Telugu', native: '\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41', flag: 'TE', script: 'Telugu', fullName: 'Telugu' },
  { code: 'gu', name: 'Gujarati', native: '\u0a97\u0ac1\u0a9c\u0ab0\u0abe\u0aa4\u0ac0', flag: 'GU', script: 'Gujarati', fullName: 'Gujarati' },
  { code: 'kn', name: 'Kannada', native: '\u0c95\u0ca8\u0ccd\u0ca8\u0ca1', flag: 'KN', script: 'Kannada', fullName: 'Kannada' },
  { code: 'ml', name: 'Malayalam', native: '\u0d2e\u0d32\u0d2f\u0d3e\u0d33\u0d02', flag: 'ML', script: 'Malayalam', fullName: 'Malayalam' },
  { code: 'ta', name: 'Tamil', native: '\u0ba4\u0bae\u0bbf\u0bb4\u0bcd', flag: 'TA', script: 'Tamil', fullName: 'Tamil' },
  { code: 'ur', name: 'Urdu', native: '\u0627\u0631\u062f\u0648', flag: 'UR', script: 'Nastaliq', fullName: 'Urdu' },
  { code: 'or', name: 'Odia', native: '\u0b13\u0b21\u0b3c\u0b3f\u0b06', flag: 'OR', script: 'Odia', fullName: 'Odia' },
  { code: 'as', name: 'Assamese', native: '\u0985\u09b8\u09ae\u09c0\u09af\u09bc\u09be', flag: 'AS', script: 'Bengali', fullName: 'Assamese' },
  { code: 'sa', name: 'Sanskrit', native: '\u0938\u0902\u0938\u094d\u0915\u0943\u0924\u092e\u094d', flag: 'SA', script: 'Devanagari', fullName: 'Sanskrit' },
  { code: 'kok', name: 'Konkani', native: '\u0915\u094b\u0902\u0915\u0923\u0940', flag: 'KO', script: 'Devanagari', fullName: 'Konkani' },
  { code: 'sd', name: 'Sindhi', native: '\u0633\u0646\u068c\u064a', flag: 'SD', script: 'Nastaliq', fullName: 'Sindhi' },
  { code: 'mni', name: 'Manipuri', native: '\uabc3\uabf2\uabe7\uabe9\uabc2\uabe3\uabdf', flag: 'MN', script: 'Meetei Mayek', fullName: 'Manipuri (Meitei)' },
  { code: 'brx', name: 'Bodo', native: '\u092c\u095c\u094b', flag: 'BR', script: 'Devanagari', fullName: 'Bodo' },
  { code: 'doi', name: 'Dogri', native: '\u0921\u094b\u0917\u0930\u0940', flag: 'DO', script: 'Devanagari', fullName: 'Dogri' },
  { code: 'mai', name: 'Maithili', native: '\u092e\u0948\u0925\u093f\u0932\u0940', flag: 'MA', script: 'Devanagari', fullName: 'Maithili' },
  { code: 'sat', name: 'Santali', native: '\u1c65\u1c5f\u1c71\u1c5b\u1c5f\u1c72\u1c64', flag: 'ST', script: 'Ol Chiki', fullName: 'Santali' },
  { code: 'ks', name: 'Kashmiri', native: '\u06a9\u0672\u0634\u064f\u0631', flag: 'KS', script: 'Nastaliq', fullName: 'Kashmiri' }
];
