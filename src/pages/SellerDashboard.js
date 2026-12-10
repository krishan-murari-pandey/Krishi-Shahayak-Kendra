// ============================================================
// Seller Dashboard — MongoDB backed
// ============================================================
import { navigate } from '../router.js';
import { t, getCurrentLang } from '../i18n/index.js';
import { createAppShell } from '../components/AppShell.js';
import { getCurrentUser, apiFetchProducts, apiDeleteProduct, apiFetchSellerOrders } from '../store.js';
import { showToast } from '../components/Toast.js';
import { createWeatherWidget } from '../components/WeatherWidget.js';

const CATEGORY_EMOJIS = {
  Grains: '🌾', Vegetables: '🥦', Fruits: '🍎', Spices: '🌶️',
  Oilseeds: '🫒', 'Cash Crops': '💰', Pulses: '🫘', Other: '📦'
};

function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function formatLocation(loc) {
  if (!loc) return '';
  return String(loc).replace(/\b\w/g, (char) => char.toUpperCase());
}

export async function renderSellerDashboard() {
  const user = getCurrentUser();
  if (!user || user.role !== 'seller') {
    navigate(user ? '/buyer' : '/auth');
    return;
  }

  const { main } = createAppShell({ pageClass: 'dashboard-page page-enter' });

  const page = document.createElement('div');
  page.className = 'dashboard-shell';
  page.innerHTML = `<div class="container"><div class="loader-overlay" style="min-height:60vh"><div class="spinner animate-glow"></div><p style="color:var(--text-secondary);margin-top:1rem">Loading...</p></div></div>`;
  main.appendChild(page);

  const [products, orders] = await Promise.all([
    apiFetchProducts(user.id),
    apiFetchSellerOrders(user.id)
  ]);

  const totalValue = products.reduce((s, p) => s + Number(p.price || 0), 0);
  const totalRevenue = orders.reduce((s, o) => s + Number(o.totalPrice || 0), 0);
  const safeFarmerName = escapeHtml(user.name?.split(' ')[0] || t('farmer'));
  const rawLoc = [user.village, user.district, user.state].filter(Boolean).join(', ');
  const safeLocation = escapeHtml(formatLocation(rawLoc) || t('india'));

  page.innerHTML = `
    <div class="container" style="padding-top: 5.5rem;">
      <div class="dashboard-header">
        <div class="dashboard-header-left">
          <h1>${t('welcome')}, ${safeFarmerName}!</h1>
          <p>${safeLocation}</p>
        </div>
        <div class="dashboard-header-right">
          <button class="btn btn-primary" id="btn-add-product">+ ${t('addProduct')}</button>
        </div>
      </div>

      <div class="stats-row">
        <div class="stat-card">
          <div class="stat-icon green">📦</div>
          <div class="stat-info"><h3>${products.length}</h3><p>${t('totalListings')}</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon gold">₹</div>
          <div class="stat-info"><h3>₹${totalValue.toLocaleString('en-IN')}</h3><p>${t('totalValueListed')}</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon blue">🛒</div>
          <div class="stat-info"><h3>${orders.length}</h3><p>${t('ordersReceived') || 'Orders Received'}</p></div>
        </div>
        <div class="stat-card">
          <div class="stat-icon orange">₹</div>
          <div class="stat-info"><h3>₹${totalRevenue.toLocaleString('en-IN')}</h3><p>${t('totalRevenue') || 'Total Revenue'}</p></div>
        </div>
      </div>

      <div id="seller-weather-wrapper"></div>

      <div class="tools-section">
        <h2>${t('aiToolsForFarmers')}</h2>
        <div class="tools-grid">
          <a class="tool-card price" href="#/price-predictor" id="tool-price">
            <div class="tool-icon">📈</div>
            <h3>${t('pricePredictor')}</h3>
            <p>${t('pricePredictorDesc')}</p>
          </a>
          <a class="tool-card soil" href="#/soil-analysis" id="tool-soil">
            <div class="tool-icon">🌱</div>
            <h3>${t('soilAnalysis')}</h3>
            <p>${t('soilAnalysisDesc')}</p>
          </a>
          <a class="tool-card disease" href="#/disease-detector" id="tool-disease">
            <div class="tool-icon">🔬</div>
            <h3>${t('diseaseDetector')}</h3>
            <p>${t('diseaseDetectorDesc')}</p>
          </a>
          <a class="tool-card add" href="#/add-product" id="tool-add">
            <div class="tool-icon">+</div>
            <h3>${t('addProduct')}</h3>
            <p>${t('marketplaceListingDesc')}</p>
          </a>
          <a class="tool-card soil" href="#/iot" id="tool-iot">
            <div class="tool-icon">📡</div>
            <h3>${getCurrentLang() === 'hi' ? 'स्मार्ट IoT सिंचाई' : 'Smart IoT Monitor'}</h3>
            <p>${getCurrentLang() === 'hi' ? 'लाइव मिट्टी की नमी और पंप स्थिति देखें' : 'Live ESP32 soil moisture & pump telemetry'}</p>
          </a>
        </div>
      </div>

      ${orders.length > 0 ? `
      <div class="products-section">
        <h2>🛒 ${t('ordersReceived') || 'Orders Received'} (${orders.length})</h2>
        <div class="orders-grid" id="seller-orders-grid">
          ${orders.map(renderOrderCard).join('')}
        </div>
      </div>` : ''}

      <div class="products-section">
        <h2>${t('myProducts')} (${products.length})</h2>
        ${products.length === 0
          ? `<div class="empty-state">
              <div class="empty-icon">📦</div>
              <h3>${t('noProducts')}</h3>
              <p style="margin-bottom:1.5rem">${t('addFirstProduct')}</p>
              <button class="btn btn-primary" id="empty-add-btn">+ ${t('addProduct')}</button>
             </div>`
          : `<div class="products-grid" id="seller-products-grid">${products.map(renderSellerProductCard).join('')}</div>`
        }
      </div>
    </div>
  `;

  page.querySelector('#seller-weather-wrapper')?.appendChild(createWeatherWidget());

  page.querySelector('#btn-add-product')?.addEventListener('click', () => navigate('/add-product'));
  page.querySelector('#empty-add-btn')?.addEventListener('click', () => navigate('/add-product'));

  page.querySelectorAll('.delete-product-btn').forEach((btn) => {
    btn.addEventListener('click', async (event) => {
      event.stopPropagation();
      const id = btn.dataset.id;
      if (confirm(t('confirmDeleteProduct'))) {
        btn.disabled = true;
        btn.textContent = '...';
        const res = await apiDeleteProduct(id);
        if (res && (res.ok || res.success)) {
          showToast(t('productRemoved'), 'info');
        } else {
          showToast(res?.error || res?.message || 'Error deleting listing', 'error');
        }
        renderSellerDashboard();
      }
    });
  });
}

function renderOrderCard(order) {
  const date = new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const statusColor = order.status === 'confirmed' ? '#22c55e' : '#f59e0b';
  const safeProdName = escapeHtml(order.productName || '—');
  const safeBuyerName = escapeHtml(order.buyerName || 'Buyer');
  const safeBuyerPhone = escapeHtml(order.buyerPhone || '');
  const safeUnit = escapeHtml(order.unit || '');
  const safeStatus = escapeHtml(order.status || 'confirmed');
  return `
    <div class="order-card animate-up">
      <div class="order-card-header">
        <div>
          <div class="order-product-name">${safeProdName}</div>
          <div class="order-buyer">👤 ${safeBuyerName} ${safeBuyerPhone ? `• ${safeBuyerPhone}` : ''}</div>
        </div>
        <span class="badge" style="background:${statusColor}20;color:${statusColor};border:1px solid ${statusColor}40;padding:0.3rem 0.75rem;border-radius:999px;font-size:0.75rem;font-weight:600">
          ${safeStatus}
        </span>
      </div>
      <div class="order-card-body">
        <div class="order-stat"><span>Qty</span><strong>${order.quantityBought} ${safeUnit}</strong></div>
        <div class="order-stat"><span>Price/unit</span><strong>₹${Number(order.pricePerUnit || 0).toLocaleString('en-IN')}</strong></div>
        <div class="order-stat"><span>Total</span><strong style="color:var(--accent)">₹${Number(order.totalPrice || 0).toLocaleString('en-IN')}</strong></div>
        <div class="order-stat"><span>Date</span><strong>${date}</strong></div>
      </div>
    </div>
  `;
}

function renderSellerProductCard(product) {
  const emoji = CATEGORY_EMOJIS[product.category] || '📦';
  const safeName = escapeHtml(product.name || '');
  const safeCategory = escapeHtml(product.category || 'General');
  const safeUnit = escapeHtml(product.unit || 'unit');
  const safeLocation = escapeHtml(product.location || t('notSpecified'));
  const safeAvailable = escapeHtml(product.availableDate || '—');
  const pid = escapeHtml(product._id || product.id || '');
  return `
    <div class="product-card">
      <div class="product-image">
        ${product.image ? `<img src="${escapeHtml(product.image)}" alt="${safeName}">` : `<span style="font-size:2.5rem">${emoji}</span>`}
      </div>
      <div class="product-body">
        <h3 class="product-title">${safeName}</h3>
        <div class="product-meta">
          <span class="badge badge-green">${safeCategory}</span>
          <span class="badge badge-gold">${escapeHtml(product.quantity || '')} ${safeUnit}</span>
        </div>
        <div class="product-price">₹${Number(product.price).toLocaleString('en-IN')}<span>/${safeUnit}</span></div>
        <p style="font-size:0.82rem;color:var(--text-muted);margin-bottom:1rem">
          ${safeLocation} &nbsp;|&nbsp; ${safeAvailable}
        </p>
        <div class="product-actions">
          <button class="btn btn-ghost btn-sm delete-product-btn" data-id="${pid}">${t('remove')}</button>
        </div>
      </div>
    </div>
  `;
}
