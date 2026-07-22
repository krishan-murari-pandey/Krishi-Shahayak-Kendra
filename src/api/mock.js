// ============================================================
// Mock AI Responses â€” Krishi Sahayak Kendra
// ============================================================

const MOCK_PRICE = {
  en: {
    minPrice: 2100, maxPrice: 2650, recommended: 2350,
    trend: 'rising', confidence: 82,
    tips: ['Sell after 2â€“3 days when market demand peaks', 'Clean & grade your produce before selling', 'Consider bulk sale to reduce transport cost'],
    summary: 'Market prices are trending upward due to reduced supply from neighboring states. This is a good time to sell.'
  },
  hi: {
    minPrice: 2100, maxPrice: 2650, recommended: 2350,
    trend: 'rising', confidence: 82,
    tips: ['2-3 à¤¦à¤¿à¤¨ à¤¬à¤¾à¤¦ à¤¬à¥‡à¤šà¥‡à¤‚ à¤œà¤¬ à¤®à¤¾à¤‚à¤— à¤¸à¤¬à¤¸à¥‡ à¤…à¤§à¤¿à¤• à¤¹à¥‹', 'à¤¬à¥‡à¤šà¤¨à¥‡ à¤¸à¥‡ à¤ªà¤¹à¤²à¥‡ à¤‰à¤ªà¤œ à¤•à¥‹ à¤¸à¤¾à¤« à¤”à¤° à¤—à¥à¤°à¥‡à¤¡ à¤•à¤°à¥‡à¤‚', 'à¤ªà¤°à¤¿à¤µà¤¹à¤¨ à¤²à¤¾à¤—à¤¤ à¤•à¤® à¤•à¤°à¤¨à¥‡ à¤•à¥‡ à¤²à¤¿à¤ à¤¥à¥‹à¤• à¤¬à¤¿à¤•à¥à¤°à¥€ à¤ªà¤° à¤µà¤¿à¤šà¤¾à¤° à¤•à¤°à¥‡à¤‚'],
    summary: 'à¤ªà¤¡à¤¼à¥‹à¤¸à¥€ à¤°à¤¾à¤œà¥à¤¯à¥‹à¤‚ à¤¸à¥‡ à¤†à¤ªà¥‚à¤°à¥à¤¤à¤¿ à¤•à¤® à¤¹à¥‹à¤¨à¥‡ à¤•à¥‡ à¤•à¤¾à¤°à¤£ à¤¬à¤¾à¤œà¤¾à¤° à¤®à¥‚à¤²à¥à¤¯ à¤¬à¤¢à¤¼ à¤°à¤¹à¥‡ à¤¹à¥ˆà¤‚à¥¤ à¤¯à¤¹ à¤¬à¥‡à¤šà¤¨à¥‡ à¤•à¤¾ à¤…à¤šà¥à¤›à¤¾ à¤¸à¤®à¤¯ à¤¹à¥ˆà¥¤'
  },
  pa: {
    minPrice: 2100, maxPrice: 2650, recommended: 2350,
    trend: 'rising', confidence: 82,
    tips: ['2-3 à¨¦à¨¿à¨¨à¨¾à¨‚ à¨¬à¨¾à¨…à¨¦ à¨µà©‡à¨šà©‹ à¨œà¨¦à©‹à¨‚ à¨®à©°à¨— à¨¸à¨­ à¨¤à©‹à¨‚ à¨µà©±à¨§ à¨¹à©‹à¨µà©‡', 'à¨µà©‡à¨šà¨£ à¨¤à©‹à¨‚ à¨ªà¨¹à¨¿à¨²à¨¾à¨‚ à¨‰à¨ªà¨œ à¨¨à©‚à©° à¨¸à¨¾à¨«à¨¼ à¨•à¨°à©‹', 'à¨†à¨µà¨¾à¨œà¨¾à¨ˆ à¨²à¨¾à¨—à¨¤ à¨˜à¨Ÿà¨¾à¨‰à¨£ à¨²à¨ˆ à¨¥à©‹à¨• à¨µà¨¿à©±à¨š à¨µà©‡à¨šà©‹'],
    summary: 'à¨—à©à¨†à¨‚à¨¢à©€ à¨°à¨¾à¨œà¨¾à¨‚ à¨¤à©‹à¨‚ à¨˜à©±à¨Ÿ à¨¸à¨ªà¨²à¨¾à¨ˆ à¨•à¨¾à¨°à¨¨ à¨¬à¨¾à¨œà¨¼à¨¾à¨° à¨•à©€à¨®à¨¤à¨¾à¨‚ à¨µà¨§ à¨°à¨¹à©€à¨†à¨‚ à¨¹à¨¨à¥¤'
  },
  mr: {
    minPrice: 2100, maxPrice: 2650, recommended: 2350,
    trend: 'rising', confidence: 82,
    tips: ['2-3 à¤¦à¤¿à¤µà¤¸à¤¾à¤‚à¤¨à¤‚à¤¤à¤° à¤µà¤¿à¤•à¤¾ à¤œà¥‡à¤µà¥à¤¹à¤¾ à¤®à¤¾à¤—à¤£à¥€ à¤¸à¤°à¥à¤µà¤¾à¤§à¤¿à¤• à¤…à¤¸à¤¤à¥‡', 'à¤µà¤¿à¤•à¤£à¥à¤¯à¤¾à¤ªà¥‚à¤°à¥à¤µà¥€ à¤‰à¤¤à¥à¤ªà¤¾à¤¦à¤¨ à¤¸à¥à¤µà¤šà¥à¤› à¤•à¤°à¤¾', 'à¤µà¤¾à¤¹à¤¤à¥‚à¤• à¤–à¤°à¥à¤š à¤•à¤®à¥€ à¤•à¤°à¤£à¥à¤¯à¤¾à¤¸à¤¾à¤ à¥€ à¤˜à¤¾à¤Šà¤• à¤µà¤¿à¤•à¥à¤°à¥€à¤šà¤¾ à¤µà¤¿à¤šà¤¾à¤° à¤•à¤°à¤¾'],
    summary: 'à¤¶à¥‡à¤œà¤¾à¤°à¤šà¥à¤¯à¤¾ à¤°à¤¾à¤œà¥à¤¯à¤¾à¤‚à¤®à¤§à¥‚à¤¨ à¤•à¤®à¥€ à¤ªà¥à¤°à¤µà¤ à¥à¤¯à¤¾à¤®à¥à¤³à¥‡ à¤¬à¤¾à¤œà¤¾à¤°à¤­à¤¾à¤µ à¤µà¤¾à¤¢à¤¤ à¤†à¤¹à¥‡à¤¤. à¤¹à¥‡ à¤µà¤¿à¤•à¤£à¥à¤¯à¤¾à¤šà¥€ à¤šà¤¾à¤‚à¤—à¤²à¥€ à¤µà¥‡à¤³ à¤†à¤¹à¥‡.'
  },
  bn: {
    minPrice: 2100, maxPrice: 2650, recommended: 2350,
    trend: 'rising', confidence: 82,
    tips: ['2-3 à¦¦à¦¿à¦¨ à¦ªà¦°à§‡ à¦¬à¦¿à¦•à§à¦°à¦¿ à¦•à¦°à§à¦¨ à¦¯à¦–à¦¨ à¦šà¦¾à¦¹à¦¿à¦¦à¦¾ à¦¸à¦°à§à¦¬à§‹à¦šà§à¦š à¦¥à¦¾à¦•à§‡', 'à¦¬à¦¿à¦•à§à¦°à¦¿à¦° à¦†à¦—à§‡ à¦«à¦¸à¦² à¦ªà¦°à¦¿à¦·à§à¦•à¦¾à¦° à¦•à¦°à§à¦¨', 'à¦ªà¦°à¦¿à¦¬à¦¹à¦¨ à¦–à¦°à¦š à¦•à¦®à¦¾à¦¤à§‡ à¦ªà¦¾à¦‡à¦•à¦¾à¦°à¦¿ à¦¬à¦¿à¦•à§à¦°à¦¿à¦° à¦•à¦¥à¦¾ à¦­à¦¾à¦¬à§à¦¨'],
    summary: 'à¦ªà¦¾à¦°à§à¦¶à§à¦¬à¦¬à¦°à§à¦¤à§€ à¦°à¦¾à¦œà§à¦¯à¦—à§à¦²à¦¿ à¦¥à§‡à¦•à§‡ à¦•à¦® à¦¸à¦°à¦¬à¦°à¦¾à¦¹à§‡à¦° à¦•à¦¾à¦°à¦£à§‡ à¦¬à¦¾à¦œà¦¾à¦°à¦¦à¦° à¦¬à¦¾à¦¡à¦¼à¦›à§‡à¥¤ à¦à¦Ÿà¦¿ à¦¬à¦¿à¦•à§à¦°à¦¿à¦° à¦­à¦¾à¦²à§‹ à¦¸à¦®à¦¯à¦¼à¥¤'
  },
  te: {
    minPrice: 2100, maxPrice: 2650, recommended: 2350,
    trend: 'rising', confidence: 82,
    tips: ['à°¡à°¿à°®à°¾à°‚à°¡à± à°—à°°à°¿à°·à±à°Ÿà°‚à°—à°¾ à°‰à°¨à±à°¨à°ªà±à°ªà±à°¡à± 2-3 à°°à±‹à°œà±à°² à°¤à°°à±à°µà°¾à°¤ à°…à°®à±à°®à°‚à°¡à°¿', 'à°…à°®à±à°®à±‡ à°®à±à°‚à°¦à± à°ªà°‚à°Ÿà°¨à± à°¶à±à°­à±à°°à°‚ à°šà±‡à°¯à°‚à°¡à°¿', 'à°°à°µà°¾à°£à°¾ à°–à°°à±à°šà± à°¤à°—à±à°—à°¿à°‚à°šà°¡à°¾à°¨à°¿à°•à°¿ à°¬à°²à±à°•à± à°…à°®à±à°®à°•à°¾à°¨à±à°¨à°¿ à°ªà°°à°¿à°—à°£à°¿à°‚à°šà°‚à°¡à°¿'],
    summary: 'à°ªà±Šà°°à±à°—à± à°°à°¾à°·à±à°Ÿà±à°°à°¾à°² à°¨à±à°‚à°¡à°¿ à°¤à°•à±à°•à±à°µ à°¸à°°à°«à°°à°¾ à°•à°¾à°°à°£à°‚à°—à°¾ à°®à°¾à°°à±à°•à±†à°Ÿà± à°§à°°à°²à± à°ªà±†à°°à±à°—à±à°¤à±à°¨à±à°¨à°¾à°¯à°¿.'
  }
};

const MOCK_SOIL = {
  en: {
    soilHealth: 'Good',
    soilDescription: 'Your soil has moderate fertility with good water retention capacity. It is well-suited for a variety of crops with minor amendments.',
    recommendations: [
      { crop: 'Wheat', suitability: 88, waterNeeded: '450mm', growthPeriod: '120 days', expectedYield: '18-22 quintals/acre', tips: 'Apply DAP fertilizer at sowing time for best results.' },
      { crop: 'Mustard', suitability: 78, waterNeeded: '250mm', growthPeriod: '90 days', expectedYield: '8-10 quintals/acre', tips: 'Well-drained fields give higher oil content.' },
      { crop: 'Chickpea (Chana)', suitability: 72, waterNeeded: '200mm', growthPeriod: '100 days', expectedYield: '6-8 quintals/acre', tips: 'Inoculate seeds with Rhizobium before sowing.' }
    ],
    improvements: ['Add organic compost (2-3 tons/acre) to improve nitrogen', 'Apply gypsum to correct pH if above 8.5', 'Deep ploughing before the rainy season improves water retention'],
    nutrients: { N: 'Medium', P: 'High', K: 'Medium' }
  },
  hi: {
    soilHealth: 'à¤…à¤šà¥à¤›à¥€',
    soilDescription: 'à¤†à¤ªà¤•à¥€ à¤®à¤¿à¤Ÿà¥à¤Ÿà¥€ à¤®à¥‡à¤‚ à¤®à¤§à¥à¤¯à¤® à¤‰à¤°à¥à¤µà¤°à¤¤à¤¾ à¤¹à¥ˆ à¤”à¤° à¤ªà¤¾à¤¨à¥€ à¤§à¤¾à¤°à¤£ à¤•à¤°à¤¨à¥‡ à¤•à¥€ à¤…à¤šà¥à¤›à¥€ à¤•à¥à¤·à¤®à¤¤à¤¾ à¤¹à¥ˆà¥¤ à¤¥à¥‹à¤¡à¤¼à¥‡ à¤¸à¥à¤§à¤¾à¤° à¤•à¥‡ à¤¸à¤¾à¤¥ à¤¯à¤¹ à¤•à¤ˆ à¤«à¤¸à¤²à¥‹à¤‚ à¤•à¥‡ à¤²à¤¿à¤ à¤‰à¤ªà¤¯à¥à¤•à¥à¤¤ à¤¹à¥ˆà¥¤',
    recommendations: [
      { crop: 'à¤—à¥‡à¤¹à¥‚à¤‚', suitability: 88, waterNeeded: '450mm', growthPeriod: '120 à¤¦à¤¿à¤¨', expectedYield: '18-22 à¤•à¥à¤µà¤¿à¤‚à¤Ÿà¤²/à¤à¤•à¤¡à¤¼', tips: 'à¤¬à¥à¤µà¤¾à¤ˆ à¤•à¥‡ à¤¸à¤®à¤¯ DAP à¤‰à¤°à¥à¤µà¤°à¤• à¤¡à¤¾à¤²à¥‡à¤‚à¥¤' },
      { crop: 'à¤¸à¤°à¤¸à¥‹à¤‚', suitability: 78, waterNeeded: '250mm', growthPeriod: '90 à¤¦à¤¿à¤¨', expectedYield: '8-10 à¤•à¥à¤µà¤¿à¤‚à¤Ÿà¤²/à¤à¤•à¤¡à¤¼', tips: 'à¤…à¤šà¥à¤›à¥€ à¤œà¤² à¤¨à¤¿à¤•à¤¾à¤¸à¥€ à¤µà¤¾à¤²à¥‡ à¤–à¥‡à¤¤ à¤®à¥‡à¤‚ à¤¤à¥‡à¤² à¤•à¥€ à¤®à¤¾à¤¤à¥à¤°à¤¾ à¤…à¤§à¤¿à¤• à¤¹à¥‹à¤¤à¥€ à¤¹à¥ˆà¥¤' },
      { crop: 'à¤šà¤¨à¤¾', suitability: 72, waterNeeded: '200mm', growthPeriod: '100 à¤¦à¤¿à¤¨', expectedYield: '6-8 à¤•à¥à¤µà¤¿à¤‚à¤Ÿà¤²/à¤à¤•à¤¡à¤¼', tips: 'à¤¬à¥à¤µà¤¾à¤ˆ à¤¸à¥‡ à¤ªà¤¹à¤²à¥‡ à¤¬à¥€à¤œà¥‹à¤‚ à¤•à¥‹ à¤°à¤¾à¤‡à¤œà¥‹à¤¬à¤¿à¤¯à¤® à¤¸à¥‡ à¤‰à¤ªà¤šà¤¾à¤°à¤¿à¤¤ à¤•à¤°à¥‡à¤‚à¥¤' }
    ],
    improvements: ['à¤¨à¤¾à¤‡à¤Ÿà¥à¤°à¥‹à¤œà¤¨ à¤¸à¥à¤§à¤¾à¤°à¤¨à¥‡ à¤•à¥‡ à¤²à¤¿à¤ à¤œà¥ˆà¤µà¤¿à¤• à¤–à¤¾à¤¦ (2-3 à¤Ÿà¤¨/à¤à¤•à¤¡à¤¼) à¤¡à¤¾à¤²à¥‡à¤‚', 'pH 8.5 à¤¸à¥‡ à¤…à¤§à¤¿à¤• à¤¹à¥‹à¤¨à¥‡ à¤ªà¤° à¤œà¤¿à¤ªà¥à¤¸à¤® à¤²à¤—à¤¾à¤à¤‚', 'à¤¬à¤¾à¤°à¤¿à¤¶ à¤¸à¥‡ à¤ªà¤¹à¤²à¥‡ à¤—à¤¹à¤°à¥€ à¤œà¥à¤¤à¤¾à¤ˆ à¤•à¤°à¥‡à¤‚'],
    nutrients: { N: 'à¤®à¤§à¥à¤¯à¤®', P: 'à¤…à¤§à¤¿à¤•', K: 'à¤®à¤§à¥à¤¯à¤®' }
  }
};

const MOCK_DISEASE = {
  en: {
    cropDetected: 'Wheat', healthy: false, disease: 'Yellow Rust (Stripe Rust)',
    severity: 'Moderate', affectedPart: 'Leaves', confidence: 85,
    description: 'Yellow rust (Puccinia striiformis) detected on leaves. Yellow-orange stripes visible along leaf veins indicating moderate infection.',
    treatment: ['Apply Propiconazole 25% EC @ 200ml per acre immediately', 'Spray Tebuconazole 25.9% EC @ 150ml/acre if severity increases', 'Remove and destroy heavily infected plants', 'Ensure proper field drainage to prevent spread'],
    prevention: ['Use rust-resistant wheat varieties (HD-3086, GW-322)', 'Avoid excess nitrogen fertilization', 'Monitor fields regularly every 7 days during growing season'],
    urgency: 'Soon'
  },
  hi: {
    cropDetected: 'à¤—à¥‡à¤¹à¥‚à¤‚', healthy: false, disease: 'à¤ªà¥€à¤²à¤¾ à¤°à¤¤à¥à¤† (Yellow Rust)',
    severity: 'à¤®à¤§à¥à¤¯à¤®', affectedPart: 'à¤ªà¤¤à¥à¤¤à¤¿à¤¯à¤¾à¤‚', confidence: 85,
    description: 'à¤ªà¤¤à¥à¤¤à¤¿à¤¯à¥‹à¤‚ à¤ªà¤° à¤ªà¥€à¤²à¤¾ à¤°à¤¤à¥à¤† (Puccinia striiformis) à¤•à¤¾ à¤¸à¤‚à¤•à¥à¤°à¤®à¤£ à¤ªà¤¾à¤¯à¤¾ à¤—à¤¯à¤¾à¥¤ à¤ªà¤¤à¥à¤¤à¤¿à¤¯à¥‹à¤‚ à¤•à¥€ à¤¨à¤¸à¥‹à¤‚ à¤•à¥‡ à¤¸à¤¾à¤¥ à¤ªà¥€à¤²à¥‡-à¤¨à¤¾à¤°à¤‚à¤—à¥€ à¤§à¤¾à¤°à¤¿à¤¯à¤¾à¤‚ à¤¦à¤¿à¤– à¤°à¤¹à¥€ à¤¹à¥ˆà¤‚à¥¤',
    treatment: ['à¤¤à¥à¤°à¤‚à¤¤ Propiconazole 25% EC @ 200ml/à¤à¤•à¤¡à¤¼ à¤•à¤¾ à¤›à¤¿à¤¡à¤¼à¤•à¤¾à¤µ à¤•à¤°à¥‡à¤‚', 'à¤¯à¤¦à¤¿ à¤°à¥‹à¤— à¤¬à¤¢à¤¼à¥‡ à¤¤à¥‹ Tebuconazole 25.9% EC @ 150ml/à¤à¤•à¤¡à¤¼ à¤¸à¥à¤ªà¥à¤°à¥‡ à¤•à¤°à¥‡à¤‚', 'à¤—à¤‚à¤­à¥€à¤° à¤°à¥‚à¤ª à¤¸à¥‡ à¤¸à¤‚à¤•à¥à¤°à¤®à¤¿à¤¤ à¤ªà¥Œà¤§à¥‹à¤‚ à¤•à¥‹ à¤¹à¤Ÿà¤¾à¤•à¤° à¤¨à¤·à¥à¤Ÿ à¤•à¤°à¥‡à¤‚', 'à¤«à¥ˆà¤²à¤¾à¤µ à¤°à¥‹à¤•à¤¨à¥‡ à¤•à¥‡ à¤²à¤¿à¤ à¤‰à¤šà¤¿à¤¤ à¤œà¤² à¤¨à¤¿à¤•à¤¾à¤¸à¥€ à¤¸à¥à¤¨à¤¿à¤¶à¥à¤šà¤¿à¤¤ à¤•à¤°à¥‡à¤‚'],
    prevention: ['à¤°à¤¤à¥à¤†-à¤ªà¥à¤°à¤¤à¤¿à¤°à¥‹à¤§à¥€ à¤—à¥‡à¤¹à¥‚à¤‚ à¤•à¤¿à¤¸à¥à¤®à¥‹à¤‚ à¤•à¤¾ à¤‰à¤ªà¤¯à¥‹à¤— à¤•à¤°à¥‡à¤‚ (HD-3086)', 'à¤…à¤§à¤¿à¤• à¤¨à¤¾à¤‡à¤Ÿà¥à¤°à¥‹à¤œà¤¨ à¤‰à¤°à¥à¤µà¤°à¤• à¤¸à¥‡ à¤¬à¤šà¥‡à¤‚', 'à¤‰à¤—à¤¾à¤¨à¥‡ à¤•à¥‡ à¤®à¥Œà¤¸à¤® à¤®à¥‡à¤‚ à¤¹à¤° 7 à¤¦à¤¿à¤¨ à¤®à¥‡à¤‚ à¤–à¥‡à¤¤à¥‹à¤‚ à¤•à¥€ à¤¨à¤¿à¤—à¤°à¤¾à¤¨à¥€ à¤•à¤°à¥‡à¤‚'],
    urgency: 'à¤œà¤²à¥à¤¦'
  }
};
const MOCK_MARKET = {
  en: {
    title: 'Daily Market Snapshot',
    marketRegion: 'India',
    updatedAt: new Date().toISOString(),
    summary: 'Sample mandi rates are shown because live AI market data is unavailable right now.',
    items: [
      { crop: 'Wheat', pricePerQuintal: 2425, trend: 'rising' },
      { crop: 'Tomato', pricePerQuintal: 1980, trend: 'falling' },
      { crop: 'Onion', pricePerQuintal: 2110, trend: 'stable' }
    ],
    highlights: [
      'Wheat prices are firm in major markets.',
      'Perishable crops are seeing higher day-to-day volatility.'
    ],
    sourceNote: 'AI advisory estimate. Verify before final trade decisions.'
  }
};

export function getMockResponse(type, params = {}) {
  const lang = params.lang || 'en';
  const safeLang = MOCK_PRICE[lang] ? lang : 'en';

  switch (type) {
    case 'price':
    case 'price_image':
      return {
        ...MOCK_PRICE[safeLang],
        cropDetected: params.cropName || 'Wheat'
      };
    case 'soil':
      return {
        ...(MOCK_SOIL[safeLang] || MOCK_SOIL.en)
      };
    case 'disease':
      return {
        ...(MOCK_DISEASE[safeLang] || MOCK_DISEASE.en)
      };
    case 'market_snapshot':
      return {
        ...(MOCK_MARKET[safeLang] || MOCK_MARKET.en),
        marketRegion: params.region || (MOCK_MARKET[safeLang] || MOCK_MARKET.en).marketRegion
      };
    default:
      return null;
  }
}

