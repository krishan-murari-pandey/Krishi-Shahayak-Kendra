import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(rootDir, '.env') });
dotenv.config({ path: path.join(rootDir, '.env.local'), override: true });

// Move up to project root, then into server/data
export const DATA_DIR = path.join(__dirname, '..', 'data');
export const KEYS_FILE = path.join(DATA_DIR, 'gemini-keys.json');
export const LOCAL_DB_FILE = path.join(DATA_DIR, 'local-db.json');

export const PORT = Number(process.env.PORT) || 8787;

const isProd = process.env.NODE_ENV === 'production';
if (isProd) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.includes('change-in-prod')) {
    throw new Error('SECURITY FATAL: Valid JWT_SECRET environment variable must be configured in production.');
  }
  if (!process.env.KEY_ENCRYPTION_SECRET || process.env.KEY_ENCRYPTION_SECRET.includes('change-me')) {
    throw new Error('SECURITY FATAL: Valid KEY_ENCRYPTION_SECRET environment variable must be configured in production.');
  }
}

export const JWT_SECRET = process.env.JWT_SECRET || 'ksk-jwt-secret-local-dev-only';
export const KEY_ENCRYPTION_SECRET = process.env.KEY_ENCRYPTION_SECRET || 'ksk-encryption-secret-local-dev-only';

export const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
export const TEXT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
export const VISION_MODEL = process.env.GEMINI_VISION_MODEL || 'gemini-2.5-flash';

export const KINDWISE_CROP_HEALTH_ENDPOINT = 'https://crop.kindwise.com/api/v1/identification';
export const PLANT_ID_HEALTH_ENDPOINT = 'https://api.plant.id/v2/health_assessment';
export const PLANTNET_API_ENDPOINT = 'https://my-api.plantnet.org/v2/identify/all';

export const GOOGLE_TRANSLATE_WEB_ENDPOINT = 'https://translate.googleapis.com/translate_a/single';
export const GOOGLE_CLOUD_TRANSLATE_ENDPOINT = 'https://translation.googleapis.com/language/translate/v2';
export const GOOGLE_TRANSLATE_API_KEY = String(process.env.GOOGLE_TRANSLATE_API_KEY || '').trim();

export const DATA_GOV_API_KEY = String(process.env.DATA_GOV_API_KEY || '').trim();
export const PLANT_DISEASE_API_KEY = String(
  process.env.PLANT_DISEASE_API_KEY || process.env.KINDWISE_API_KEY || ''
).trim();

export const PRODUCT_PRICE_SUGGESTION_ENDPOINT = String(
  process.env.PRODUCT_PRICE_SUGGESTION_ENDPOINT || 'https://api.data.gov.in/resource/35985678-0d79-46b4-9ed6-6f13308a1d24'
).trim();

export const LIVE_MARKET_SNAPSHOT_ENDPOINT = String(
  process.env.LIVE_MARKET_SNAPSHOT_ENDPOINT || 'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070'
).trim();

export const LIVE_MARKET_API_BASE_URL = String(process.env.LIVE_MARKET_API_BASE_URL || '').trim();

export const IOT_DEVICE_SECRET = String(process.env.IOT_DEVICE_SECRET || '').trim();
export const IOT_DEVICE_TOKENS = String(process.env.IOT_DEVICE_TOKENS || '').trim();
export const IOT_STALE_TIMEOUT_MS = Math.max(5000, Number(process.env.IOT_STALE_TIMEOUT_MS) || 20000);
export const IOT_OFFLINE_TIMEOUT_MS = Math.max(15000, Number(process.env.IOT_OFFLINE_TIMEOUT_MS) || 45000);

export const LANGUAGE_NAME_MAP = {
  en: 'English', hi: 'Hindi', pa: 'Punjabi', mr: 'Marathi', bn: 'Bengali',
  te: 'Telugu', ta: 'Tamil', gu: 'Gujarati', kn: 'Kannada', ml: 'Malayalam',
  or: 'Odia', as: 'Assamese', ur: 'Urdu', kok: 'Konkani', mai: 'Maithili',
  sa: 'Sanskrit', ne: 'Nepali', doi: 'Dogri', mni: 'Manipuri', sat: 'Santali',
  ks: 'Kashmiri', brx: 'Bodo', sd: 'Sindhi'
};

export const GOOGLE_TRANSLATE_LANGUAGE_MAP = {
  kok: 'gom', mni: 'mni-Mtei'
};

export const COMMODITY_ALIASES = {
  onion: ['onion', 'onions', 'pyaz', 'pyaaz', 'piaj', 'प्याज', 'प्याज़', 'पियाज', 'ਪਿਆਜ਼', 'प्याज (onion)'],
  tomato: ['tomato', 'tomatoes', 'tamatar', 'टमाटर', 'ਟਮਾਟਰ'],
  wheat: ['wheat', 'gehun', 'gehu', 'गेहूं', 'गेहूँ', 'ਗਹੂੰ'],
  paddy: ['paddy', 'rice', 'dhaan', 'धान', 'ਪੈਡੀ', 'ਧਾਨ'],
  potato: ['potato', 'potatoes', 'aloo', 'आलू', 'ਆਲੂ'],
  soyabean: ['soyabean', 'soybean', 'soyabeans', 'soybeans', 'सोयाबीन', 'ਸੋਇਆਬੀਨ'],
  mustard: ['mustard', 'sarson', 'सरसों', 'ਸਰੋਂ'],
  cotton: ['cotton', 'kapas', 'कपास', 'ਕਪਾਹ'],
  chilli: ['chilli', 'chili', 'red chilli', 'mirchi', 'मिर्च', 'मिर्ची', 'ਮਿਰਚ'],
  maize: ['maize', 'corn', 'makka', 'मक्का', 'ਮੱਕੀ']
};

export const UNIT_ALIASES = {
  kg: ['kg', 'kilogram', 'kilograms', 'kilo', 'किग्रा', 'किलो', 'कि.ग्रा.', 'ਕੀ.ਗ੍ਰา.', 'కిలో', 'কেজি', 'किलो그램'],
  quintal: ['quintal', 'quintals', 'क्विंटल', 'ਕੁਇੰਟਲ', 'క్వింటాల్', 'কুইন্টাল'],
  ton: ['ton', 'tons', 'tonne', 'tonnes', 'टन', 'ਟਨ', 'టన్', 'টন'],
  dozen: ['dozen', 'dozens', 'दर्जन', 'ਦਰਜਨ', 'డజన్', 'ডজন'],
  piece: ['piece', 'pieces', 'nag', 'नग', 'ਨੱਗ', 'పీస్', 'পিস']
};
