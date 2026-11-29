// ============================================================
// Knowledge Hub Page — Krishi Sahayak Kendra
// Comprehensive agricultural knowledge base, crop guides & best practices
// ============================================================
import { navigate } from '../router.js';
import { t, getCurrentLang } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { getApiBaseUrl } from '../store.js';

const KNOWLEDGE_TOPICS = [
  {
    id: 'crop-calendar',
    category: 'calendar',
    icon: '🗓️',
    title: {
      en: 'Indian Crop Seasons & Sowing Calendar',
      hi: 'भारतीय फसल मौसम एवं बुवाई कैलेंडर'
    },
    summary: {
      en: 'Understand Kharif, Rabi, and Zaid seasons, optimum sowing dates, and ideal harvesting windows.',
      hi: 'खरीफ, रबी और जायद फसलों की सही बुवाई तिथियां, खाद प्रबंधन और कटाई का समय।'
    },
    details: {
      en: [
        'Kharif (Monsoon): Sown in June–July with monsoon onset (Paddy, Maize, Cotton, Soybean, Groundnut). Harvested in September–October.',
        'Rabi (Winter): Sown in October–November as temperatures drop (Wheat, Mustard, Gram/Chana, Barley, Peas). Harvested in March–April.',
        'Zaid (Summer): Sown in March–April between Rabi and Kharif (Watermelon, Cucumber, Muskmelon, Bitter Gourd, Fodder crops). Harvested in May–June.',
        'Seed Treatment: Always treat seeds with Trichoderma viride (4-5g/kg) or Rhizobium before sowing to prevent seed-borne diseases.'
      ],
      hi: [
        'खरीफ (मानसून): जून-जुलाई में मानसूनी बारिश के साथ बुवाई (धान, मक्का, कपास, सोयाबीन, मूंगफली)। सितंबर-अक्टूबर में कटाई।',
        'रबी (सर्दियां): अक्टूबर-नवंबर में तापमान गिरने पर बुवाई (गेहूं, सरसों, चना, जौ, मटर)। मार्च-अप्रैल में कटाई।',
        'जायद (गर्मी): मार्च-अप्रैल में बुवाई (तरबूज, खीरा, खरबूजा, करेला, मूंग, हरा चारा)। मई-जून में कटाई।',
        'बीज उपचार: बुवाई से पहले बीजों को ट्राइकोडर्मा विरिडी (4-5 ग्राम/किग्रा) या राइजोबियम से अवश्य उपचारित करें।'
      ]
    }
  },
  {
    id: 'organic-pest',
    category: 'pest',
    icon: '🌿',
    title: {
      en: 'Natural & Organic Pest Management',
      hi: 'जैविक एवं प्राकृतिक कीट नियंत्रण'
    },
    summary: {
      en: 'Low-cost homemade organic sprays like Neem Oil, Dashparni Ark, and Jeevamrut to manage insects without harmful chemicals.',
      hi: 'नीम तेल, दशपर्णी अर्क और जीवामृत जैसे प्राकृतिक घोल बनाकर हानिकारक रसायनों के बिना कीटों का नियंत्रण करें।'
    },
    details: {
      en: [
        'Neem Oil Spray: Mix 5ml pure cold-pressed Neem Oil + 1ml mild liquid soap in 1 litre water. Spray early morning or late evening for aphids, whiteflies, and caterpillars.',
        'Jeevamrut Preparation: 10kg cow dung + 10L cow urine + 2kg jaggery + 2kg gram flour + handful fertile soil in 200L water. Ferment for 48 hours; apply via irrigation.',
        'Yellow & Blue Sticky Traps: Install 10-12 traps per acre to naturally monitor and trap whiteflies, thrips, and leaf miners.',
        'Pheromone Traps: Install 5 pheromone traps per acre for early detection and trapping of bollworms and stem borers.'
      ],
      hi: [
        'नीम तेल का छिड़काव: 5 मिली शुद्ध नीम तेल + 1 मिली तरल साबुन 1 लीटर पानी में घोलें। माहू, सफेद मक्खी और सुंडी के लिए सुबह या शाम को छिड़कें।',
        'जीवामृत निर्माण: 10 किलो देशी गाय का गोबर + 10 लीटर गोमूत्र + 2 किलो गुड़ + 2 किलो बेसन + मुट्ठी भर खेत की मिट्टी को 200 लीटर पानी में 48 घंटे किण्वित करें।',
        'पीले एवं नीले चिपचिपे ट्रैप: सफेद मक्खी, थ्रिप्स और कीटों को पकड़ने के लिए प्रति एकड़ 10-12 ट्रैप लगाएं।',
        'फेरोमोन ट्रैप: तना छेदक और इल्लियों की रोकथाम के लिए प्रति एकड़ 5 फेरोमोन ट्रैप लगाएं।'
      ]
    }
  },
  {
    id: 'water-management',
    category: 'water',
    icon: '💧',
    title: {
      en: 'Smart Water Management & Drip Irrigation',
      hi: 'स्मार्ट जल प्रबंधन एवं ड्रिप सिंचाई'
    },
    summary: {
      en: 'Save up to 60% water while boosting crop yield with precise drip scheduling and mulching.',
      hi: 'ड्रिप सिंचाई और मल्चिंग की मदद से 60% तक पानी की बचत करें और फसल पैदावार बढ़ाएं।'
    },
    details: {
      en: [
        'Drip Irrigation Benefits: Direct delivery of water and dissolved nutrients directly to roots, eliminating evaporation loss and weed growth.',
        'Mulching: Spread a 25-micron plastic mulch or 3-inch straw layer around root zones to retain soil moisture and regulate ground temperature.',
        'Irrigation Scheduling: Avoid midday watering. Irrigate during dawn or dusk to minimize evaporative loss.',
        'Critical Moisture Stages: Ensure sufficient soil moisture during flowering, pod/ear formation, and grain filling stages.'
      ],
      hi: [
        'ड्रिप सिंचाई के लाभ: पानी और उर्वरक सीधे पौधों की जड़ों तक पहुंचते हैं, जिससे वाष्पीकरण रुकता है और खरपतवार नहीं पनपते।',
        'मल्चिंग (पलवार): मिट्टी की नमी बनाए रखने और तापमान संतुलित करने के लिए 25 माइक्रोन प्लास्टिक या 3 इंच पुआल की परत बिछाएं।',
        'सिंचाई का समय: दोपहर की कड़ी धूप में पानी देने से बचें। हमेशा सुबह या शाम के समय सिंचाई करें।',
        'संवेदनशील अवस्थाएं: फूल आने, दाना बनने और फल विकास के समय खेत में नमी की कमी न होने दें।'
      ]
    }
  },
  {
    id: 'soil-health',
    category: 'soil',
    icon: '🌱',
    title: {
      en: 'Soil Health & Fertilizer Management',
      hi: 'मृदा स्वास्थ्य एवं संतुलित उर्वरक प्रबंधन'
    },
    summary: {
      en: 'Maintain optimum soil pH (6.5–7.5), replenish organic carbon, and practice balanced NPK fertilization.',
      hi: 'मिट्टी का उचित pH (6.5–7.5) बनाए रखें, जैविक कार्बन बढ़ाएं और संतुलित खाद प्रबंधन अपनाएं।'
    },
    details: {
      en: [
        'Soil Testing: Conduct soil health card tests every 2 years before the sowing season.',
        'Soil pH Correction: For acidic soils (pH < 6.0), apply agricultural lime; for alkaline/sodic soils (pH > 8.0), apply gypsum.',
        'Organic Carbon: Apply 4–5 tonnes of well-rotted FYM (Farmyard Manure) or vermicompost per acre annually.',
        'Green Manuring: Grow and incorporate green manure crops like Dhaincha (Sesbania) or Sunnhemp before planting major crops.'
      ],
      hi: [
        'मृदा परीक्षण: प्रत्येक 2 वर्ष में बुवाई से पहले अपने खेत की मिट्टी की जांच करवाएं और स्वाइल हेल्थ कार्ड प्राप्त करें।',
        'pH सुधार: अम्लीय मिट्टी (pH < 6.0) में चूना डालें; क्षारीय मिट्टी (pH > 8.0) में जिप्सम का प्रयोग करें।',
        'जैविक कार्बन: प्रति वर्ष प्रति एकड़ 4-5 टन सड़ी हुई गोबर की खाद (FYM) या केंचुआ खाद (वर्मीकम्पोस्ट) डालें।',
        'हरी खाद: मुख्य फसल से पहले ढैंचा या सनई जैसी हरी खाद वाली फसलें उगाकर खेत में पलटें।'
      ]
    }
  },
  {
    id: 'helpline',
    category: 'helpline',
    icon: '📞',
    title: {
      en: 'Farmer Helplines & Government Portals',
      hi: 'किसान हेल्पलाइन एवं सरकारी सहायता केंद्र'
    },
    summary: {
      en: 'Direct contact numbers for expert agronomist guidance, weather advisories, and welfare scheme support.',
      hi: 'कृषि विशेषज्ञों, मौसम सलाह और सरकारी योजनाओं की सहायता हेतु आधिकारिक टोल-फ्री संपर्क नंबर।'
    },
    details: {
      en: [
        'Kisan Call Center: 1800-180-1551 (Toll-Free, 6:00 AM to 10:00 PM, 22 Indian languages).',
        'PM-KISAN Helpline: 155261 / 011-24300606 (Direct installment queries).',
        'Pradhan Mantri Fasal Bima Yojana (PMFBY): 1800-180-1111 (Crop insurance claim assistance).',
        'National Agriculture Market (e-NAM): 1800-270-0224 (Online mandi trading support).'
      ],
      hi: [
        'किसान कॉल सेंटर: 1800-180-1551 (निःशुल्क टोल-फ्री, सुबह 6 से रात 10 बजे तक, 22 भाषाओं में उपलब्ध)।',
        'पीएम-किसान हेल्पलाइन: 155261 / 011-24300606 (किस्त एवं बैंक खाते संबंधी सहायता)।',
        'प्रधानमंत्री फसल बीमा योजना (PMFBY): 1800-180-1111 (फसल नुकसान एवं बीमा दावा सहायता)।',
        'राष्ट्रीय कृषि बाजार (e-NAM): 1800-270-0224 (ऑनलाइन मंडी बिक्री एवं मूल्य सहायता)।'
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

  function render() {
    const isHi = getCurrentLang() === 'hi';
    const lang = isHi ? 'hi' : 'en';

    const filtered = KNOWLEDGE_TOPICS.filter((topic) => {
      const matchCategory = currentCategory === 'all' || topic.category === currentCategory;
      const titleText = topic.title[lang] || topic.title.en;
      const summaryText = topic.summary[lang] || topic.summary.en;
      const matchSearch = !searchQuery ||
        titleText.toLowerCase().includes(searchQuery.toLowerCase()) ||
        summaryText.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSearch;
    });

    page.innerHTML = `
      <div class="container" style="padding-top:2rem;padding-bottom:3rem">
        <div class="ai-page-header" style="margin-bottom:1.75rem">
          <button class="btn btn-ghost btn-sm" id="knowledge-back-btn">${t('back')}</button>
          <div class="ai-icon-big" style="background:rgba(16,185,129,0.12);color:var(--green-500)">📚</div>
          <div class="page-title-block">
            <h1 style="font-size:1.75rem;margin-bottom:0.35rem">
              ${isHi ? 'कृषि ज्ञान केंद्र (Knowledge Hub)' : 'Agricultural Knowledge Hub'}
            </h1>
            <p style="color:var(--text-secondary);font-size:0.95rem;margin:0">
              ${isHi ? 'भारतीय किसानों के लिए मौसम कैलेंडर, जैविक कीट नियंत्रण, जल प्रबंधन एवं सरकारी हेल्पलाइन।' : 'Essential crop guides, organic pest control, smart irrigation techniques, and government helplines.'}
            </p>
          </div>
        </div>

        <!-- Interactive Ask Krishi AI Assistant Bar -->
        <div class="card" style="margin-bottom:1.5rem;background:linear-gradient(135deg, rgba(34,197,94,0.08) 0%, rgba(59,130,246,0.08) 100%);border:1px solid rgba(34,197,94,0.25);border-radius:12px;padding:1.25rem">
          <div style="display:flex;align-items:center;gap:0.75rem;margin-bottom:0.75rem">
            <span style="font-size:1.6rem">🤖</span>
            <div>
              <h3 style="margin:0;font-size:1.05rem;color:var(--text-primary)">
                ${isHi ? 'कृषि AI से सीधे पूछें' : 'Ask Krishi AI Assistant'}
              </h3>
              <p style="margin:0;font-size:0.82rem;color:var(--text-secondary)">
                ${isHi ? 'फसल, खाद, रोग नियंत्रण या सिंचाई पर कोई भी सवाल पूछें' : 'Ask any question about crops, fertilizers, pest control, or irrigation'}
              </p>
            </div>
          </div>
          <form id="ask-ai-form" style="display:flex;gap:0.5rem;flex-wrap:wrap">
            <input type="text" id="ask-ai-input" class="input" style="flex:1;min-width:260px" placeholder="${isHi ? 'उदा: गेहूं में पहली सिंचाई कब करें? या कपास में कीट नियंत्रण...' : 'e.g., When to do first irrigation in wheat? Or pest control in cotton...'}" />
            <button type="submit" class="btn btn-primary" id="ask-ai-btn" style="white-space:nowrap">
              ✨ ${isHi ? 'पूछें' : 'Ask AI'}
            </button>
          </form>
          <div id="ask-ai-answer" style="display:none;margin-top:1rem;padding:1rem;background:var(--surface);border-radius:8px;border-left:4px solid var(--green-600);font-size:0.9rem;line-height:1.6;color:var(--text-primary)"></div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;margin-bottom:1.5rem">
          <input
            type="text"
            id="knowledge-search"
            class="input"
            style="flex:1;min-width:260px"
            placeholder="${isHi ? '🔍 विषय या फसल खोजें...' : '🔍 Search farming guides...'}"
            value="${searchQuery}"
          />
          <div class="filter-tabs" style="display:flex;gap:0.5rem;flex-wrap:wrap">
            <button class="btn btn-sm ${currentCategory === 'all' ? 'btn-primary' : 'btn-ghost'}" data-cat="all">
              ${isHi ? 'सभी विषय' : 'All Topics'}
            </button>
            <button class="btn btn-sm ${currentCategory === 'calendar' ? 'btn-primary' : 'btn-ghost'}" data-cat="calendar">
              🗓️ ${isHi ? 'फसल कैलेंडर' : 'Crop Calendar'}
            </button>
            <button class="btn btn-sm ${currentCategory === 'pest' ? 'btn-primary' : 'btn-ghost'}" data-cat="pest">
              🌿 ${isHi ? 'कीट नियंत्रण' : 'Pest Control'}
            </button>
            <button class="btn btn-sm ${currentCategory === 'water' ? 'btn-primary' : 'btn-ghost'}" data-cat="water">
              💧 ${isHi ? 'जल प्रबंधन' : 'Water'}
            </button>
            <button class="btn btn-sm ${currentCategory === 'soil' ? 'btn-primary' : 'btn-ghost'}" data-cat="soil">
              🌱 ${isHi ? 'मिट्टी स्वास्थ्य' : 'Soil Health'}
            </button>
            <button class="btn btn-sm ${currentCategory === 'helpline' ? 'btn-primary' : 'btn-ghost'}" data-cat="helpline">
              📞 ${isHi ? 'हेल्पलाइन' : 'Helplines'}
            </button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(320px, 1fr));gap:1.25rem">
          ${filtered.length ? filtered.map((topic) => `
            <div class="card knowledge-card" style="display:flex;flex-direction:column;justify-content:space-between">
              <div>
                <div style="display:flex;align-items:center;gap:0.75rem;margin-bottom:0.75rem">
                  <span style="font-size:1.8rem">${topic.icon}</span>
                  <h3 style="font-size:1.1rem;margin:0;color:var(--text-primary)">
                    ${topic.title[lang] || topic.title.en}
                  </h3>
                </div>
                <p style="font-size:0.875rem;color:var(--text-secondary);line-height:1.55;margin-bottom:1rem">
                  ${topic.summary[lang] || topic.summary.en}
                </p>
                <div style="border-top:1px solid var(--border);padding-top:0.75rem">
                  <h4 style="font-size:0.75rem;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-muted);margin:0 0 0.5rem 0">
                    ${isHi ? 'मुख्य बिंदु एवं सलाह' : 'Key Recommendations'}
                  </h4>
                  <ul style="margin:0;padding-left:1.15rem;font-size:0.85rem;color:var(--text-secondary);line-height:1.65">
                    ${(topic.details[lang] || topic.details.en).map((item) => `<li>${item}</li>`).join('')}
                  </ul>
                </div>
              </div>
            </div>
          `).join('') : `
            <div class="card" style="grid-column:1/-1;text-align:center;padding:3rem 1rem">
              <div style="font-size:2.5rem;margin-bottom:0.5rem">🌾</div>
              <h3>${isHi ? 'कोई जानकारी नहीं मिली' : 'No guides found'}</h3>
              <p style="color:var(--text-secondary);font-size:0.9rem">${isHi ? 'कृपया अन्य खोज शब्द का प्रयास करें।' : 'Try searching with different keywords.'}</p>
            </div>
          `}
        </div>
      </div>
    `;

    page.querySelector('#knowledge-back-btn')?.addEventListener('click', () => {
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

    askForm?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const q = askInput?.value?.trim();
      if (!q) return;

      askBtn.disabled = true;
      askBtn.textContent = isHi ? 'सोच रहा है...' : 'Thinking...';
      askAnswer.style.display = 'block';
      askAnswer.innerHTML = `<div style="display:flex;align-items:center;gap:0.5rem"><span class="spinner spinner-sm"></span> <span>${isHi ? 'AI विशेषज्ञ से सलाह ली जा रही है...' : 'Consulting Krishi AI agronomist...'}</span></div>`;

      try {
        const res = await fetch(`${getApiBaseUrl()}/api/voice/query`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: q, lang })
        });
        const json = await res.json();
        if (json.ok && json.data) {
          const ans = json.data;
          askAnswer.innerHTML = `
            <div style="margin-bottom:0.5rem;font-weight:600;color:var(--green-700)">🌾 Krishi AI Advisory:</div>
            <div style="margin-bottom:0.75rem">${ans.answer || ''}</div>
            ${ans.keyPoints?.length ? `
              <div style="font-size:0.82rem;font-weight:600;margin-bottom:0.25rem;color:var(--text-muted)">${isHi ? 'मुख्य बातें:' : 'Key Points:'}</div>
              <ul style="margin:0 0 0.5rem 1.25rem;padding:0">
                ${ans.keyPoints.map(kp => `<li>${kp}</li>`).join('')}
              </ul>
            ` : ''}
          `;
        } else {
          askAnswer.innerHTML = `<span style="color:var(--red-500)">⚠️ ${json.message || 'Could not answer query.'}</span>`;
        }
      } catch (err) {
        askAnswer.innerHTML = `<span style="color:var(--red-500)">⚠️ ${isHi ? 'कनेक्शन में समस्या आई।' : 'Connection error.'}</span>`;
      } finally {
        askBtn.disabled = false;
        askBtn.textContent = `✨ ${isHi ? 'पूछें' : 'Ask AI'}`;
      }
    });

    page.querySelectorAll('.filter-tabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentCategory = btn.getAttribute('data-cat') || 'all';
        render();
      });
    });
  }

  render();
  app.appendChild(page);
}
