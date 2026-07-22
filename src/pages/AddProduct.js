// ============================================================
// Add Product Page
// ============================================================
import { navigate } from '../router.js';
import { getCurrentLang, t } from '../i18n/index.js';
import { renderNavbar } from '../components/Navbar.js';
import { getCurrentUser, apiSaveProduct } from '../store.js';
import { showToast } from '../components/Toast.js';
import { getProductPriceAdvisory } from '../api/gemini.js';

export function renderAddProductPage() {
  const user = getCurrentUser();
  if (!user || user.role !== 'seller') {
    navigate('/auth');
    return;
  }

  const app = document.getElementById('app');
  app.innerHTML = '';
  app.appendChild(renderNavbar());

  const cats = t('categories');
  const units = t('units');
  const catOptions = Array.isArray(cats)
    ? cats.map((c) => `<option value="${c}">${c}</option>`).join('')
    : '';
  const unitOptions = Array.isArray(units)
    ? units.map((u) => `<option value="${u}">${u}</option>`).join('')
    : '';

  const page = document.createElement('div');
  page.className = 'add-product-page page-enter';
  let advisory = null;
  let advisoryLoading = false;
  let advisoryError = '';
  let advisoryTimer = null;
  let advisoryRequestId = 0;

  function formatCurrency(value) {
    const amount = Number(value);
    if (!Number.isFinite(amount)) return '—';
    const maximumFractionDigits = amount < 100 ? 2 : 0;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits
    }).format(amount);
  }

  function formatAdvisoryDate(value) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  function comparisonLabel(comparison) {
    if (comparison === 'low') return t('priceSeemsLow');
    if (comparison === 'high') return t('priceSeemsHigh');
    if (comparison === 'fair') return t('priceSeemsFair');
    return '';
  }

  function renderPriceAdvisory() {
    if (advisoryLoading) {
      return `
        <div class="price-advisory-card">
          <div class="price-advisory-title">${t('priceAdvisoryTitle')}</div>
          <p class="price-advisory-note">${t('fetchingPriceAdvisory')}</p>
        </div>
      `;
    }

    if (advisory) {
      const comparison = comparisonLabel(advisory.comparison);
      const sampleMarkets = Array.isArray(advisory.sampleMarkets) ? advisory.sampleMarkets : [];

      return `
        <div class="price-advisory-card">
          <div class="price-advisory-header">
            <div>
              <div class="price-advisory-title">${t('priceAdvisoryTitle')}</div>
              <p class="price-advisory-note">${t('mandiBasedPriceHint')}</p>
            </div>
            <button type="button" class="btn btn-sm btn-gold" id="use-suggested-price-btn">
              ${t('useSuggestedPrice')}
            </button>
          </div>

          <div class="price-advisory-grid">
            <div class="price-advisory-pill">
              <span>${t('latestModalPrice')}</span>
              <strong>${formatCurrency(advisory.modalPrice)}</strong>
            </div>
            <div class="price-advisory-pill">
              <span>${t('recommendedMandiRange')}</span>
              <strong>${formatCurrency(advisory.minPrice)} - ${formatCurrency(advisory.maxPrice)}</strong>
            </div>
            <div class="price-advisory-pill">
              <span>${t('yourEnteredPrice')}</span>
              <strong>${formatCurrency(advisory.enteredPrice)}</strong>
            </div>
          </div>

          ${comparison ? `<div class="price-advisory-status status-${advisory.comparison}">${comparison}</div>` : ''}

          <p class="price-advisory-meta">
            ${t('marketReference')}: ${advisory.commodityMatched}
            ${advisory.locationUsed?.district ? ` • ${advisory.locationUsed.district}` : ''}
            ${advisory.locationUsed?.state ? `, ${advisory.locationUsed.state}` : ''}
            ${advisory.latestArrivalDate ? ` • ${formatAdvisoryDate(advisory.latestArrivalDate)}` : ''}
          </p>

          ${sampleMarkets.length ? `
            <div class="price-advisory-markets">
              <span>${t('sourceMarkets')}</span>
              <div>${sampleMarkets.map((item) => item.market).filter(Boolean).join(', ')}</div>
            </div>
          ` : ''}
        </div>
      `;
    }

    if (advisoryError) {
      return `
        <div class="price-advisory-card">
          <div class="price-advisory-title">${t('priceAdvisoryTitle')}</div>
          <p class="price-advisory-note">${advisoryError}</p>
        </div>
      `;
    }

    return '';
  }

  page.innerHTML = `
    <div class="container">
      <div class="ai-page-header">
        <button class="btn btn-ghost btn-sm back-btn" id="back-btn">${t('back')}</button>
        <div class="page-title-block">
          <h1>${t('addProductTitle')}</h1>
          <p>${t('listProduceForBuyers')}</p>
        </div>
      </div>

      <form class="add-product-form animate-up" id="add-product-form" novalidate>
        <div class="form-group" style="margin-bottom:1.5rem">
          <label class="form-label">${t('photo')}</label>
          <div class="upload-zone" id="photo-zone">
            <div class="upload-icon">IMG</div>
            <p>${t('dragDrop')}</p>
            <p style="font-size:0.8rem;color:var(--text-muted);margin-top:0.25rem">${t('imageUploadHint')}</p>
            <input type="file" id="photo-input" accept="image/*" style="display:none" />
          </div>
          <img id="photo-preview" class="upload-preview" style="display:none" />
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="prod-name">${t('productName')} *</label>
            <input class="form-input" type="text" id="prod-name" placeholder="${t('productNameExample')}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="prod-category">${t('category')}</label>
            <select class="form-select" id="prod-category">${catOptions}</select>
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="prod-quantity">${t('quantity')} *</label>
            <input class="form-input" type="number" id="prod-quantity" placeholder="500" min="1" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="prod-unit">${t('unit')}</label>
            <select class="form-select" id="prod-unit">${unitOptions}</select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="prod-price">${t('price')} *</label>
          <input class="form-input" type="number" id="prod-price" placeholder="${t('pricePerUnitPlaceholder')}" min="1" required />
          <div id="price-advisory-wrap" style="margin-top:0.85rem">${renderPriceAdvisory()}</div>
        </div>

        <div class="form-group">
          <label class="form-label" for="prod-desc">${t('description')}</label>
          <textarea class="form-input form-textarea" id="prod-desc" placeholder="${t('productDescriptionPlaceholder')}"></textarea>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label" for="prod-location">${t('location')}</label>
            <input class="form-input" type="text" id="prod-location"
              placeholder="${t('locationExample')}"
              value="${[user.village, user.district, user.state].filter(Boolean).join(', ')}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="prod-date">${t('availableDate')}</label>
            <input class="form-input" type="date" id="prod-date"
              min="${new Date().toISOString().split('T')[0]}"
              value="${new Date().toISOString().split('T')[0]}" />
          </div>
        </div>

        <div id="form-error" class="form-error" style="display:none;margin-top:0.5rem"></div>

        <div style="display:flex;gap:1rem;margin-top:1.5rem">
          <button type="button" class="btn btn-ghost" id="cancel-btn">${t('cancel')}</button>
          <button type="submit" class="btn btn-primary btn-lg" style="flex:1" id="submit-btn">
            ${t('submitProduct')}
          </button>
        </div>
      </form>
    </div>
  `;

  page.querySelector('#back-btn').addEventListener('click', () => navigate('/seller'));
  page.querySelector('#cancel-btn').addEventListener('click', () => navigate('/seller'));

  let photoBase64 = null;
  const photoZone = page.querySelector('#photo-zone');
  const photoInput = page.querySelector('#photo-input');
  const photoPreview = page.querySelector('#photo-preview');

  photoZone.addEventListener('click', () => photoInput.click());
  photoZone.addEventListener('dragover', (event) => {
    event.preventDefault();
    photoZone.classList.add('drag-over');
  });
  photoZone.addEventListener('dragleave', () => photoZone.classList.remove('drag-over'));
  photoZone.addEventListener('drop', (event) => {
    event.preventDefault();
    photoZone.classList.remove('drag-over');
    const file = event.dataTransfer.files[0];
    if (file) handlePhoto(file);
  });
  photoInput.addEventListener('change', (event) => {
    if (event.target.files[0]) handlePhoto(event.target.files[0]);
  });

  function attachAdvisoryActions() {
    page.querySelector('#use-suggested-price-btn')?.addEventListener('click', () => {
      if (!advisory || !Number.isFinite(Number(advisory.modalPrice))) return;
      page.querySelector('#prod-price').value = String(
        Number(advisory.modalPrice) < 100 ? Number(advisory.modalPrice).toFixed(2) : Math.round(Number(advisory.modalPrice))
      );
      scheduleAdvisoryFetch();
    });
  }

  function updateAdvisoryView() {
    const wrap = page.querySelector('#price-advisory-wrap');
    if (!wrap) return;
    wrap.innerHTML = renderPriceAdvisory();
    attachAdvisoryActions();
  }

  async function fetchAdvisory() {
    const productName = page.querySelector('#prod-name')?.value.trim() || '';
    const location = page.querySelector('#prod-location')?.value.trim() || '';
    const unit = page.querySelector('#prod-unit')?.value || '';
    const enteredPrice = page.querySelector('#prod-price')?.value || '';

    if (productName.length < 2) {
      advisory = null;
      advisoryError = '';
      advisoryLoading = false;
      updateAdvisoryView();
      return;
    }

    const requestId = ++advisoryRequestId;
    advisoryLoading = true;
    advisoryError = '';
    updateAdvisoryView();

    const nextAdvisory = await getProductPriceAdvisory({
      productName,
      location,
      unit,
      enteredPrice
    });

    if (requestId !== advisoryRequestId) return;

    advisoryLoading = false;
    if (nextAdvisory) {
      advisory = nextAdvisory;
      advisoryError = '';
    } else {
      advisory = null;
      advisoryError = t('priceAdvisoryUnavailable');
    }
    updateAdvisoryView();
  }

  function scheduleAdvisoryFetch() {
    if (advisoryTimer) {
      clearTimeout(advisoryTimer);
    }
    advisoryTimer = window.setTimeout(fetchAdvisory, 450);
  }

  ['#prod-name', '#prod-location', '#prod-unit', '#prod-price'].forEach((selector) => {
    const node = page.querySelector(selector);
    node?.addEventListener('input', scheduleAdvisoryFetch);
    node?.addEventListener('change', scheduleAdvisoryFetch);
  });

  function handlePhoto(file) {
    if (file.size > 5 * 1024 * 1024) {
      showToast(t('imageTooLarge'), 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      photoBase64 = event.target.result;
      photoPreview.src = photoBase64;
      photoPreview.style.display = 'block';
      photoZone.querySelector('p').textContent = t('photoSelected');
    };
    reader.readAsDataURL(file);
  }

  page.querySelector('#add-product-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const errEl = page.querySelector('#form-error');
    const name = page.querySelector('#prod-name').value.trim();
    const quantity = page.querySelector('#prod-quantity').value;
    const price = page.querySelector('#prod-price').value;

    if (!name || !quantity || !price) {
      errEl.textContent = t('pleaseFillRequiredFields');
      errEl.style.display = 'block';
      return;
    }

    const product = {
      sellerId: user.id,
      sellerName: user.name,
      sellerPhone: user.mobile,
      sellerWhatsapp: user.whatsapp || user.mobile,
      sellerLocation: page.querySelector('#prod-location').value.trim(),
      name,
      quantity,
      price,
      category: page.querySelector('#prod-category').value,
      unit: page.querySelector('#prod-unit').value,
      description: page.querySelector('#prod-desc').value.trim(),
      location: page.querySelector('#prod-location').value.trim(),
      availableDate: page.querySelector('#prod-date').value,
      image: photoBase64,
    };

    const submitBtn = page.querySelector('#submit-btn');
    submitBtn.disabled = true;
    submitBtn.textContent = t('saving') || 'Saving...';
    try {
      const res = await apiSaveProduct(product);
      if (!res.ok) throw new Error(res.error);
      showToast(t('productAdded'), 'success');
      navigate('/seller');
    } catch (err) {
      errEl.textContent = err.message || t('serverError') || 'Server error';
      errEl.style.display = 'block';
      submitBtn.disabled = false;
      submitBtn.textContent = t('submitProduct');
    }
  });

  app.appendChild(page);
}
