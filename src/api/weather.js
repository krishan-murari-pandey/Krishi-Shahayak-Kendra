// ============================================================
// Weather API — Open-Meteo (free, no API key needed)
// Krishi Sahayak Kendra
// ============================================================

const SERVER = '';

const WMO_CODES = {
  0: { en: 'Clear Sky', hi: 'साफ आसमान', icon: '☀️' },
  1: { en: 'Mainly Clear', hi: 'अधिकतर साफ', icon: '🌤️' },
  2: { en: 'Partly Cloudy', hi: 'आंशिक बादल', icon: '⛅' },
  3: { en: 'Overcast', hi: 'बादल छाए हुए', icon: '☁️' },
  45: { en: 'Foggy', hi: 'कोहरा', icon: '🌫️' },
  48: { en: 'Freezing Fog', hi: 'जमने वाला कोहरा', icon: '🌫️' },
  51: { en: 'Light Drizzle', hi: 'हल्की बूंदाबांदी', icon: '🌦️' },
  61: { en: 'Light Rain', hi: 'हल्की बारिश', icon: '🌧️' },
  63: { en: 'Moderate Rain', hi: 'मध्यम बारिश', icon: '🌧️' },
  65: { en: 'Heavy Rain', hi: 'भारी बारिश', icon: '⛈️' },
  80: { en: 'Light Showers', hi: 'हल्की बौछार', icon: '🌦️' },
  81: { en: 'Moderate Showers', hi: 'मध्यम बौछार', icon: '🌧️' },
  82: { en: 'Heavy Showers', hi: 'तेज बौछार', icon: '⛈️' },
  95: { en: 'Thunderstorm', hi: 'तूफान', icon: '⛈️' },
  99: { en: 'Hail Storm', hi: 'ओलावृष्टि', icon: '🌩️' }
};

function getWeatherDesc(code, lang) {
  const entry = WMO_CODES[code] || WMO_CODES[0];
  return { desc: lang === 'hi' ? entry.hi : entry.en, icon: entry.icon };
}

function getFarmingAdvice(day, lang) {
  const advice = { en: [], hi: [] };
  const rain = day.precipitation_sum || 0;
  const maxTemp = day.temperature_2m_max || 25;
  const wind = day.windspeed_10m_max || 10;

  if (rain > 20) {
    advice.en.push('🚫 Heavy rain expected. Do NOT spray pesticides or fertilizers.');
    advice.hi.push('🚫 भारी बारिश संभव। कीटनाशक या उर्वरक का छिड़काव न करें।');
  } else if (rain > 5) {
    advice.en.push('🌧️ Light rain expected. Good day for transplanting seedlings.');
    advice.hi.push('🌧️ हल्की बारिश होगी। पौधे लगाने के लिए अच्छा दिन है।');
  } else if (rain === 0) {
    advice.en.push('💧 No rain expected. Check soil moisture and irrigate if needed.');
    advice.hi.push('💧 बारिश नहीं होगी। मिट्टी की नमी जांचें और जरूरत पर पानी दें।');
  }

  if (maxTemp > 40) {
    advice.en.push('🌡️ Very hot day. Water crops in early morning or late evening only.');
    advice.hi.push('🌡️ बहुत गर्म दिन। फसल को सुबह जल्दी या शाम देर से पानी दें।');
  } else if (maxTemp > 35) {
    advice.en.push('☀️ Hot day ahead. Protect sensitive crops from afternoon heat.');
    advice.hi.push('☀️ गर्म दिन। दोपहर की गर्मी से नाजुक फसलों को बचाएं।');
  }

  if (wind > 30) {
    advice.en.push('💨 High winds. Do not spray. Secure loose nets or covers.');
    advice.hi.push('💨 तेज हवाएं। छिड़काव न करें। ढीले जाल या ढकन बांध लें।');
  }

  return lang === 'hi' ? advice.hi : advice.en;
}

export async function fetchWeatherByLocation(lat, lon, lang = 'en') {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode,windspeed_10m_max,sunrise,sunset&current_weather=true&timezone=Asia%2FKolkata`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('weather_fetch_failed');
    const data = await res.json();
    return normalizeWeatherData(data, lang);
  } catch (err) {
    console.warn('[weather] Live fetch failed:', err?.message);
    return null;
  }
}

export async function fetchWeatherByCity(city = 'New Delhi', lang = 'en') {
  const parts = String(city || '').split(',').map(s => s.trim()).filter(Boolean);
  const candidates = [];
  if (parts.length > 0) candidates.push(parts.join(', '));
  for (let i = 1; i < parts.length; i++) {
    candidates.push(parts.slice(i).join(', '));
  }
  if (parts.length > 1) candidates.push(parts[1]);
  if (parts.length > 0 && !candidates.includes(parts[0])) candidates.push(parts[0]);
  const uniqueCandidates = Array.from(new Set(candidates)).filter(Boolean);

  for (const cand of uniqueCandidates) {
    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cand)}&count=1&language=en&format=json`;
      const geoRes = await fetch(geoUrl);
      if (geoRes.ok) {
        const geoData = await geoRes.json();
        const loc = geoData?.results?.[0];
        if (loc?.latitude && loc?.longitude) {
          const weather = await fetchWeatherByLocation(loc.latitude, loc.longitude, lang);
          if (weather) {
            weather.resolvedLocation = `${loc.name}${loc.admin1 ? `, ${loc.admin1}` : ''}`;
            return weather;
          }
        }
      }
    } catch {
      // try next progressive candidate
    }
  }

  // Final fallback to Delhi
  return await fetchWeatherByLocation(28.6139, 77.2090, lang);
}

export async function getUserLocationWeather(lang = 'en', fallbackCity = 'New Delhi') {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      fetchWeatherByCity(fallbackCity, lang).then(resolve);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const data = await fetchWeatherByLocation(pos.coords.latitude, pos.coords.longitude, lang);
        if (data) {
          data.isGps = true;
          data.lat = pos.coords.latitude;
          data.lon = pos.coords.longitude;
        }
        resolve(data);
      },
      async () => {
        const data = await fetchWeatherByCity(fallbackCity, lang);
        resolve(data);
      },
      { timeout: 8000 }
    );
  });
}

function normalizeWeatherData(data, lang) {
  const current = data.current_weather || {};
  const daily = data.daily || {};
  const today = getWeatherDesc(current.weathercode || 0, lang);

  const days = (daily.time || []).slice(0, 5).map((date, i) => {
    const code = (daily.weathercode || [])[i] || 0;
    const desc = getWeatherDesc(code, lang);
    const precipitation = (daily.precipitation_sum || [])[i] || 0;
    const maxT = (daily.temperature_2m_max || [])[i];
    const minT = (daily.temperature_2m_min || [])[i];
    const wind = (daily.windspeed_10m_max || [])[i] || 0;
    const advice = getFarmingAdvice({ precipitation_sum: precipitation, temperature_2m_max: maxT, windspeed_10m_max: wind }, lang);

    return {
      date,
      icon: desc.icon,
      desc: desc.desc,
      maxTemp: maxT != null ? Math.round(maxT) : null,
      minTemp: minT != null ? Math.round(minT) : null,
      precipitation: Math.round(precipitation * 10) / 10,
      windSpeed: Math.round(wind),
      advice
    };
  });

  return {
    current: {
      temp: Math.round(current.temperature || 28),
      windSpeed: Math.round(current.windspeed || 10),
      icon: today.icon,
      desc: today.desc
    },
    days,
    source: 'Open-Meteo'
  };
}
