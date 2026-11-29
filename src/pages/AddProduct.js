// ============================================================
// Multi-Product Add Page — Krishi Sahayak Kendra
// List one or multiple different produce listings at once!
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

  const lang = getCurrentLang() || 'en';
  const cats = t('categories');
  const units = t('units');
  const catOptions = Array.isArray(cats)
    ? cats.map((c) => `<option value="${c}">${c}</option>`).join('')
    : '';
  const unitOptions = Array.isArray(units)
    ? units.map((u) => `<option value="${u}">${u}</option>`).join('')
    : '';

  const userLocation = [user.village, user.district, user.state].filter(Boolean).join(', ') || '';
  const todayStr = new Date().toISOString().split('T')[0];

  let nextItemId = 1;
  const items = [
    {
      id: nextItemId++,
      name: '',
      category: Array.isArray(cats) ? cats[0] : 'Grains',
      quantity: '',
      unit: Array.isArray(units) ? units[0] : 'kg',
      price: '',
      description: '',
      location: userLocation,
      availableDate: todayStr,
      photoBase64: null,
      advisory: null,
      advisoryLoading: false,
      advisoryError: ''
    }
  ];

  const page = document.createElement('div');
  page.className = 'add-product-page page-enter';

  page.innerHTML = `
    <div class="container" style="max-width:860px">
      <div class="ai-page-header">
        <button class="btn btn-ghost btn-sm back-btn" id="back-btn">${t('back')}</button>
        <div class="page-title-block">
          <h1>📦 ${lang === 'hi' ? 'अपनी फसलें सूचीबद्ध करें' : 'List Produce for Sale'}</h1>
          <p>${lang === 'hi' ? 'एक साथ एक या एक से अधिक अलग-अलग फसलें जोड़ें' : 'Add one or multiple different crops at once for buyers'}</p>
        </div>
      </div>

      <form class="add-product-form animate-up" id="bulk-product-form" novalidate>
        <div id="items-container" class="items-container"></div>

        <div class="add-more-row" style="margin-top:1.5rem;margin-bottom:1.5rem">
          <button type="button" class="btn btn-outline w-full" id="add-another-btn" style="border-style:dashed;padding:0.9rem;font-size:1rem;font-weight:600">
            ➕ ${lang === 'hi' ? '+ एक और फसल जोड़ें' : '+ Add Another Product'}
          </button>
        </div>

        <div id="form-error" class="form-error" style="display:none;margin-bottom:1rem"></div>

        <div style="display:flex;gap:1rem;margin-top:1rem">
          <button type="button" class="btn btn-ghost" id="cancel-btn">${t('cancel')}</button>
          <button type="submit" class="btn btn-primary btn-lg" style="flex:1" id="submit-btn">
            🚀 ${lang === 'hi' ? 'सभी फसलें सूचीबद्ध करें' : 'List All Products'}
          </button>
        </div>
      </form>
    </div>
  `;

  page.querySelector('#back-btn').addEventListener('click', () => navigate('/seller'));
  page.querySelector('#cancel-btn').addEventListener('click', () => navigate('/seller'));

  const itemsContainer = page.querySelector('#items-container');
  const submitBtn = page.querySelector('#submit-btn');

  function renderItems() {
    itemsContainer.innerHTML = items.map((item, index) => renderItemCard(item, index)).join('');
    attachItemEventListeners();
    updateSubmitButtonLabel();
  }

  function updateSubmitButtonLabel() {
    const count = items.length;
    if (count > 1) {
      submitBtn.innerHTML = `🚀 ${lang === 'hi' ? `सभी ${count} फसलें सूचीबद्ध करें` : `List All ${count} Products`}`;
    } else {
      submitBtn.innerHTML = `🚀 ${t('submitProduct') || 'Submit Product'}`;
    }
  }

  function renderItemCard(item, index) {
    const isMultiple = items.length > 1;
    return `
      <div class="card product-item-card" data-id="${item.id}" style="margin-bottom:1.5rem;padding:1.5rem;position:relative;border:1px solid var(--border)">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1.25rem;border-bottom:1px solid var(--border);padding-bottom:0.75rem">
          <h3 style="margin:0;font-size:1.1rem;font-weight:700;color:var(--text-primary)">
            🌱 ${lang === 'hi' ? `फसल #${index + 1}` : `Product #${index + 1}`}
          </h3>
          ${isMultiple ? `
            <button type="button" class="btn btn-sm btn-ghost remove-item-btn" data-id="${item.id}" style="color:var(--red-400)">
              🗑️ ${lang === 'hi' ? 'हटाएं' : 'Remove'}
            </button>
          ` : ''}
        </div>

        <!-- Image Upload -->
        <div class="form-group" style="margin-bottom:1.25rem">
          <label class="form-label">${t('photo')}</label>
          <div class="upload-zone photo-zone" data-id="${item.id}" style="padding:1rem">
            <div class="upload-icon">📷</div>
            <p>${t('dragDrop')}</p>
            <p style="font-size:0.8rem;color:var(--text-muted);margin-top:0.25rem">${t('imageUploadHint')}</p>
            <input type="file" class="photo-input" data-id="${item.id}" accept="image/*" style="display:none" />
          </div>
          <img class="upload-preview photo-preview" data-id="${item.id}" src="${item.photoBase64 || ''}" style="display:${item.photoBase64 ? 'block' : 'none'};max-height:160px;margin-top:0.5rem;border-radius:8px;object-fit:cover" />
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">${t('productName')} *</label>
            <input class="form-input prod-name" data-id="${item.id}" type="text" placeholder="${t('productNameExample')}" value="${escapeAttr(item.name)}" required />
          </div>
          <div class="form-group">
            <label class="form-label">${t('category')}</label>
            <select class="form-select prod-category" data-id="${item.id}">
              ${Array.isArray(cats) ? cats.map(c => `<option value="${c}" ${c === item.category ? 'selected' : ''}>${c}</option>`).join('') : ''}
            </select>
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">${t('quantity')} *</label>
            <input class="form-input prod-quantity" data-id="${item.id}" type="number" placeholder="500" min="1" value="${escapeAttr(item.quantity)}" required />
          </div>
          <div class="form-group">
            <label class="form-label">${t('unit')}</label>
            <select class="form-select prod-unit" data-id="${item.id}">
              ${Array.isArray(units) ? units.map(u => `<option value="${u}" ${u === item.unit ? 'selected' : ''}>${u}</option>`).join('') : ''}
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">${t('price')} *</label>
          <input class="form-input prod-price" data-id="${item.id}" type="number" placeholder="${t('pricePerUnitPlaceholder')}" min="1" value="${escapeAttr(item.price)}" required />
        </div>

        <div class="form-group">
          <label class="form-label">${t('description')}</label>
          <textarea class="form-input form-textarea prod-desc" data-id="${item.id}" placeholder="${t('productDescriptionPlaceholder')}" rows="2">${escapeText(item.description)}</textarea>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">${t('location')}</label>
            <input class="form-input prod-location" data-id="${item.id}" type="text" placeholder="${t('locationExample')}" value="${escapeAttr(item.location)}" />
          </div>
          <div class="form-group">
            <label class="form-label">${t('availableDate')}</label>
            <input class="form-input prod-date" data-id="${item.id}" type="date" min="${todayStr}" value="${escapeAttr(item.availableDate)}" />
          </div>
        </div>
      </div>
    `;
  }

  function escapeAttr(str) {
    return String(str || '').replace(/"/g, '&quot;');
  }

  function escapeText(str) {
    return String(str || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function syncItemsFromDOM() {
    items.forEach(item => {
      const card = page.querySelector(`.product-item-card[data-id="${item.id}"]`);
      if (!card) return;
      const nameEl = card.querySelector('.prod-name');
      const catEl = card.querySelector('.prod-category');
      const qtyEl = card.querySelector('.prod-quantity');
      const unitEl = card.querySelector('.prod-unit');
      const priceEl = card.querySelector('.prod-price');
      const descEl = card.querySelector('.prod-desc');
      const locEl = card.querySelector('.prod-location');
      const dateEl = card.querySelector('.prod-date');

      if (nameEl) item.name = nameEl.value;
      if (catEl) item.category = catEl.value;
      if (qtyEl) item.quantity = qtyEl.value;
      if (unitEl) item.unit = unitEl.value;
      if (priceEl) item.price = priceEl.value;
      if (descEl) item.description = descEl.value;
      if (locEl) item.location = locEl.value;
      if (dateEl) item.availableDate = dateEl.value;
    });
  }

  function attachItemEventListeners() {
    // Photo upload handling for each item card
    page.querySelectorAll('.photo-zone').forEach(zone => {
      const id = Number(zone.dataset.id);
      const input = page.querySelector(`.photo-input[data-id="${id}"]`);
      zone.addEventListener('click', () => input?.click());
      zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
      zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('drag-over');
        if (e.dataTransfer.files[0]) handleItemPhoto(id, e.dataTransfer.files[0]);
      });
    });

    page.querySelectorAll('.photo-input').forEach(input => {
      const id = Number(input.dataset.id);
      input.addEventListener('change', (e) => {
        if (e.target.files[0]) handleItemPhoto(id, e.target.files[0]);
      });
    });

    // Inputs value syncing to item objects
    ['prod-name', 'prod-category', 'prod-quantity', 'prod-unit', 'prod-price', 'prod-desc', 'prod-location', 'prod-date'].forEach(field => {
      page.querySelectorAll(`.${field}`).forEach(input => {
        const id = Number(input.dataset.id);
        const item = items.find(i => i.id === id);
        if (!item) return;

        const propMap = {
          'prod-name': 'name',
          'prod-category': 'category',
          'prod-quantity': 'quantity',
          'prod-unit': 'unit',
          'prod-price': 'price',
          'prod-desc': 'description',
          'prod-location': 'location',
          'prod-date': 'availableDate'
        };

        input.addEventListener('input', (e) => { item[propMap[field]] = e.target.value; });
        input.addEventListener('change', (e) => { item[propMap[field]] = e.target.value; });
      });
    });

    // Remove buttons
    page.querySelectorAll('.remove-item-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        syncItemsFromDOM();
        const id = Number(btn.dataset.id);
        if (items.length > 1) {
          const idx = items.findIndex(i => i.id === id);
          if (idx !== -1) {
            items.splice(idx, 1);
            renderItems();
          }
        }
      });
    });
  }

  function handleItemPhoto(itemId, file) {
    if (file.size > 5 * 1024 * 1024) {
      showToast(t('imageTooLarge'), 'error');
      return;
    }

    const item = items.find(i => i.id === itemId);
    if (!item) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      item.photoBase64 = event.target.result;
      const preview = page.querySelector(`.photo-preview[data-id="${itemId}"]`);
      if (preview) {
        preview.src = item.photoBase64;
        preview.style.display = 'block';
      }
    };
    reader.readAsDataURL(file);
  }

  // Add another product button handler
  page.querySelector('#add-another-btn').addEventListener('click', () => {
    syncItemsFromDOM();
    items.push({
      id: nextItemId++,
      name: '',
      category: Array.isArray(cats) ? cats[0] : 'Grains',
      quantity: '',
      unit: Array.isArray(units) ? units[0] : 'kg',
      price: '',
      description: '',
      location: userLocation,
      availableDate: todayStr,
      photoBase64: null
    });
    renderItems();

    // Scroll to the newly added item and focus its product name
    const newCard = page.querySelector(`.product-item-card[data-id="${nextItemId - 1}"]`);
    if (newCard) {
      newCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      newCard.querySelector('.prod-name')?.focus();
    }
  });

  // Bulk Form Submit Handler
  page.querySelector('#bulk-product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    syncItemsFromDOM();

    const errEl = page.querySelector('#form-error');
    errEl.style.display = 'none';

    // Validate all items
    let invalidCount = 0;
    const formattedProducts = items.map((item) => {
      const name = String(item.name || '').trim();
      const quantity = String(item.quantity || '').trim();
      const price = String(item.price || '').trim();

      if (!name || !quantity || !price) {
        invalidCount++;
      }

      return {
        sellerId: user.id,
        sellerName: user.name,
        sellerPhone: user.mobile,
        sellerWhatsapp: user.whatsapp || user.mobile,
        sellerLocation: item.location.trim() || userLocation,
        name,
        quantity,
        price,
        category: item.category,
        unit: item.unit,
        description: item.description.trim(),
        location: item.location.trim() || userLocation,
        availableDate: item.availableDate || todayStr,
        image: item.photoBase64
      };
    });

    if (invalidCount > 0) {
      errEl.textContent = lang === 'hi'
        ? `कृपया सभी ${items.length} फसलों के आवश्यक फ़ील्ड (नाम, मात्रा, मूल्य) भरें।`
        : `Please fill required fields (Name, Quantity, Price) for all ${items.length} products.`;
      errEl.style.display = 'block';
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = lang === 'hi' ? 'सहेजा जा रहा है...' : 'Saving all products...';

    try {
      const res = await apiSaveProduct(formattedProducts);
      if (res && res.ok === false) {
        throw new Error(res.error || 'Failed to list products');
      }

      showToast(
        items.length > 1
          ? (lang === 'hi' ? `सभी ${items.length} फसलें सफलतापूर्वक सूचीबद्ध हो गईं!` : `All ${items.length} products listed successfully!`)
          : (t('productAdded') || 'Product added successfully!'),
        'success'
      );
      navigate('/seller');
    } catch (err) {
      errEl.textContent = err.message || t('serverError') || 'Server error';
      errEl.style.display = 'block';
      submitBtn.disabled = false;
      updateSubmitButtonLabel();
    }
  });

  // Initial render of item cards
  renderItems();

  app.appendChild(page);
}
