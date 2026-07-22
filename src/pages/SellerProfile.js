// ============================================================
// Seller Profile — View seller details & direct messaging
// ============================================================
import { navigate } from '../router.js';
import { t, getCurrentLang } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { getCurrentUser, apiFetchProducts } from '../store.js';
import { showToast } from '../components/Toast.js';

const CATEGORY_EMOJIS = {
  Grains: '🌾', Vegetables: '🥦', Fruits: '🍎', Spices: '🌶️',
  Oilseeds: '🫒', 'Cash Crops': '💰', Pulses: '🫘', Other: '📦'
};

export async function renderSellerProfile(params) {
  const user = getCurrentUser();
  if (!user) {
    navigate('/auth');
    return;
  }

  const sellerId = params?.id;
  if (!sellerId) {
    navigate('/buyer');
    return;
  }

  const app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(renderNavbar());

  const page = document.createElement('div');
  page.className = 'seller-profile-page page-enter';
  app.appendChild(page);

  // Fetch seller's products
  let allProducts = [];
  try {
    allProducts = await apiFetchProducts();
  } catch (err) {
    console.error('Failed to fetch products:', err);
  }

  // Find seller's products
  const sellerProducts = allProducts.filter((p) => String(p.sellerId || '') === String(sellerId || ''));
  
  if (!sellerProducts.length) {
    page.innerHTML = `
      <div class="container">
        <button class="btn btn-ghost btn-sm" id="back-btn" style="margin-bottom:1rem">${t('back')}</button>
        <div class="empty-state">
          <div class="empty-icon">🔍</div>
          <h3>${t('sellerNotFound') || 'Seller not found'}</h3>
          <p>${t('noProductsFromSeller') || 'This seller has no active products'}</p>
        </div>
      </div>
    `;
    page.querySelector('#back-btn')?.addEventListener('click', () => navigate('/buyer'));
    return;
  }

  // Get seller details from first product
  const sellerInfo = {
    id: sellerId,
    name: sellerProducts[0].sellerName || 'Seller',
    phone: sellerProducts[0].sellerPhone || '',
    whatsapp: sellerProducts[0].sellerWhatsapp || sellerProducts[0].sellerPhone || '',
    location: sellerProducts[0].sellerLocation || t('india')
  };

  let searchQuery = '';

  function render() {
    const filtered = sellerProducts.filter((product) => {
      return !searchQuery || 
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.category || '').toLowerCase().includes(searchQuery.toLowerCase());
    });

    const waPhone = (sellerInfo.whatsapp || sellerInfo.phone).replace(/\D/g, '');

    page.innerHTML = `
      <div class="container">
        <button class="btn btn-ghost btn-sm" id="back-btn" style="margin-bottom:1.5rem">${t('back')}</button>
        
        <div class="seller-profile-card" style="background:var(--surface);border-radius:1rem;padding:1.5rem;margin-bottom:2rem;border:1px solid var(--border)">
          <div style="display:flex;gap:1.5rem;align-items:flex-start">
            <div style="width:80px;height:80px;background:var(--accent);border-radius:999px;display:flex;align-items:center;justify-content:center;color:white;font-size:2.5rem;font-weight:700;flex-shrink:0">
              ${(sellerInfo.name || '?').charAt(0).toUpperCase()}
            </div>
            <div style="flex:1">
              <h1 style="margin:0;font-size:1.5rem;margin-bottom:0.3rem">${sellerInfo.name}</h1>
              <div style="display:flex;gap:0.75rem;margin-bottom:1rem;flex-wrap:wrap">
                <span style="padding:0.4rem 0.75rem;background:var(--accent);color:white;border-radius:999px;font-size:0.8rem">👤 ${t('farmer') || 'Farmer Seller'}</span>
                <span style="padding:0.4rem 0.75rem;background:var(--text-muted);color:white;border-radius:999px;font-size:0.8rem">📦 ${sellerProducts.length} ${t('productsLabel') || 'Products'}</span>
              </div>
              <p style="margin:0;color:var(--text-secondary);font-size:0.95rem">📍 ${sellerInfo.location}</p>
              ${sellerInfo.phone ? `<p style="margin:0.3rem 0 0 0;color:var(--text-secondary);font-size:0.9rem">📱 ${sellerInfo.phone}</p>` : ''}
            </div>
          </div>

          <div style="display:flex;gap:0.75rem;margin-top:1.5rem;flex-wrap:wrap">
            ${waPhone ? `
              <button class="btn btn-primary btn-lg" id="wa-contact-btn" data-phone="${waPhone}">
                💬 ${t('whatsappContact') || 'Contact on WhatsApp'}
              </button>
            ` : ''}
            ${sellerInfo.phone ? `
              <a href="tel:${sellerInfo.phone}" class="btn btn-outline btn-lg" style="text-decoration:none;display:inline-flex;align-items:center">
                📞 ${t('callSeller') || 'Call'}
              </a>
            ` : ''}
          </div>
        </div>

        <h2 style="margin-bottom:1rem;font-size:1.3rem">${sellerInfo.name}'s ${t('products') || 'Products'}</h2>

        <div class="buyer-filters" style="margin-bottom:1.5rem">
          <div class="search-wrapper">
            <span class="search-icon">🔍</span>
            <input class="form-input" type="text" id="search-products" placeholder="${t('searchPlaceholder')}" />
          </div>
        </div>

        ${filtered.length === 0
          ? `<div class="empty-state"><div class="empty-icon">🔍</div><h3>${t('noProductsFound')}</h3></div>`
          : `<div class="products-grid">${filtered.map(renderSellerProductCard).join('')}</div>`
        }
      </div>
    `;

    page.querySelector('#back-btn')?.addEventListener('click', () => navigate('/buyer'));

    page.querySelector('#search-products')?.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render();
    });

    page.querySelector('#wa-contact-btn')?.addEventListener('click', () => {
      const phone = page.querySelector('#wa-contact-btn').dataset.phone;
      const message = encodeURIComponent(
        t('buyerWhatsappInitialMessage', { seller: sellerInfo.name }) || 
        `Hi ${sellerInfo.name}, I'm interested in your products on Krishi Sahayak Kendra. Can we connect?`
      );
      window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
    });

    page.querySelectorAll('.buy-now-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const productId = btn.dataset.id;
        const product = allProducts.find((p) => (p._id || p.id) === productId);
        if (product) {
          // Trigger buy modal or navigate to buyer dashboard with product info
          showToast('✅ Adding to cart...', 'success');
          // You can implement a cart feature here
        }
      });
    });
  }

  render();
}

function renderSellerProductCard(product) {
  const emoji = CATEGORY_EMOJIS[product.category] || '📦';
  const pid = product._id || product.id;
  
  return `
    <div class="product-card">
      <div class="product-image">
        ${product.image ? `<img src="${product.image}" alt="${product.name}">` : `<span style="font-size:2.5rem">${emoji}</span>`}
      </div>
      <div class="product-body">
        <h3 class="product-title">${product.name}</h3>
        <div class="product-meta">
          <span class="badge badge-green">${product.category || 'General'}</span>
          <span class="badge badge-gold">${product.quantity} ${product.unit}</span>
        </div>
        <div class="product-price">₹${Number(product.price).toLocaleString('en-IN')}<span>/${product.unit}</span></div>
        ${product.description ? `<p style="font-size:0.82rem;color:var(--text-muted);margin-bottom:0.75rem;line-height:1.5">${product.description}</p>` : ''}
        <div style="margin-top:0.75rem">
          <button class="btn btn-primary btn-sm buy-now-btn w-full" data-id="${pid}">🛒 Buy Now</button>
        </div>
        ${product.availableDate ? `<p style="font-size:0.75rem;color:var(--text-muted);margin-top:0.5rem">Available: ${product.availableDate}</p>` : ''}
      </div>
    </div>
  `;
}
