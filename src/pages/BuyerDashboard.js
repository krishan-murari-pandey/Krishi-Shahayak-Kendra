// ============================================================
// Buyer Dashboard — MongoDB backed + Buy Now + My Orders
// ============================================================
import { navigate } from '../router.js';
import { t } from '../i18n/index.js';
import { createAppShell } from '../components/AppShell.js';
import { getCurrentUser, apiFetchProducts, apiBuyProduct, apiFetchMyPurchases } from '../store.js';
import { showToast } from '../components/Toast.js';

const CATEGORY_EMOJIS = {
  Grains: '🌾', Vegetables: '🥦', Fruits: '🍎', Spices: '🌶️',
  Oilseeds: '🫒', 'Cash Crops': '💰', Pulses: '🫘', Other: '📦'
};

function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export async function renderBuyerDashboard() {
  const user = getCurrentUser();
  if (!user || user.role !== 'buyer') {
    navigate(user ? '/seller' : '/auth');
    return;
  }

  const { main } = createAppShell({ pageClass: 'dashboard-page page-enter' });

  let activeTab = 'browse';
  let searchQuery = '';
  let selectedCategory = '';
  let buyModal = null; // { product, qty }

  const page = document.createElement('div');
  page.className = 'dashboard-shell';
  page.innerHTML = `<div class="container"><div class="loader-overlay" style="min-height:60vh"><div class="spinner animate-glow"></div><p style="color:var(--text-secondary);margin-top:1rem">Loading...</p></div></div>`;
  main.appendChild(page);

  let allProducts = [];
  let myOrders = [];

  async function loadData() {
    [allProducts, myOrders] = await Promise.all([
      apiFetchProducts(),
      apiFetchMyPurchases(user.id)
    ]);
  }

  await loadData();
  const categories = [...new Set(allProducts.map((p) => p.category).filter(Boolean))];

  function getFiltered() {
    return allProducts.filter((product) => {
      const matchSearch = !searchQuery
        || product.name.toLowerCase().includes(searchQuery.toLowerCase())
        || (product.sellerLocation || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchCat = !selectedCategory || product.category === selectedCategory;
      return matchSearch && matchCat;
    });
  }

  function render() {
    const filtered = getFiltered();
    page.innerHTML = `
      <div class="container">
        <div class="buyer-dashboard-header">
          <div class="buyer-header-content">
            <div class="buyer-header-left">
              <div class="buyer-welcome-section">
                <h1 class="buyer-dashboard-title">${t('buyerDash') || 'Buyer Dashboard'}</h1>
                <p class="buyer-welcome-text">👋 ${t('welcome')}, <strong>${user.name?.split(' ')[0]}!</strong></p>
                <p class="buyer-subtext">Explore fresh produce from local farmers</p>
              </div>
            </div>
            <div class="buyer-header-stats">
              <div class="stat-item">
                <span class="stat-value">${allProducts.length}</span>
                <span class="stat-label">Products</span>
              </div>
              <div class="stat-divider"></div>
              <div class="stat-item">
                <span class="stat-value">${myOrders.length}</span>
                <span class="stat-label">Orders</span>
              </div>
            </div>
          </div>
        </div>

        <div class="buyer-tabs-container">
          <button class="buyer-tab-btn ${activeTab === 'browse' ? 'active' : ''}" id="tab-browse">
            <span class="tab-icon">🛍️</span>
            <span>${t('browseCrops') || 'Browse Crops'}</span>
          </button>
          <button class="buyer-tab-btn ${activeTab === 'orders' ? 'active' : ''}" id="tab-orders">
            <span class="tab-icon">📋</span>
            <span>${t('myOrders') || 'My Orders'}</span>
            ${myOrders.length > 0 ? `<span class="tab-badge">${myOrders.length}</span>` : ''}
          </button>
        </div>

        <div class="buyer-content">
          ${activeTab === 'browse' ? renderBrowse(filtered, categories) : renderMyOrders(myOrders)}
        </div>
      </div>

      ${buyModal ? renderBuyModal(buyModal.product) : ''}
    `;

    page.querySelector('#tab-browse')?.addEventListener('click', () => { activeTab = 'browse'; render(); });
    page.querySelector('#tab-orders')?.addEventListener('click', () => { activeTab = 'orders'; render(); });

    page.querySelector('#search-input')?.addEventListener('input', (e) => { searchQuery = e.target.value; render(); });
    page.querySelector('#category-filter')?.addEventListener('change', (e) => { selectedCategory = e.target.value; render(); });

    page.querySelectorAll('.buy-now-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const productId = btn.dataset.id;
        const product = allProducts.find((p) => (p._id || p.id) === productId);
        if (product) { buyModal = { product }; render(); }
      });
    });

    page.querySelectorAll('.wa-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sellerId = btn.dataset.sellerId;
        if (sellerId) {
          navigate(`/seller-profile?id=${sellerId}`);
        } else {
          const phone = btn.dataset.phone?.replace(/\D/g, '');
          const crop = btn.dataset.crop;
          const message = encodeURIComponent(t('buyerWhatsappInterestMessage', { crop }));
          window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
        }
      });
    });

    page.querySelectorAll('.contact-wa-icon').forEach((btn) => {
      btn.addEventListener('click', () => {
        const phone = btn.dataset.phone?.replace(/\D/g, '');
        const crop = btn.dataset.crop;
        const message = encodeURIComponent(t('buyerWhatsappInterestMessage', { crop }) || `I'm interested in ${crop}`);
        if (phone) {
          window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
        }
      });
    });

    page.querySelectorAll('.contact-phone-icon').forEach((btn) => {
      btn.addEventListener('click', () => {
        const phone = btn.dataset.phone;
        if (phone) {
          window.location.href = `tel:${phone}`;
        }
      });
    });

    page.querySelectorAll('.seller-name-link').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const sellerId = link.dataset.sellerId;
        if (sellerId) {
          navigate(`/seller-profile?id=${sellerId}`);
        }
      });
    });

    page.querySelector('#buy-modal-overlay')?.addEventListener('click', (e) => {
      if (e.target.id === 'buy-modal-overlay') { buyModal = null; render(); }
    });

    page.querySelector('#cancel-buy-btn')?.addEventListener('click', () => { buyModal = null; render(); });

    // Live total calculation
    page.querySelector('#buy-qty')?.addEventListener('input', (e) => {
      const qty = Number(e.target.value);
      const price = buyModal ? Number(buyModal.product.price) : 0;
      const totalDisplay = page.querySelector('#buy-total-display');
      const totalValue = page.querySelector('#buy-total-value');
      if (qty > 0 && price > 0 && totalDisplay && totalValue) {
        totalDisplay.style.display = 'block';
        totalValue.textContent = `₹${(qty * price).toLocaleString('en-IN')}`;
      } else if (totalDisplay) {
        totalDisplay.style.display = 'none';
      }
    });

    page.querySelector('#confirm-buy-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const qty = Number(page.querySelector('#buy-qty').value);
      const transportRoute = page.querySelector('input[name="transport-route"]:checked')?.value || 'pickup';
      if (!qty || qty < 1) return;
      const p = buyModal.product;
      const pricePerUnit = Number(p.price);
      const confirmBtn = page.querySelector('#confirm-buy-btn');
      confirmBtn.disabled = true;
      confirmBtn.textContent = 'Saving...';
      try {
        const res = await apiBuyProduct({
          buyerId: user.id,
          buyerName: user.name,
          buyerPhone: user.mobile || '',
          buyerLocation: user.village || user.district || '',
          sellerId: p.sellerId,
          sellerName: p.sellerName,
          sellerLocation: p.sellerLocation || '',
          productId: (p._id || p.id),
          productName: p.name,
          category: p.category,
          unit: p.unit,
          quantityBought: qty,
          pricePerUnit,
          totalPrice: qty * pricePerUnit,
          status: 'confirmed',
          transportRoute: transportRoute
        });
        if (!res.ok) throw new Error(res.error);
        showToast(`✅ ${p.name} ${t('purchaseSuccess') || 'purchased successfully!'}`, 'success');
        buyModal = null;
        myOrders = await apiFetchMyPurchases(user.id);
        activeTab = 'orders';
        render();
      } catch (err) {
        showToast(err.message || 'Purchase failed', 'error');
        confirmBtn.disabled = false;
        confirmBtn.textContent = t('confirmPurchase') || 'Confirm Purchase';
      }
    });
  }

  render();
}

function renderBrowse(filtered, categories) {
  return `
    <div class="buyer-filters-section">
      <div class="filters-header">
        <h2 class="filters-title">🌾 Explore Products</h2>
      </div>
      <div class="buyer-filters">
        <div class="search-wrapper">
          <span class="search-icon">🔍</span>
          <input class="form-input" type="text" id="search-input" placeholder="Search by product or location..." />
        </div>
        <select class="form-select category-filter" id="category-filter">
          <option value="">All Categories</option>
          ${categories.map((c) => `<option value="${c}">${c}</option>`).join('')}
        </select>
      </div>
    </div>
    ${filtered.length === 0
      ? `<div class="empty-state"><div class="empty-icon">🔍</div><h3>${t('noProductsFound')}</h3><p>${t('adjustFilters')}</p></div>`
      : `<div class="products-grid">${filtered.map(renderBuyerProductCard).join('')}</div>`}
  `;
}

function renderMyOrders(orders) {
  if (!orders.length) {
    return `<div class="empty-state"><div class="empty-icon">📋</div><h3>${t('noOrdersYet') || 'No orders yet'}</h3><p>${t('browseAndBuy') || 'Browse products and place your first order!'}</p></div>`;
  }
  return `<div class="orders-grid">${orders.map(renderMyOrderCard).join('')}</div>`;
}

function renderMyOrderCard(order) {
  const date = new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  return `
    <div class="order-card animate-up">
      <div class="order-card-header">
        <div>
          <div class="order-product-name">${order.productName || '—'}</div>
          <div class="order-buyer">🏪 ${order.sellerName || 'Seller'}</div>
        </div>
        <span class="badge badge-green" style="padding:0.3rem 0.75rem;border-radius:999px;font-size:0.75rem">✅ ${order.status}</span>
      </div>
      <div class="order-card-body">
        <div class="order-stat"><span>Qty</span><strong>${order.quantityBought} ${order.unit || ''}</strong></div>
        <div class="order-stat"><span>Price/unit</span><strong>₹${Number(order.pricePerUnit || 0).toLocaleString('en-IN')}</strong></div>
        <div class="order-stat"><span>Total Paid</span><strong style="color:var(--accent)">₹${Number(order.totalPrice || 0).toLocaleString('en-IN')}</strong></div>
        <div class="order-stat"><span>Date</span><strong>${date}</strong></div>
      </div>
    </div>
  `;
}

function renderBuyerProductCard(product) {
  const emoji = CATEGORY_EMOJIS[product.category] || '📦';
  const pid = escapeHtml(product._id || product.id);
  const phone = escapeHtml(product.sellerPhone || '');
  const waPhone = escapeHtml((product.sellerWhatsapp || phone).replace(/\D/g, ''));
  const sellerId = escapeHtml(product.sellerId || '');
  const isSoldOut = product.isSoldOut;
  const safeName = escapeHtml(product.name || '');
  const safeDesc = escapeHtml(product.description || '');
  const safeSellerName = escapeHtml(product.sellerName || '—');
  const safeSellerLoc = escapeHtml(product.sellerLocation || t('india') || 'India');
  
  return `
    <div class="product-card ${isSoldOut ? 'sold-out' : ''}">
      <div class="product-image">
        ${product.image ? `<img src="${escapeHtml(product.image)}" alt="${safeName}" style="${isSoldOut ? 'opacity:0.5' : ''}">` : `<span style="font-size:2.5rem;${isSoldOut ? 'opacity:0.5' : ''}">${emoji}</span>`}
        ${isSoldOut ? `<div class="sold-out-overlay">
          <div class="sold-out-badge">❌ Sold Out</div>
        </div>` : ''}
      </div>
      <div class="product-body">
        <h3 class="product-title">${safeName}</h3>
        <div class="product-meta">
          <span class="badge badge-green">${escapeHtml(product.category || t('general'))}</span>
          <span class="badge badge-gold">${escapeHtml(product.quantity || '')} ${escapeHtml(product.unit || '')}</span>
          ${isSoldOut ? `<span class="badge badge-red" style="background:#ff4757;color:white">Sold Out</span>` : ''}
        </div>
        <div class="product-price">₹${Number(product.price || 0).toLocaleString('en-IN')}<span>/${escapeHtml(product.unit || 'unit')}</span></div>
        ${safeDesc ? `<p style="font-size:0.82rem;color:var(--text-muted);margin-bottom:0.75rem;line-height:1.5">${safeDesc}</p>` : ''}
        <div class="product-seller-section">
          <div class="product-seller">
            <div class="product-seller-avatar">${safeSellerName.charAt(0).toUpperCase()}</div>
            <div class="product-seller-info">
              <a href="#" class="seller-name-link" data-seller-id="${sellerId}" style="text-decoration:none;color:inherit;cursor:pointer">
                <div class="product-seller-name">${safeSellerName}</div>
              </a>
              <div class="product-seller-loc">${safeSellerLoc}</div>
            </div>
          </div>
          <div class="product-seller-contact">
            ${waPhone ? `<button class="contact-icon-btn contact-wa-icon" data-phone="${waPhone}" data-crop="${safeName}" title="WhatsApp करें" ${isSoldOut ? 'disabled' : ''}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.67-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.076 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421-7.403h-.004c-1.052 0-2.082.356-2.906.999l-.208.13-2.155-.564.575 2.035-.132.213c-.697.848-1.065 1.829-1.065 2.848 0 2.837 2.31 5.146 5.154 5.146h.004c1.41 0 2.734-.545 3.731-1.533.997-.988 1.549-2.305 1.549-3.614 0-2.837-2.31-5.146-5.154-5.146M22 12c0 5.523-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2s10 4.477 10 10z"/>
              </svg>
            </button>` : ''}
            ${phone ? `<button class="contact-icon-btn contact-phone-icon" data-phone="${phone}" title="कॉल करें" ${isSoldOut ? 'disabled' : ''}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
              </svg>
            </button>` : ''}
          </div>
        </div>
        <div class="product-actions" style="margin-top:0.75rem;display:flex;gap:0.5rem;flex-wrap:wrap">
          <button class="btn btn-primary btn-sm buy-now-btn" data-id="${pid}" style="flex:1" ${isSoldOut ? 'disabled' : ''}>🛒 ${isSoldOut ? 'Sold Out' : (t('buyNow') || 'Buy Now')}</button>
          ${!isSoldOut && sellerId ? `<button class="btn btn-outline btn-sm wa-btn" data-seller-id="${sellerId}" data-phone="${waPhone}" data-crop="${safeName}">👤 ${t('viewProfile') || 'Profile'}</button>` : ''}
        </div>
        ${isSoldOut ? `<p style="font-size:0.75rem;color:#ff4757;margin-top:0.5rem;font-weight:600">⚠️ यह प्रोडक्ट अभी उपलब्ध नहीं है</p>` : ''}
        ${product.availableDate && !isSoldOut ? `<p style="font-size:0.75rem;color:var(--text-muted);margin-top:0.5rem">${t('available')}: ${escapeHtml(product.availableDate)}</p>` : ''}
      </div>
    </div>
  `;
}

function renderBuyModal(product) {
  return `
    <div class="map-modal-overlay" id="buy-modal-overlay" style="z-index:200">
      <div class="map-modal" style="max-width:520px">
        <div class="map-modal-header">
          <h3>🛒 ${product.name}</h3>
          <button class="btn btn-ghost btn-sm" id="cancel-buy-btn">✕</button>
        </div>
        <div style="padding:1.25rem">
          <div style="display:flex;justify-content:space-between;margin-bottom:1rem;padding:0.75rem;background:var(--surface);border-radius:0.75rem">
            <div>
              <div style="font-size:0.8rem;color:var(--text-muted)">Price per ${product.unit}</div>
              <div style="font-size:1.4rem;font-weight:700;color:var(--accent)">₹${Number(product.price).toLocaleString('en-IN')}</div>
            </div>
            <div>
              <div style="font-size:0.8rem;color:var(--text-muted)">Available</div>
              <div style="font-weight:600">${product.quantity} ${product.unit}</div>
            </div>
          </div>
          <p style="font-size:0.85rem;color:var(--text-muted);margin-bottom:1rem">📍 Seller: <strong>${product.sellerName}</strong> • ${product.sellerLocation || ''}</p>
          <form id="confirm-buy-form">
            <div class="form-group">
              <label class="form-label">Quantity (${product.unit}) *</label>
              <input class="form-input" type="number" id="buy-qty" min="1" max="${product.quantity}" placeholder="Enter quantity" required autofocus />
              <p style="font-size:0.75rem;color:var(--text-muted);margin-top:0.3rem">Max available: ${product.quantity} ${product.unit}</p>
            </div>
            
            <div class="form-group">
              <label class="form-label">🚚 Transportation Method *</label>
              <div class="transport-options">
                <label class="transport-option">
                  <input type="radio" name="transport-route" value="pickup" checked required />
                  <div class="transport-content">
                    <div class="transport-title">🏪 Pickup from Seller</div>
                    <div class="transport-desc">Go to seller's location and collect</div>
                  </div>
                </label>
                <label class="transport-option">
                  <input type="radio" name="transport-route" value="delivery" />
                  <div class="transport-content">
                    <div class="transport-title">🚚 Home Delivery</div>
                    <div class="transport-desc">Get delivered to your location</div>
                  </div>
                </label>
                <label class="transport-option">
                  <input type="radio" name="transport-route" value="local-transport" />
                  <div class="transport-content">
                    <div class="transport-title">🛣️ Via Local Transport</div>
                    <div class="transport-desc">Use local transport services</div>
                  </div>
                </label>
              </div>
            </div>
            
            <div id="buy-total-display" style="background:var(--surface);border-radius:0.75rem;padding:0.75rem;margin-bottom:1rem;text-align:center;display:none">
              <div style="font-size:0.8rem;color:var(--text-muted)">Total Amount</div>
              <div id="buy-total-value" style="font-size:1.5rem;font-weight:700;color:var(--accent)">₹0</div>
            </div>
            <button type="submit" class="btn btn-primary w-full btn-lg" id="confirm-buy-btn">✅ ${t('confirmPurchase') || 'Confirm Purchase'}</button>
          </form>
        </div>
      </div>
    </div>
  `;
}
