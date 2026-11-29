import express from 'express';
import axios from 'axios';
import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { mongoAvailable } from '../config/db.js';
import { requireAuth } from '../middlewares/auth.js';
import { GOV_SCHEMES, SCHEME_CATEGORIES } from '../data/govSchemes.js';
import {
  apiSuccess, apiError, getLanguageName, resolveGeminiKey,
  callGemini, callKindwiseDiseaseApi, callPlantDiseaseApi, localizeDiseaseResult,
  buildPricePrompt, buildPriceImagePrompt, buildSoilPrompt,
  buildDiseasePrompt, buildMarketPrompt, fetchLiveMarketSnapshot,
  fetchProductPriceSuggestion, translateWithGoogle,
  encryptText, decryptText, isValidGeminiKey, sanitizeUserId,
  extractJsonObject
} from '../utils/helpers.js';
import { PLANT_DISEASE_API_KEY, KEYS_FILE } from '../config/index.js';

const router = express.Router();

// GET /api/health - check server and db connectivity status
router.get('/health', (_req, res) => {
  const dbState = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return apiSuccess(res, {
    service: 'Krishi Sahayak Kendra API',
    version: '2.0.0',
    status: 'operational',
    uptime: Math.floor(process.uptime()),
    db: {
      status: dbState[mongoose.connection.readyState] || 'unknown',
      connected: mongoAvailable()
    },
    features: ['auth', 'products', 'marketplace', 'ai-advisory', 'iot', 'schemes', 'voice', 'weather', 'admin']
  }, 'Service is healthy');
});

// GET /api/settings/gemini-key-status - query status of Gemini API keys for a user
router.get('/settings/gemini-key-status', async (req, res) => {
  let userId = sanitizeUserId(req.query.userId);
  const authHeader = req.headers['authorization'] || '';
  if (!userId && authHeader.startsWith('Bearer ')) {
    try {
      const { JWT_SECRET } = await import('../config/index.js');
      const jwt = (await import('jsonwebtoken')).default;
      const decoded = jwt.verify(authHeader.slice(7), JWT_SECRET);
      userId = sanitizeUserId(decoded?.id || decoded?.email);
    } catch {}
  }

  try {
    let hasStoredKey = false;
    if (userId) {
      const store = await fs.readFile(KEYS_FILE, 'utf8').then(JSON.parse).catch(() => ({}));
      const cipher = store?.[userId]?.ciphertext;
      const decrypted = cipher ? decryptText(cipher) : '';
      hasStoredKey = isValidGeminiKey(decrypted);
    }
    const usingServerKey = isValidGeminiKey(String(process.env.GEMINI_API_KEY || '').trim());

    return res.json({
      success: true,
      ok: true,
      hasStoredKey,
      usingServerKey
    });
  } catch (err) {
    return apiError(res, 'status_check_failed', 'Failed to check key status.', 500, err?.message);
  }
});

// POST /api/settings/gemini-key - update/encrypt Gemini API key for a user
router.post('/settings/gemini-key', requireAuth(), async (req, res) => {
  const userId = sanitizeUserId(req.user?.id || req.user?.email || req.body?.userId);
  const apiKey = String(req.body?.apiKey || '').trim();

  if (!userId) return apiError(res, 'invalid_user_id', 'Valid User ID is required.', 400);
  if (!isValidGeminiKey(apiKey)) return apiError(res, 'invalid_gemini_key', 'Invalid Gemini API key format.', 400);

  try {
    const store = await fs.readFile(KEYS_FILE, 'utf8').then(JSON.parse).catch(() => ({}));
    store[userId] = {
      ciphertext: encryptText(apiKey),
      updatedAt: new Date().toISOString()
    };
    await fs.mkdir(path.dirname(KEYS_FILE), { recursive: true }).catch(() => {});
    await fs.writeFile(KEYS_FILE, JSON.stringify(store, null, 2), 'utf8');
    return res.json({
      success: true,
      ok: true,
      saved: true
    });
  } catch (err) {
    return apiError(res, 'key_store_failed', 'Failed to store Gemini API key.', 500, err?.message);
  }
});

// POST /api/predict - AI prediction advisory endpoint
router.post('/predict', async (req, res) => {
  const { task, payload = {}, lang = 'en', userId } = req.body || {};
  const safeTask = String(task || '').trim();
  const languageName = getLanguageName(lang);

  try {
    let prompt = '';
    let imageBase64 = null;
    let mimeType = 'image/jpeg';

    if (safeTask === 'price') {
      prompt = buildPricePrompt(payload, languageName);
    } else if (safeTask === 'price_image') {
      prompt = buildPriceImagePrompt(languageName);
      imageBase64 = payload?.imageBase64 || null;
      mimeType = payload?.mimeType || 'image/jpeg';
    } else if (safeTask === 'soil') {
      prompt = buildSoilPrompt(payload, languageName);
      imageBase64 = payload?.soilPhoto || null;
      if (imageBase64) mimeType = 'image/jpeg';
    } else if (safeTask === 'disease') {
      imageBase64 = payload?.imageBase64 || null;
      mimeType = payload?.mimeType || 'image/jpeg';

      if (payload?.isPlant !== true) {
        return apiSuccess(res, {
          isPlant: false,
          healthy: false,
          cropDetected: '',
          disease: 'Not a Plant or Leaf',
          severity: 'None',
          affectedPart: '—',
          confidence: 0,
          description: 'The uploaded image does not appear to contain a crop plant or leaf structure. Please upload a clear photo of an agricultural plant, leaf, or farm produce.',
          treatment: [],
          prevention: [
            'Upload a clear, focused photo of a crop plant or leaf.',
            'Ensure the leaf or affected plant part is clearly visible.',
            'Avoid non-agricultural objects, artwork, or animals.'
          ],
          urgency: 'None'
        }, 'Non-plant image identified');
      }

      if (PLANT_DISEASE_API_KEY) {
        try {
          const normalized = await callPlantDiseaseApi({
            apiKey: PLANT_DISEASE_API_KEY,
            imageBase64,
            mimeType,
            lang,
            userId
          });
          if (normalized) {
            const localized = await localizeDiseaseResult(normalized, lang);
            return apiSuccess(res, localized, 'Disease identified using Plant AI API');
          }
        } catch (err) {
          console.warn('[disease-api] Plant AI API call failed:', err?.message);
        }
      }
      prompt = buildDiseasePrompt(languageName);
    } else {
      return apiError(res, 'invalid_task', 'Invalid AI advisory task requested.', 400);
    }

    const geminiKey = await resolveGeminiKey(userId);
    if (geminiKey) {
      try {
        const text = await callGemini({ apiKey: geminiKey, prompt, imageBase64, mimeType });
        const parsed = extractJsonObject(text);
        if (parsed) {
          if (safeTask === 'disease') {
            const localized = await localizeDiseaseResult(parsed, lang);
            return apiSuccess(res, localized, 'Disease identified using Gemini Model');
          }
          return apiSuccess(res, parsed, 'AI prediction advisory generated');
        }
      } catch (gemErr) {
        console.warn('[predict] Gemini model call failed:', gemErr?.message);
        return apiError(res, 'gemini_call_failed', `Real-time Gemini AI call failed: ${gemErr?.message}`, 502);
      }
    }

    return apiError(res, 'api_key_required', 'Real-time AI analysis requires a Google Gemini API key. Please configure your API key in Settings > Gemini API Key.', 422);
  } catch (error) {
    return apiError(res, 'gemini_request_failed', 'AI Advisory prediction failed.', 502, error?.message);
  }
});

// POST /api/product-price-advisory - fetch Agmarknet price suggestion details
router.post('/product-price-advisory', async (req, res) => {
  const { productName = '', location = '', unit = '', enteredPrice = '' } = req.body || {};
  if (!String(productName || '').trim()) {
    return apiError(res, 'missing_product_name', 'Product Name is required.', 400);
  }

  try {
    const suggestion = await fetchProductPriceSuggestion({ productName, location, unit, enteredPrice });
    if (suggestion) {
      return apiSuccess(res, suggestion, 'Live market price suggestion fetched');
    }

    return apiError(res, 'no_live_price_data', 'Live Agmarknet mandi data for this commodity is currently unavailable.', 404);
  } catch (error) {
    return apiError(res, 'price_advisory_failed', 'Failed to retrieve price suggestions.', 502, error?.message);
  }
});

// GET / POST /api/market-snapshot - fetch Indian Mandi snapshot list
router.all('/market-snapshot', async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.set('Allow', 'GET, POST');
    return apiError(res, 'method_not_allowed', 'HTTP Method not supported.', 405);
  }

  const input = req.method === 'GET' ? req.query : req.body;
  const lang = String(input?.lang || 'en').trim() || 'en';
  const region = String(input?.region || 'India').trim() || 'India';
  const userId = String(input?.userId || '').trim();
  const languageName = getLanguageName(lang);

  try {
    const liveSnapshot = await fetchLiveMarketSnapshot(req, region);
    if (liveSnapshot) {
      return apiSuccess(res, liveSnapshot, 'Live Agmarknet prices fetched');
    }

    const geminiKey = await resolveGeminiKey(userId);
    if (geminiKey) {
      try {
        const prompt = buildMarketPrompt(region, languageName);
        const text = await callGemini({ apiKey: geminiKey, prompt });
        const parsed = extractJsonObject(text);
        if (parsed) {
          return apiSuccess(res, parsed, 'Estimated market snapshot generated');
        }
      } catch (gemErr) {
        console.warn('[market-snapshot] Gemini fallback failed:', gemErr?.message);
      }
    }

    return apiError(res, 'live_data_unavailable', 'Live Mandi market rates are currently unavailable. Configure your Gemini API key in Settings or try again later.', 503);
  } catch (error) {
    return apiError(res, 'market_snapshot_failed', 'Failed to retrieve snapshot.', 502, error?.message);
  }
});

// POST /api/translate - manual translation gateway endpoint
router.post('/translate', async (req, res) => {
  const { text, targetLanguage = 'en' } = req.body || {};
  if (!text || typeof text !== 'string' || !text.trim()) {
    return apiError(res, 'missing_text', 'Valid input text is required.', 400);
  }

  try {
    const translated = await translateWithGoogle(text.trim(), targetLanguage);
    if (!translated?.translatedText) {
      return apiError(res, 'empty_translation', 'Empty response from translation provider.', 502);
    }
    return apiSuccess(res, {
      translatedText: translated.translatedText,
      language: translated.language,
      sourceLang: translated.sourceLang,
      provider: translated.provider
    }, 'Text translated successfully');
  } catch (error) {
    return apiError(res, 'translation_failed', 'Failed to translate input text.', 502, error?.message);
  }
});

// GET /api/schemes - list government schemes
router.get('/schemes', (req, res) => {
  const { category } = req.query;
  let schemes = [...GOV_SCHEMES];
  if (category && category !== 'all') {
    schemes = schemes.filter(s => s.category === category);
  }
  return apiSuccess(res, { schemes, categories: SCHEME_CATEGORIES }, 'Government schemes fetched');
});

// POST /api/voice/query - KrishiBot Voice AI chatbot assistant
router.post('/voice/query', async (req, res) => {
  const { query, lang = 'en', userId } = req.body || {};
  if (!query || !String(query).trim()) {
    return apiError(res, 'missing_query', 'Please provide a valid question.', 400);
  }

  const languageName = getLanguageName(lang);
  const prompt = `You are KrishiBot, an expert AI agriculture assistant for Indian farmers.
Answer this farmer's question in ${languageName}. Be specific, practical, and helpful.

Question: ${String(query).trim()}

Provide a JSON response:
{
  "answer": "<clear, practical answer in ${languageName}>",
  "keyPoints": ["<key point 1>", "<key point 2>", "<key point 3>"],
  "whenToCallExpert": "<when should they consult an expert>",
  "relatedTopics": ["<related topic 1>", "<related topic 2>"]
}
Keep answer concise and farmer-friendly. Use simple words.`;

  try {
    const geminiKey = await resolveGeminiKey(userId);
    if (geminiKey) {
      try {
        const text = await callGemini({ apiKey: geminiKey, prompt });
        const parsed = extractJsonObject(text);
        if (parsed) {
          return apiSuccess(res, parsed, 'Chatbot query answered successfully');
        }
      } catch (gemErr) {
        console.warn('[voice/query] Gemini query call failed:', gemErr?.message);
        return apiError(res, 'gemini_call_failed', `Real-time Gemini AI query failed: ${gemErr?.message}`, 502);
      }
    }

    return apiError(res, 'api_key_required', 'Real-time AI Assistant query requires an active Gemini API key.', 422);
  } catch (err) {
    return apiError(res, 'voice_query_failed', 'Failed to answer query.', 502, err?.message);
  }
});

// GET /api/weather - Localized Weather forecast proxy
router.get('/weather', async (req, res) => {
  const { lat, lon, city } = req.query;
  try {
    let lat_, lon_;
    if (lat && lon) {
      lat_ = parseFloat(lat);
      lon_ = parseFloat(lon);
    } else if (city) {
      const geoRes = await axios.get(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&format=json`, { timeout: 5000 });
      const loc = geoRes.data?.results?.[0];
      if (!loc) return apiError(res, 'city_not_found', 'City location not found.', 404);
      lat_ = loc.latitude;
      lon_ = loc.longitude;
    } else {
      lat_ = 28.6; lon_ = 77.2; // Default: New Delhi
    }
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat_}&longitude=${lon_}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode,windspeed_10m_max,sunrise,sunset&current_weather=true&timezone=Asia%2FKolkata`;
    const weatherRes = await axios.get(weatherUrl, { timeout: 10000 });
    return apiSuccess(res, weatherRes.data, 'Weather forecast data fetched');
  } catch (err) {
    return apiError(res, 'weather_fetch_failed', 'Failed to fetch weather details.', 502, err?.message);
  }
});

export default router;
