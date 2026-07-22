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
    return getMockWeather(lang);
  }
}

export async function fetchWeatherByCity(city = 'New Delhi', lang = 'en') {
  // First geocode
  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl);
    const geoData = await geoRes.json();
    const loc = geoData?.results?.[0];
    if (loc?.latitude) {
      return await fetchWeatherByLocation(loc.latitude, loc.longitude, lang);
    }
  } catch {
    // ignore
  }
  return getMockWeather(lang);
}

export async function getUserLocationWeather(lang = 'en') {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(getMockWeather(lang));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const data = await fetchWeatherByLocation(pos.coords.latitude, pos.coords.longitude, lang);
        resolve(data);
      },
      () => resolve(getMockWeather(lang)),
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

function getMockWeather(lang) {
  const days = ['Today', 'Tomorrow', 'Day 3', 'Day 4', 'Day 5'];
  const daysHi = ['आज', 'कल', 'तीसरा दिन', 'चौथा दिन', 'पांचवां दिन'];
  const mockTemps = [32, 34, 30, 28, 33];
  const mockCodes = [1, 0, 61, 3, 2];

  return {
    current: { temp: 32, windSpeed: 12, icon: '🌤️', desc: lang === 'hi' ? 'अधिकतर साफ' : 'Mainly Clear' },
    days: mockTemps.map((t, i) => {
      const desc = getWeatherDesc(mockCodes[i], lang);
      const advice = getFarmingAdvice({ precipitation_sum: mockCodes[i] === 61 ? 8 : 0, temperature_2m_max: t, windspeed_10m_max: 12 }, lang);
      return {
        date: lang === 'hi' ? daysHi[i] : days[i],
        icon: desc.icon,
        desc: desc.desc,
        maxTemp: t,
        minTemp: t - 8,
        precipitation: mockCodes[i] === 61 ? 8 : 0,
        windSpeed: 12,
        advice
      };
    }),
    source: 'Mock (Demo)',
    isMock: true
  };
}
