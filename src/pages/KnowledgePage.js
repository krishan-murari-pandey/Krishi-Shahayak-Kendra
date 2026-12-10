// ============================================================
// Knowledge Hub Page — Krishi Sahayak Kendra
// Farmer-friendly agricultural knowledge base, TTS audio & Ask Krishi AI
// ============================================================
import { t, getCurrentLang } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { getApiBaseUrl } from '../store.js';
import { icon } from '../components/icons.js';

function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const QUICK_AI_PROMPTS = {
  en: [
    'When to apply first irrigation in wheat?',
    'How to prepare organic Neem spray for pests?',
    'Best fertilizer schedule for paddy crop?',
    'How to improve acidic soil pH naturally?'
  ],
  hi: [
    'गेहूं में पहली सिंचाई कब करें?',
    'फसल के कीटों के लिए जैविक नीम स्प्रे कैसे बनाएं?',
    'धान की फसल में खाद कब और कितनी डालें?',
    'सरसों में माहू कीट की रोकथाम कैसे करें?'
  ]
};

const KNOWLEDGE_TOPICS = [
  {
    id: 'crop-calendar',
    category: 'calendar',
    icon: '🗓️',
    badge: { en: 'Sowing Guide', hi: 'बुवाई कैलेंडर' },
    title: {
      en: 'Indian Crop Seasons & Sowing Calendar',
      hi: 'भारतीय फसल मौसम एवं बुवाई कैलेंडर'
    },
    summary: {
      en: 'Optimum sowing windows, seed treatment, and harvesting timelines for Kharif, Rabi, and Zaid crops.',
      hi: 'खरीफ, रबी और जायद फसलों की सही बुवाई तिथियां, बीज उपचार और कटाई का समय।'
    },
    details: {
      en: [
        'Kharif (Monsoon): Sow June–July (Paddy, Maize, Cotton, Soybean, Groundnut). Harvest Sept–Oct.',
        'Rabi (Winter): Sow Oct–Nov (Wheat, Mustard, Gram/Chana, Barley, Peas). Harvest March–April.',
        'Zaid (Summer): Sow March–April (Watermelon, Cucumber, Moong, Fodder). Harvest May–June.',
        'Seed Treatment: Coat seeds with Trichoderma viride (4–5g/kg) or Rhizobium before sowing to prevent root rot.'
      ],
      hi: [
        'खरीफ (मानसून): जून–जुलाई में बुवाई (धान, मक्का, कपास, सोयाबीन, मूंगफली)। सितंबर–अक्टूबर में कटाई।',
        'रबी (सर्दियां): अक्टूबर–नवंबर में बुवाई (गेहूं, सरसों, चना, जौ, मटर)। मार्च–अप्रैल में कटाई।',
        'जायद (गर्मी): मार्च–अप्रैल में बुवाई (तरबूज, खीरा, मूंग, हरा चारा)। मई–जून में कटाई।',
        'बीज उपचार: बुवाई से पहले बीजों को ट्राइकोडर्मा विरिडी (4–5 ग्राम/किग्रा) से अवश्य उपचारित करें।'
      ]
    }
  },
  {
    id: 'major-crops-guide',
    category: 'calendar',
    icon: '🌾',
    badge: { en: 'Crop Reference', hi: 'प्रमुख फसलें' },
    title: {
      en: 'Major Crops: Seed Rate & Critical Stages',
      hi: 'प्रमुख फसलें: बीज दर एवं सिंचाई चरण'
    },
    summary: {
      en: 'Practical per-acre seed rates and critical growth stages for higher grain weight and yield.',
      hi: 'गेहूं, धान, सरसों और चने के लिए प्रति एकड़ बीज मात्रा और सिंचाई के मुख्य चरण।'
    },
    details: {
      en: [
        'Wheat: Seed rate 40–45 kg/acre. First irrigation at CRI stage (21–25 days after sowing) is essential.',
        'Paddy (Rice): Transplant 21–25 day old seedlings; keep 2–5 cm standing water during active tillering.',
        'Mustard: Seed rate 1.5–2 kg/acre; critical irrigation at pre-flowering (30–35 days) and pod filling.',
        'Chickpea (Chana): Seed rate 25–30 kg/acre; avoid excess water, light irrigation at pre-flowering.'
      ],
      hi: [
        'गेहूं: बीज दर 40–45 किग्रा/एकड़। बुवाई के 21–25 दिन बाद (CRI अवस्था) पहली सिंचाई अत्यंत जरूरी है।',
        'धान: 21–25 दिन की पौध रोपें; कल्ले निकलते समय खेत में 2–5 सेमी पानी बनाए रखें।',
        'सरसों: बीज दर 1.5–2 किग्रा/एकड़; फूल आने से पहले (30–35 दिन) व फली बनते समय सिंचाई करें।',
        'चना: बीज दर 25–30 किग्रा/एकड़; अधिक पानी से बचें, फूल आने से पहले हल्की सिंचाई करें।'
      ]
    }
  },
  {
    id: 'organic-pest',
    category: 'pest',
    icon: '🌿',
    badge: { en: 'Zero-Chemical', hi: 'जैविक सुरक्षा' },
    title: {
      en: 'Natural & Organic Pest Management',
      hi: 'जैविक एवं प्राकृतिक कीट नियंत्रण'
    },
    summary: {
      en: 'Low-cost homemade organic sprays like Neem Oil, Jeevamrut, and sticky traps without chemical residue.',
      hi: 'नीम तेल, जीवामृत और चिपचिपे ट्रैप से कम लागत में फसलों को कीटों से सुरक्षित रखें।'
    },
    details: {
      en: [
        'Neem Oil Spray: Mix 5ml cold-pressed Neem Oil + 1ml mild liquid soap per 1L water; spray at dusk.',
        'Jeevamrut: Ferment 10kg cow dung + 10L cow urine + 2kg jaggery + 2kg gram flour in 200L water for 48 hours.',
        'Sticky Traps: Install 10–12 yellow/blue sticky cards per acre to trap whiteflies, aphids, and thrips.',
        'Pheromone Traps: Place 5 traps/acre for early monitoring of bollworms and stem borers.'
      ],
      hi: [
        'नीम तेल स्प्रे: 5 मिली नीम तेल + 1 मिली तरल साबुन प्रति लीटर पानी में घोलकर शाम को छिड़काव करें।',
        'जीवामृत: 10 किलो गोबर + 10 लीटर गोमूत्र + 2 किलो गुड़ + 2 किलो बेसन को 200 लीटर पानी में 48 घंटे सड़ाएं।',
        'चिपचिपे ट्रैप: सफेद मक्खी, माहू व थ्रिप्स रोकने के लिए प्रति एकड़ 10–12 पीले/नीले कार्ड लगाएं।',
        'फेरोमोन ट्रैप: तना छेदक व सुंडी की पहचान हेतु प्रति एकड़ 5 ट्रैप लगाएं।'
      ]
    }
  },
  {
    id: 'water-management',
    category: 'water',
    icon: '💧',
    badge: { en: 'Water Saving', hi: 'जल बचत' },
    title: {
      en: 'Smart Water Management & Drip Irrigation',
      hi: 'स्मार्ट जल प्रबंधन एवं ड्रिप सिंचाई'
    },
    summary: {
      en: 'Save up to 60% water while improving root oxygenation through drip scheduling and mulching.',
      hi: 'ड्रिप सिंचाई और मल्चिंग की मदद से 60% तक पानी बचाएं और फसल पैदावार बढ़ाएं।'
    },
    details: {
      en: [
        'Drip Irrigation: Delivers water and soluble fertilizers directly to roots, reducing weed growth.',
        'Mulching: Spread 3-inch paddy straw or 25-micron mulch sheet to lock moisture and cool soil.',
        'Best Timing: Irrigate early morning or late evening; avoid midday watering to prevent evaporation.',
        'Critical Moisture: Never skip irrigation during flowering, pollination, and grain-filling stages.'
      ],
      hi: [
        'ड्रिप सिंचाई: पानी व घुलनशील खाद सीधे जड़ों तक जाती है और खरपतवार बहुत कम उगते हैं।',
        'मल्चिंग (पलवार): नमी बचाने व मिट्टी का तापमान नियंत्रित रखने के लिए 3 इंच पुआल या मल्च बिछाएं।',
        'सही समय: दोपहर की धूप में सिंचाई न करें; हमेशा सुबह जल्दी या शाम के समय पानी दें।',
        'संवेदनशील अवस्थाएं: फूल आने, दाना भरने और फल बनने के समय नमी की कमी न होने दें।'
      ]
    }
  },
  {
    id: 'soil-health',
    category: 'soil',
    icon: '🌱',
    badge: { en: 'Soil Care', hi: 'मृदा स्वास्थ्य' },
    title: {
      en: 'Soil Health & Balanced Fertilizer Use',
      hi: 'मृदा स्वास्थ्य एवं संतुलित उर्वरक प्रबंधन'
    },
    summary: {
      en: 'Maintain optimum soil pH (6.5–7.5), boost organic carbon, and avoid urea overuse.',
      hi: 'मिट्टी का उचित pH (6.5–7.5) बनाए रखें, जैविक खाद बढ़ाएं और यूरिया का संतुलित उपयोग करें।'
    },
    details: {
      en: [
        'Soil Health Card: Test soil every 2 years before sowing to tailor N-P-K and zinc doses accurately.',
        'pH Balance: Add agricultural lime if pH < 6.0 (acidic); add gypsum if pH > 8.0 (alkaline).',
        'Organic Matter: Mix 4–5 tonnes of well-decomposed FYM or vermicompost per acre every year.',
        'Green Manuring: Plough Dhaincha or Sunnhemp into soil at 45 days to fix natural nitrogen.'
      ],
      hi: [
        'मृदा परीक्षण: हर 2 साल में बुवाई से पहले मिट्टी जांच कराकर संतुलित N-P-K व जिंक का प्रयोग करें।',
        'pH सुधार: अम्लीय मिट्टी (pH < 6.0) में चूना और क्षारीय मिट्टी (pH > 8.0) में जिप्सम मिलाएं।',
        'जैविक खाद: प्रति वर्ष 4–5 टन सड़ी गोबर खाद या वर्मीकम्पोस्ट खेत में अवश्य मिलाएं।',
        'हरी खाद: मुख्य फसल से पहले ढैंचा या सनई उगाकर 45 दिन में खेत में पलट दें।'
      ]
    }
  },
  {
    id: 'helpline',
    category: 'helpline',
    icon: '📞',
    badge: { en: '24x7 Support', hi: 'सरकारी सहायता' },
    title: {
      en: 'Official Farmer Helplines (Tap to Call)',
      hi: 'किसान हेल्पलाइन एवं सहायता नंबर (कॉल करें)'
    },
    summary: {
      en: 'Verified Central Government toll-free numbers for crop advisory, PM-KISAN, crop insurance, and e-NAM.',
      hi: 'कृषि सलाह, पीएम-किसान, फसल बीमा और मंडी सहायता हेतु आधिकारिक टोल-फ्री नंबर।'
    },
    helplines: [
      { name: { en: 'Kisan Call Center (22 Languages)', hi: 'किसान कॉल सेंटर (निःशुल्क)' }, phone: '1800-180-1551' },
      { name: { en: 'PM-KISAN Helpline', hi: 'पीएम-किसान सहायता केंद्र' }, phone: '155261' },
      { name: { en: 'Fasal Bima Yojana (PMFBY)', hi: 'फसल बीमा दावा सहायता' }, phone: '1800-180-1111' },
      { name: { en: 'e-NAM Mandi Support', hi: 'ई-नाम (e-NAM) मंडी सहायता' }, phone: '1800-270-0224' }
    ],
    details: {
      en: [
        'Kisan Call Center operates 6:00 AM to 10:00 PM daily in regional languages.',
        'Keep your Aadhaar, bank passbook, or policy number handy when calling PM-KISAN or PMFBY.'
      ],
      hi: [
        'किसान कॉल सेंटर रोज़ सुबह 6 बजे से रात 10 बजे तक क्षेत्रीय भाषाओं में उपलब्ध है।',
        'कॉल करते समय आधार संख्या, किसान आईडी या बीमा पॉलिसी नंबर साथ रखें।'
      ]
    }
  }
];

export function renderKnowledgePage() {
  const app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(renderNavbar());

  const page = document.createElement('div');
  page.className = 'knowledge-page page-enter';

  let currentCategory = 'all';
  let searchQuery = '';
  let speakingTopicId = null;

  function stopSpeech() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    speakingTopicId = null;
  }

  function speakText(text, topicId, langCode) {
    if (!('speechSynthesis' in window)) return;
    if (speakingTopicId === topicId) {
      stopSpeech();
      updateListenButtons();
      return;
    }
    stopSpeech();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = langCode === 'hi' ? 'hi-IN' : 'en-IN';
    utter.rate = 0.95;
    speakingTopicId = topicId;
    utter.onend = () => {
      speakingTopicId = null;
      updateListenButtons();
    };
    utter.onerror = () => {
      speakingTopicId = null;
      updateListenButtons();
    };
    window.speechSynthesis.speak(utter);
    updateListenButtons();
  }

  function updateListenButtons() {
    const isHi = getCurrentLang() === 'hi';
    page.querySelectorAll('.knowledge-listen-btn').forEach((btn) => {
      const id = btn.getAttribute('data-topic-id');
      const active = speakingTopicId === id;
      btn.classList.toggle('speaking', active);
      btn.innerHTML = active
        ? `⏹️ ${isHi ? 'रोकें' : 'Stop'}`
        : `🔊 ${isHi ? 'सुनें' : 'Listen'}`;
    });
  }

  function render() {
    const isHi = getCurrentLang() === 'hi';
    const lang = isHi ? 'hi' : 'en';

    const filtered = KNOWLEDGE_TOPICS.filter((topic) => {
      const matchCategory = currentCategory === 'all' || topic.category === currentCategory;
      const titleText = (topic.title[lang] || topic.title.en).toLowerCase();
      const summaryText = (topic.summary[lang] || topic.summary.en).toLowerCase();
      const detailsText = (topic.details[lang] || topic.details.en).join(' ').toLowerCase();
      const q = searchQuery.trim().toLowerCase();
      const matchSearch = !q || titleText.includes(q) || summaryText.includes(q) || detailsText.includes(q);
      return matchCategory && matchSearch;
    });

    const quickPrompts = QUICK_AI_PROMPTS[lang] || QUICK_AI_PROMPTS.en;

    page.innerHTML = `
      <div class="container knowledge-container">
        <!-- Hero Header -->
        <div class="knowledge-hero">
          <div class="knowledge-hero-top">
            <button class="btn btn-ghost btn-sm" id="knowledge-back-btn" type="button">
              ${icon('arrow-left', 16)} ${t('back')}
            </button>
            <span class="knowledge-hero-pill">
              ${icon('book-open', 14)} ${isHi ? 'किसान ज्ञान केंद्र' : 'Farmer Advisory Hub'}
            </span>
          </div>
          <div class="knowledge-hero-main">
            <div class="knowledge-hero-icon">${icon('book-open', 28)}</div>
            <div>
              <h1 class="knowledge-hero-title">
                ${isHi ? 'कृषि ज्ञान केंद्र (Knowledge Hub)' : 'Agricultural Knowledge Hub'}
              </h1>
              <p class="knowledge-hero-subtitle">
                ${isHi
                  ? 'फसल बुवाई कैलेंडर, जैविक कीट उपचार, स्मार्ट सिंचाई और टोल-फ्री किसान हेल्पलाइन — अब सुनने की सुविधा व AI सलाह के साथ।'
                  : 'Verified Indian crop guides, organic pest recipes, smart irrigation tips, audio playback, and instant Krishi AI answers.'}
              </p>
            </div>
          </div>
        </div>

        <!-- Interactive Ask Krishi AI Assistant -->
        <section class="knowledge-ai-card" aria-label="Ask Krishi AI">
          <div class="knowledge-ai-header">
            <div class="knowledge-ai-badge">✨</div>
            <div>
              <h2>${isHi ? 'कृषि AI विशेषज्ञ से पूछें' : 'Ask Krishi AI Agronomist'}</h2>
              <p>${isHi ? 'अपनी फसल, खाद, रोग या सिंचाई का सवाल लिखें या नीचे दिए उदाहरण चुनें' : 'Type any farming question in Hindi or English, or tap a quick topic below'}</p>
            </div>
          </div>

          <form id="ask-ai-form" class="knowledge-ai-form">
            <input
              type="text"
              id="ask-ai-input"
              class="form-input knowledge-ai-input"
              placeholder="${isHi ? 'उदा: गेहूं में पहली सिंचाई कब करें? या सरसों में माहू की दवा...' : 'e.g., Best organic spray for aphids on mustard, or wheat irrigation schedule...'}"
            />
            <button type="submit" class="btn btn-primary" id="ask-ai-btn">
              ✨ ${isHi ? 'AI सलाह पाएं' : 'Ask AI'}
            </button>
          </form>

          <div class="knowledge-quick-prompts">
            <span class="quick-prompt-label">${isHi ? 'त्वरित सवाल:' : 'Quick questions:'}</span>
            ${quickPrompts.map((prompt) => `
              <button type="button" class="quick-prompt-chip" data-prompt="${escapeHtml(prompt)}">
                ${escapeHtml(prompt)}
              </button>
            `).join('')}
          </div>

          <div id="ask-ai-answer" class="knowledge-ai-answer" style="display:none"></div>
        </section>

        <!-- Search & Category Filter Toolbar -->
        <div class="knowledge-toolbar">
          <div class="knowledge-search-wrap">
            <span class="knowledge-search-icon">${icon('search', 17)}</span>
            <input
              type="text"
              id="knowledge-search"
              class="form-input knowledge-search-input"
              placeholder="${isHi ? 'विषय, फसल या कीट खोजें...' : 'Search crops, pest control, irrigation, helplines...'}"
              value="${escapeHtml(searchQuery)}"
            />
          </div>

          <div class="knowledge-filter-tabs">
            <button type="button" class="k-tab ${currentCategory === 'all' ? 'active' : ''}" data-cat="all">
              ${isHi ? 'सभी विषय' : 'All'} (${KNOWLEDGE_TOPICS.length})
            </button>
            <button type="button" class="k-tab ${currentCategory === 'calendar' ? 'active' : ''}" data-cat="calendar">
              🗓️ ${isHi ? 'फसल व बुवाई' : 'Crops & Calendar'}
            </button>
            <button type="button" class="k-tab ${currentCategory === 'pest' ? 'active' : ''}" data-cat="pest">
              🌿 ${isHi ? 'कीट नियंत्रण' : 'Pest Control'}
            </button>
            <button type="button" class="k-tab ${currentCategory === 'water' ? 'active' : ''}" data-cat="water">
              💧 ${isHi ? 'सिंचाई' : 'Water'}
            </button>
            <button type="button" class="k-tab ${currentCategory === 'soil' ? 'active' : ''}" data-cat="soil">
              🌱 ${isHi ? 'मिट्टी स्वास्थ्य' : 'Soil Health'}
            </button>
            <button type="button" class="k-tab ${currentCategory === 'helpline' ? 'active' : ''}" data-cat="helpline">
              📞 ${isHi ? 'हेल्पलाइन' : 'Helplines'}
            </button>
          </div>
        </div>

        <!-- Guides Grid -->
        <div class="knowledge-grid">
          ${filtered.length ? filtered.map((topic) => `
            <article class="knowledge-card">
              <div class="knowledge-card-top">
                <div class="knowledge-card-title-row">
                  <span class="knowledge-card-emoji">${topic.icon}</span>
                  <div>
                    <span class="knowledge-topic-badge">${escapeHtml(topic.badge[lang] || topic.badge.en)}</span>
                    <h3>${escapeHtml(topic.title[lang] || topic.title.en)}</h3>
                  </div>
                </div>
                <button
                  type="button"
                  class="knowledge-listen-btn ${speakingTopicId === topic.id ? 'speaking' : ''}"
                  data-topic-id="${topic.id}"
                  title="${isHi ? 'ऑडियो सुनें' : 'Listen to guide'}"
                >
                  ${speakingTopicId === topic.id ? `⏹️ ${isHi ? 'रोकें' : 'Stop'}` : `🔊 ${isHi ? 'सुनें' : 'Listen'}`}
                </button>
              </div>

              <p class="knowledge-card-summary">
                ${escapeHtml(topic.summary[lang] || topic.summary.en)}
              </p>

              ${topic.helplines?.length ? `
                <div class="knowledge-helpline-grid">
                  ${topic.helplines.map((h) => `
                    <a class="helpline-call-chip" href="tel:${escapeHtml(h.phone.replace(/[^0-9+]/g, ''))}">
                      <span class="helpline-name">${escapeHtml(h.name[lang] || h.name.en)}</span>
                      <strong class="helpline-num">📞 ${escapeHtml(h.phone)}</strong>
                    </a>
                  `).join('')}
                </div>
              ` : ''}

              <div class="knowledge-card-points">
                <h4>${isHi ? 'मुख्य बिंदु एवं व्यावहारिक सलाह' : 'Practical Action Steps'}</h4>
                <ul>
                  ${(topic.details[lang] || topic.details.en).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
                </ul>
              </div>
            </article>
          `).join('') : `
            <div class="knowledge-empty card">
              <div style="font-size:2.5rem;margin-bottom:0.5rem">🌾</div>
              <h3>${isHi ? 'कोई जानकारी नहीं मिली' : 'No matching guides found'}</h3>
              <p>${isHi ? 'कृपया कोई अन्य शब्द खोजें या ऊपर कृषि AI से पूछें।' : 'Try a different keyword or ask Krishi AI above.'}</p>
            </div>
          `}
        </div>
      </div>
    `;

    page.querySelector('#knowledge-back-btn')?.addEventListener('click', () => {
      stopSpeech();
      window.history.back();
    });

    const searchInput = page.querySelector('#knowledge-search');
    searchInput?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render();
      const updatedInput = page.querySelector('#knowledge-search');
      if (updatedInput) {
        updatedInput.focus();
        updatedInput.setSelectionRange(searchQuery.length, searchQuery.length);
      }
    });

    const askForm = page.querySelector('#ask-ai-form');
    const askInput = page.querySelector('#ask-ai-input');
    const askBtn = page.querySelector('#ask-ai-btn');
    const askAnswer = page.querySelector('#ask-ai-answer');

    async function submitAiQuery(queryText) {
      const q = String(queryText || '').trim();
      if (!q) return;

      askBtn.disabled = true;
      askBtn.textContent = isHi ? 'सोच रहा है...' : 'Thinking...';
      askAnswer.style.display = 'block';
      askAnswer.innerHTML = `<div style="display:flex;align-items:center;gap:0.6rem"><span class="spinner spinner-sm"></span> <span>${isHi ? 'कृषि AI विशेषज्ञ सलाह तैयार कर रहा है...' : 'Consulting Krishi AI agronomist...'}</span></div>`;

      try {
        const res = await fetch(`${getApiBaseUrl()}/api/voice/query`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: q, lang })
        });
        const json = await res.json();
        if (json.ok && json.data) {
          const ans = json.data;
          const answerText = String(ans.answer || '');
          const points = Array.isArray(ans.keyPoints) ? ans.keyPoints : [];
          askAnswer.innerHTML = `
            <div class="ai-answer-header">
              <strong>🌾 ${isHi ? 'कृषि AI सलाह:' : 'Krishi AI Advisory:'}</strong>
              <button type="button" class="knowledge-listen-btn" id="ai-answer-listen">🔊 ${isHi ? 'सुनें' : 'Listen'}</button>
            </div>
            <p class="ai-answer-text">${escapeHtml(answerText)}</p>
            ${points.length ? `
              <div class="ai-answer-points-title">${isHi ? 'मुख्य बातें:' : 'Key Action Points:'}</div>
              <ul class="ai-answer-points">
                ${points.map((kp) => `<li>${escapeHtml(String(kp))}</li>`).join('')}
              </ul>
            ` : ''}
          `;
          page.querySelector('#ai-answer-listen')?.addEventListener('click', () => {
            speakText(`${answerText} ${points.join('. ')}`, '__ai_answer__', lang);
          });
        } else {
          askAnswer.innerHTML = `<span style="color:var(--red-500)">⚠️ ${escapeHtml(json.message || 'Could not answer query.')}</span>`;
        }
      } catch {
        askAnswer.innerHTML = `<span style="color:var(--red-500)">⚠️ ${isHi ? 'सर्वर से संपर्क नहीं हो सका।' : 'Connection error.'}</span>`;
      } finally {
        askBtn.disabled = false;
        askBtn.textContent = `✨ ${isHi ? 'AI सलाह पाएं' : 'Ask AI'}`;
      }
    }

    askForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      submitAiQuery(askInput?.value);
    });

    page.querySelectorAll('.quick-prompt-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const q = chip.getAttribute('data-prompt') || '';
        if (askInput) askInput.value = q;
        submitAiQuery(q);
      });
    });

    page.querySelectorAll('.knowledge-listen-btn[data-topic-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-topic-id');
        const topic = KNOWLEDGE_TOPICS.find((item) => item.id === id);
        if (!topic) return;
        const text = [
          topic.title[lang] || topic.title.en,
          topic.summary[lang] || topic.summary.en,
          ...(topic.details[lang] || topic.details.en)
        ].join('. ');
        speakText(text, id, lang);
      });
    });

    page.querySelectorAll('.k-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentCategory = btn.getAttribute('data-cat') || 'all';
        render();
      });
    });
  }

  window.addEventListener('hashchange', stopSpeech, { once: true });

  render();
  app.appendChild(page);
}
