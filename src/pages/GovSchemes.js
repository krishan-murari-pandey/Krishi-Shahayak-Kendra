// ============================================================
// Government Schemes Page — Krishi Sahayak Kendra
// ============================================================
import { t, getCurrentLang } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { markSchemeApplied, getAppliedSchemes } from '../api/schemes.js';
import { showToast } from '../components/Toast.js';

// Static schemes data bundled with frontend for offline capability
const GOV_SCHEMES = [
  { id: 'pm-kisan', nameEn: 'PM-KISAN Samman Nidhi', nameHi: 'प्रधानमंत्री किसान सम्मान निधि', category: 'income_support', benefit: '₹6,000/year in 3 installments', benefitHi: 'प्रति वर्ष ₹6,000 (3 किस्तों में)', eligibility: 'All land-holding farmer families', eligibilityHi: 'सभी भूमिधारक किसान परिवार', applyUrl: 'https://pmkisan.gov.in', icon: '💰', ministry: 'Dept. of Agriculture' },
  { id: 'pm-fasal-bima', nameEn: 'PM Fasal Bima Yojana (PMFBY)', nameHi: 'प्रधानमंत्री फसल बीमा योजना', category: 'insurance', benefit: 'Crop insurance at 2% premium (Kharif), 1.5% (Rabi)', benefitHi: '2% प्रीमियम पर फसल बीमा (खरीफ), 1.5% (रबी)', eligibility: 'All farmers growing notified crops', eligibilityHi: 'अधिसूचित फसल उगाने वाले सभी किसान', applyUrl: 'https://pmfby.gov.in', icon: '🛡️', ministry: 'Dept. of Agriculture' },
  { id: 'kisan-credit-card', nameEn: 'Kisan Credit Card (KCC)', nameHi: 'किसान क्रेडिट कार्ड', category: 'credit', benefit: 'Short-term crop loans at just 4% interest', benefitHi: 'केवल 4% ब्याज पर अल्पकालिक फसल ऋण', eligibility: 'All farmers, fishers, animal husbandry farmers', eligibilityHi: 'किसान, मछुआरे, पशुपालक किसान', applyUrl: 'https://www.nabard.org/content1.aspx?id=591', icon: '💳', ministry: 'NABARD / Finance' },
  { id: 'soil-health-card', nameEn: 'Soil Health Card Scheme', nameHi: 'मृदा स्वास्थ्य कार्ड योजना', category: 'advisory', benefit: 'Free soil testing + crop-wise fertilizer guide', benefitHi: 'मुफ्त मिट्टी परीक्षण + उर्वरक सिफारिश', eligibility: 'All farmers', eligibilityHi: 'सभी किसान', applyUrl: 'https://soilhealth.dac.gov.in', icon: '🌱', ministry: 'Dept. of Agriculture' },
  { id: 'enam', nameEn: 'eNAM (National Agriculture Market)', nameHi: 'राष्ट्रीय कृषि बाजार (eNAM)', category: 'market', benefit: 'Sell crops online to buyers across India', benefitHi: 'भारत भर के खरीदारों को ऑनलाइन फसल बेचें', eligibility: 'All farmers with eNAM registration', eligibilityHi: 'eNAM पंजीकरण वाले सभी किसान', applyUrl: 'https://enam.gov.in', icon: '🏪', ministry: 'Dept. of Agriculture' },
  { id: 'pmksy', nameEn: 'PM Krishi Sinchai Yojana (PMKSY)', nameHi: 'प्रधानमंत्री कृषि सिंचाई योजना', category: 'irrigation', benefit: 'Up to 55% subsidy on micro-irrigation (drip/sprinkler)', benefitHi: 'सूक्ष्म सिंचाई पर 55% तक सब्सिडी', eligibility: 'All farmers, priority to small & marginal', eligibilityHi: 'सभी किसान, लघु और सीमांत को प्राथमिकता', applyUrl: 'https://pmksy.gov.in', icon: '💧', ministry: 'Ministry of Jal Shakti' },
  { id: 'aif', nameEn: 'Agriculture Infrastructure Fund (AIF)', nameHi: 'कृषि अवसंरचना कोष', category: 'infrastructure', benefit: '₹1 Lakh Cr financing at 3% interest subvention', benefitHi: '3% ब्याज सब्सिडी पर ₹1 लाख करोड़ वित्तपोषण', eligibility: 'Farmers, FPOs, SHGs, cooperatives', eligibilityHi: 'किसान, FPO, SHG, सहकारी समितियां', applyUrl: 'https://agriinfra.dac.gov.in', icon: '🏗️', ministry: 'Dept. of Agriculture' },
  { id: 'nfsm', nameEn: 'National Food Security Mission (NFSM)', nameHi: 'राष्ट्रीय खाद्य सुरक्षा मिशन', category: 'subsidy', benefit: 'Subsidized seeds, fertilizers & farm machinery', benefitHi: 'बीज, उर्वरक, कृषि मशीनरी पर सब्सिडी', eligibility: 'Farmers in identified NFSM districts', eligibilityHi: 'NFSM चिह्नित जिलों के किसान', applyUrl: 'https://nfsm.gov.in', icon: '🌾', ministry: 'Dept. of Agriculture' },
  { id: 'kcc-helpline', nameEn: 'Kisan Call Centre — Free Helpline', nameHi: 'किसान कॉल सेंटर - मुफ्त हेल्पलाइन', category: 'advisory', benefit: 'Free agriculture advisory: Call 1800-180-1551', benefitHi: 'मुफ्त कृषि सलाह: 1800-180-1551 पर कॉल करें', eligibility: 'All farmers', eligibilityHi: 'सभी किसान', applyUrl: 'tel:18001801551', icon: '📞', ministry: 'Dept. of Agriculture' },
  { id: 'mkisan', nameEn: 'mKisan Portal — SMS Advisory', nameHi: 'mKisan पोर्टल - SMS सलाह सेवा', category: 'advisory', benefit: 'Free SMS crop advisory in your local language', benefitHi: 'स्थानीय भाषा में मुफ्त SMS फसल सलाह', eligibility: 'All farmers with mobile number', eligibilityHi: 'मोबाइल नंबर वाले सभी किसान', applyUrl: 'https://mkisan.gov.in', icon: '📱', ministry: 'Dept. of Agriculture' }
];

const CATEGORIES = [
  { id: 'all', label: 'All Schemes', labelHi: 'सभी योजनाएं', icon: '🌾' },
  { id: 'income_support', label: 'Income Support', labelHi: 'आय सहायता', icon: '💰' },
  { id: 'insurance', label: 'Crop Insurance', labelHi: 'फसल बीमा', icon: '🛡️' },
  { id: 'credit', label: 'Credit & Loans', labelHi: 'ऋण सुविधा', icon: '💳' },
  { id: 'advisory', label: 'Advisory', labelHi: 'सलाह सेवा', icon: '📋' },
  { id: 'market', label: 'Market Access', labelHi: 'बाजार पहुंच', icon: '🏪' },
  { id: 'irrigation', label: 'Irrigation', labelHi: 'सिंचाई', icon: '💧' },
  { id: 'subsidy', label: 'Subsidies', labelHi: 'सब्सिडी', icon: '🎁' },
  { id: 'infrastructure', label: 'Infrastructure', labelHi: 'अवसंरचना', icon: '🏗️' }
];

export function renderGovSchemes() {
  const app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(renderNavbar());

  const lang = getCurrentLang();
  const isHi = lang === 'hi' || lang?.startsWith('hi');

  let selectedCategory = 'all';
  let searchQuery = '';
  let appliedSchemes = getAppliedSchemes();

  const page = document.createElement('div');
  page.className = 'schemes-page page-enter';

  function getFiltered() {
    return GOV_SCHEMES.filter(s => {
      const matchCat = selectedCategory === 'all' || s.category === selectedCategory;
      const q = searchQuery.toLowerCase();
      const matchSearch = !q || s.nameEn.toLowerCase().includes(q) || s.nameHi.includes(q) ||
        s.benefitHi.includes(q) || s.benefit.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }

  function render() {
    appliedSchemes = getAppliedSchemes();
    const filtered = getFiltered();

    page.innerHTML = `
      <div class="schemes-container">
        <div class="schemes-header">
          <div class="schemes-header-icon">🏛️</div>
          <h1 class="schemes-title">${isHi ? 'सरकारी किसान योजनाएं' : 'Government Farmer Schemes'}</h1>
          <p class="schemes-subtitle">${isHi ? 'भारत सरकार की प्रमुख कृषि योजनाओं का लाभ उठाएं' : 'Access key Central Government agriculture schemes for farmers'}</p>
        </div>

        <div class="schemes-search-bar">
          <span class="search-icon-wrap">🔍</span>
          <input class="schemes-search" id="schemes-search" type="text" placeholder="${isHi ? 'योजना खोजें...' : 'Search schemes...'}" value="${searchQuery}" />
        </div>

        <div class="schemes-cat-tabs">
          ${CATEGORIES.map(cat => `
            <button class="cat-tab ${selectedCategory === cat.id ? 'active' : ''}" data-cat="${cat.id}">
              ${cat.icon} ${isHi ? cat.labelHi : cat.label}
            </button>
          `).join('')}
        </div>

        <div class="schemes-count">${isHi ? `${filtered.length} योजनाएं मिलीं` : `${filtered.length} scheme${filtered.length !== 1 ? 's' : ''} found`}</div>

        <div class="schemes-grid">
          ${filtered.length === 0
            ? `<div class="empty-state"><div class="empty-icon">🏛️</div><h3>${isHi ? 'कोई योजना नहीं मिली' : 'No schemes found'}</h3></div>`
            : filtered.map(scheme => renderSchemeCard(scheme, isHi, appliedSchemes.includes(scheme.id))).join('')
          }
        </div>

        <div class="schemes-footer">
          <p>${isHi
            ? '💡 किसी भी योजना के बारे में अधिक जानकारी के लिए किसान कॉल सेंटर पर कॉल करें: <strong>1800-180-1551</strong>'
            : '💡 For more info on any scheme, call Kisan Call Centre: <strong>1800-180-1551</strong>'}</p>
        </div>
      </div>
    `;

    // Events
    page.querySelector('#schemes-search')?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render();
    });

    page.querySelectorAll('.cat-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedCategory = btn.dataset.cat;
        render();
      });
    });

    page.querySelectorAll('.apply-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const url = btn.dataset.url;
        await markSchemeApplied(id);
        if (url.startsWith('tel:')) {
          window.location.href = url;
        } else {
          window.open(url, '_blank', 'noopener');
        }
        showToast(isHi ? '✅ योजना के पृष्ठ पर भेजा गया' : '✅ Redirected to scheme page', 'success');
        render();
      });
    });

    page.querySelectorAll('.mark-applied-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        await markSchemeApplied(id);
        showToast(isHi ? '✅ आवेदन दर्ज हो गया' : '✅ Marked as applied', 'success');
        render();
      });
    });
  }

  render();
  app.appendChild(page);
}

function renderSchemeCard(scheme, isHi, isApplied) {
  return `
    <div class="scheme-card ${isApplied ? 'applied' : ''}">
      <div class="scheme-card-header">
        <div class="scheme-icon">${scheme.icon}</div>
        <div class="scheme-header-content">
          <h3 class="scheme-name">${isHi ? scheme.nameHi : scheme.nameEn}</h3>
          <div class="scheme-ministry">${scheme.ministry}</div>
        </div>
        ${isApplied ? `<div class="scheme-applied-badge">✅ ${isHi ? 'आवेदित' : 'Applied'}</div>` : ''}
      </div>

      <div class="scheme-body">
        <div class="scheme-detail">
          <span class="scheme-detail-icon">🎁</span>
          <div>
            <div class="scheme-detail-label">${isHi ? 'लाभ:' : 'Benefit:'}</div>
            <div class="scheme-detail-value">${isHi ? scheme.benefitHi : scheme.benefit}</div>
          </div>
        </div>
        <div class="scheme-detail">
          <span class="scheme-detail-icon">✅</span>
          <div>
            <div class="scheme-detail-label">${isHi ? 'पात्रता:' : 'Eligibility:'}</div>
            <div class="scheme-detail-value">${isHi ? scheme.eligibilityHi : scheme.eligibility}</div>
          </div>
        </div>
      </div>

      <div class="scheme-actions">
        <button class="btn btn-primary btn-sm apply-btn" data-id="${scheme.id}" data-url="${scheme.applyUrl}">
          ${scheme.applyUrl.startsWith('tel:') ? '📞' : '🔗'}
          ${isHi ? 'अभी आवेदन करें' : 'Apply Now'}
        </button>
        ${!isApplied ? `
          <button class="btn btn-ghost btn-sm mark-applied-btn" data-id="${scheme.id}">
            ${isHi ? '✅ आवेदन किया' : '✅ Mark Applied'}
          </button>
        ` : ''}
      </div>
    </div>
  `;
}
