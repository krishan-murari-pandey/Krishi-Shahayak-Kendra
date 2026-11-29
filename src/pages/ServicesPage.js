// ============================================================
// Services Hub Page — Krishi Sahayak Kendra
// All digital farming tools and AI services in one hub
// ============================================================
import { navigate } from '../router.js';
import { t, getCurrentLang } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { icon } from '../components/icons.js';

export function renderServicesPage() {
  const app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(renderNavbar());

  const page = document.createElement('div');
  page.className = 'services-page page-enter';

  const isHi = getCurrentLang() === 'hi';

  const services = [
    {
      icon: 'trending-up',
      title: isHi ? 'AI फसल मूल्य अनुमान' : 'AI Crop Price Predictor',
      desc: isHi ? 'मंडी रुझान और ऐतिहासिक आंकड़ों के आधार पर अपनी फसल का सही भाव जानें।' : 'Predict fair mandi prices using historical crop arrivals and quality parameters.',
      route: '/price-predictor',
      color: 'green'
    },
    {
      icon: 'beaker',
      title: isHi ? 'मृदा स्वास्थ्य विश्लेषण' : 'Soil Health & Crop Advisory',
      desc: isHi ? 'मिट्टी के प्रकार, pH और नमी के अनुसार सबसे उपयुक्त फसल और खाद की सलाह पाएं।' : 'Analyze field soil parameters and receive tailored crop and nutrient advice.',
      route: '/soil-analysis',
      color: 'earth'
    },
    {
      icon: 'bug',
      title: isHi ? 'फसल रोग निदान' : 'Crop Disease Detector',
      desc: isHi ? 'पत्ती की तस्वीर से फसल में लगे कीट या फंगल रोग की त्वरित पहचान और उपचार।' : 'Instant leaf disease diagnosis and treatment steps powered by real-time AI.',
      route: '/disease-detector',
      color: 'red'
    },
    {
      icon: 'store',
      title: isHi ? 'किसान मार्केटप्लेस' : 'Kisan Marketplace',
      desc: isHi ? 'सीधे किसानों से प्रमाणित फसलें और बीज खरीदें या अपनी उपज बेचें।' : 'Browse farm-fresh listings or connect directly with certified agricultural sellers.',
      route: '/buyer',
      color: 'amber'
    },
    {
      icon: 'cloud-sun',
      title: isHi ? 'मौसम एवं कृषि पूर्वानुमान' : 'Weather & Hyperlocal Forecast',
      desc: isHi ? 'अगले 5 दिनों का सटीक मौसम, वर्षा संभावना एवं छिड़काव परामर्श।' : 'Hyperlocal precipitation and temperature forecasts with spray advisories.',
      route: '/weather',
      color: 'sky'
    },
    {
      icon: 'landmark',
      title: isHi ? 'सरकारी योजनाएं' : 'Government Schemes',
      desc: isHi ? 'पीएम-किसान, फसल बीमा एवं राज्य कृषि सब्सिडी योजनाओं की पूरी जानकारी।' : 'Explore central and state agricultural subsidies, PM-KISAN, and PMFBY schemes.',
      route: '/schemes',
      color: 'blue'
    },
    {
      icon: 'book-open',
      title: isHi ? 'कृषि ज्ञान केंद्र' : 'Knowledge Hub',
      desc: isHi ? 'बुवाई कैलेंडर, जैविक कीटनाशक निर्माण एवं हेल्पलाइन नंबर।' : 'Seasonal crop calendar, organic pest management, and helpline contacts.',
      route: '/knowledge',
      color: 'green'
    },
    {
      icon: 'cpu',
      title: isHi ? 'स्मार्ट IoT सिंचाई डैशबोर्ड' : 'Smart IoT Irrigation',
      desc: isHi ? 'खेत में लगे सेंसर से मिट्टी की नमी, तापमान और पंप की लाइव निगरानी।' : 'Monitor live soil telemetry and safe irrigation controls with ESP32 integration.',
      route: '/iot',
      color: 'blue'
    },
    {
      icon: 'mic',
      title: isHi ? 'आवाज सहायक (Voice Assistant)' : 'Voice Assistant',
      desc: isHi ? 'अपनी क्षेत्रीय भाषा में बोलकर कृषि संबंधी सवालों के सीधे जवाब पाएं।' : 'Ask agricultural questions hands-free in your preferred regional language.',
      route: '/voice',
      color: 'amber'
    }
  ];

  page.innerHTML = `
    <div class="container" style="padding-top:2.5rem;padding-bottom:3.5rem">
      <div class="ai-page-header" style="margin-bottom:2rem">
        <button class="btn btn-ghost btn-sm" id="services-back-btn">${t('back')}</button>
        <div class="ai-icon-big" style="background:rgba(79,143,55,0.15);color:var(--green-600)">🌾</div>
        <div class="page-title-block">
          <h1 style="font-size:1.85rem;margin-bottom:0.35rem">
            ${isHi ? 'कृषि सेवाएं एवं डिजिटल समाधान' : 'Agricultural Services & Digital Tools'}
          </h1>
          <p style="color:var(--text-secondary);font-size:0.95rem;margin:0">
            ${isHi ? 'भारतीय किसानों और खरीदारों के लिए आधुनिक AI, मौसम, IoT और मार्केटप्लेस टूल्स।' : 'Modern AI, market analytics, weather advisories, and IoT tools for Indian agriculture.'}
          </p>
        </div>
      </div>

      <div class="hp-features-grid" style="margin-top:1.5rem">
        ${services.map((s) => `
          <div class="hp-feature-card hp-feature--${s.color}" data-route="${s.route}" style="cursor:pointer">
            <div class="hp-feature-icon">${icon(s.icon, 24)}</div>
            <h3>${s.title}</h3>
            <p>${s.desc}</p>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  page.querySelector('#services-back-btn')?.addEventListener('click', () => {
    window.history.back();
  });

  page.querySelectorAll('.hp-feature-card').forEach((card) => {
    card.addEventListener('click', () => {
      const route = card.getAttribute('data-route');
      if (route) navigate(route);
    });
  });

  app.appendChild(page);
}
