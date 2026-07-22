// ============================================================
// Government Schemes Static Data — Krishi Sahayak Kendra
// ============================================================

export const GOV_SCHEMES = [
  {
    id: 'pm-kisan',
    nameEn: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    nameHi: 'प्रधानमंत्री किसान सम्मान निधि',
    category: 'income_support',
    benefit: '₹6,000 per year in 3 installments of ₹2,000',
    benefitHi: 'प्रति वर्ष ₹6,000 (3 किस्तों में ₹2,000 प्रत्येक)',
    eligibility: 'All land-holding farmer families',
    eligibilityHi: 'सभी भूमिधारक किसान परिवार',
    applyUrl: 'https://pmkisan.gov.in',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    icon: '💰',
    states: 'all'
  },
  {
    id: 'pm-fasal-bima',
    nameEn: 'PM Fasal Bima Yojana (PMFBY)',
    nameHi: 'प्रधानमंत्री फसल बीमा योजना',
    category: 'insurance',
    benefit: 'Crop insurance at low premium (2% for Kharif, 1.5% for Rabi)',
    benefitHi: 'कम प्रीमियम पर फसल बीमा (खरीफ 2%, रबी 1.5%)',
    eligibility: 'All farmers growing notified crops',
    eligibilityHi: 'अधिसूचित फसल उगाने वाले सभी किसान',
    applyUrl: 'https://pmfby.gov.in',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    icon: '🛡️',
    states: 'all'
  },
  {
    id: 'kisan-credit-card',
    nameEn: 'Kisan Credit Card (KCC)',
    nameHi: 'किसान क्रेडिट कार्ड',
    category: 'credit',
    benefit: 'Short-term crop loans at 4% interest (with subvention)',
    benefitHi: '4% ब्याज पर अल्पकालिक फसल ऋण',
    eligibility: 'Farmers, fishers, and animal husbandry farmers',
    eligibilityHi: 'किसान, मछुआरे और पशुपालन करने वाले किसान',
    applyUrl: 'https://www.nabard.org/content1.aspx?id=591',
    ministry: 'Ministry of Finance / NABARD',
    icon: '💳',
    states: 'all'
  },
  {
    id: 'soil-health-card',
    nameEn: 'Soil Health Card Scheme',
    nameHi: 'मृदा स्वास्थ्य कार्ड योजना',
    category: 'advisory',
    benefit: 'Free soil testing and crop-wise fertilizer recommendations',
    benefitHi: 'मुफ्त मिट्टी परीक्षण और फसल-वार उर्वरक सिफारिशें',
    eligibility: 'All farmers',
    eligibilityHi: 'सभी किसान',
    applyUrl: 'https://soilhealth.dac.gov.in',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    icon: '🌱',
    states: 'all'
  },
  {
    id: 'enam',
    nameEn: 'eNAM (National Agriculture Market)',
    nameHi: 'राष्ट्रीय कृषि बाजार (eNAM)',
    category: 'market',
    benefit: 'Online mandi trading, transparent price discovery',
    benefitHi: 'ऑनलाइन मंडी व्यापार, पारदर्शी मूल्य खोज',
    eligibility: 'All farmers with eNAM registration',
    eligibilityHi: 'eNAM पंजीकरण वाले सभी किसान',
    applyUrl: 'https://enam.gov.in',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    icon: '🏪',
    states: 'all'
  },
  {
    id: 'pm-krishi-sinchai',
    nameEn: 'PM Krishi Sinchai Yojana (PMKSY)',
    nameHi: 'प्रधानमंत्री कृषि सिंचाई योजना',
    category: 'irrigation',
    benefit: 'Subsidy on micro-irrigation (drip/sprinkler) up to 55%',
    benefitHi: 'सूक्ष्म सिंचाई पर 55% तक सब्सिडी',
    eligibility: 'All farmers, priority to small & marginal farmers',
    eligibilityHi: 'सभी किसान, लघु और सीमांत किसानों को प्राथमिकता',
    applyUrl: 'https://pmksy.gov.in',
    ministry: 'Ministry of Jal Shakti',
    icon: '💧',
    states: 'all'
  },
  {
    id: 'agri-infrastructure-fund',
    nameEn: 'Agriculture Infrastructure Fund (AIF)',
    nameHi: 'कृषि अवसंरचना कोष',
    category: 'infrastructure',
    benefit: '₹1 Lakh Crore financing at 3% interest subvention',
    benefitHi: '3% ब्याज सब्सिडी पर ₹1 लाख करोड़ का वित्तपोषण',
    eligibility: 'Farmers, FPOs, SHGs, cooperatives',
    eligibilityHi: 'किसान, FPO, SHG, सहकारी समितियां',
    applyUrl: 'https://agriinfra.dac.gov.in',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    icon: '🏗️',
    states: 'all'
  },
  {
    id: 'nfsm',
    nameEn: 'National Food Security Mission (NFSM)',
    nameHi: 'राष्ट्रीय खाद्य सुरक्षा मिशन',
    category: 'subsidy',
    benefit: 'Subsidy on seeds, fertilizers, farm machinery',
    benefitHi: 'बीज, उर्वरक, कृषि मशीनरी पर सब्सिडी',
    eligibility: 'Farmers in identified districts',
    eligibilityHi: 'चिह्नित जिलों के किसान',
    applyUrl: 'https://nfsm.gov.in',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    icon: '🌾',
    states: 'all'
  },
  {
    id: 'kisan-call-centre',
    nameEn: 'Kisan Call Centre (KCC Helpline)',
    nameHi: 'किसान कॉल सेंटर',
    category: 'advisory',
    benefit: 'Free agricultural advisory by calling 1800-180-1551',
    benefitHi: '1800-180-1551 पर कॉल करके मुफ्त कृषि सलाह',
    eligibility: 'All farmers',
    eligibilityHi: 'सभी किसान',
    applyUrl: 'tel:18001801551',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    icon: '📞',
    states: 'all'
  },
  {
    id: 'mkisan-portal',
    nameEn: 'mKisan Portal — SMS Advisory',
    nameHi: 'mKisan पोर्टल - SMS सलाह',
    category: 'advisory',
    benefit: 'Free SMS-based crop advisory in local language',
    benefitHi: 'स्थानीय भाषा में मुफ्त SMS आधारित फसल सलाह',
    eligibility: 'All farmers with mobile number',
    eligibilityHi: 'मोबाइल नंबर वाले सभी किसान',
    applyUrl: 'https://mkisan.gov.in',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    icon: '📱',
    states: 'all'
  }
];

export const SCHEME_CATEGORIES = [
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
