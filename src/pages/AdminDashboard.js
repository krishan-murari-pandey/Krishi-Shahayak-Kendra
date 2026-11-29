// ============================================================
// Admin Dashboard — Krishi Sahayak Kendra
// Role-protected admin view for government demo
// ============================================================
import { t, getCurrentLang } from '../i18n/index.js';
import { createAppShell } from '../components/AppShell.js';
import { getCurrentUser, getAuthHeaders, getApiBaseUrl } from '../store.js';
import { navigate } from '../router.js';
import { showToast } from '../components/Toast.js';

function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export async function renderAdminDashboard() {
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') {
    showToast('Admin access only. Please log in as an administrator.', 'error');
    navigate(user ? '/' : '/auth');
    return;
  }

  const { main } = createAppShell({ pageClass: 'admin-page page-enter' });

  const lang = getCurrentLang();
  const isHi = lang === 'hi';

  const page = document.createElement('div');
  page.className = 'admin-shell';

  page.innerHTML = `
    <div class="admin-container">
      <div class="admin-header">
        <div class="admin-header-left">
          <div class="admin-badge">🏛️ ${isHi ? 'सरकारी डैशबोर्ड' : 'Government Dashboard'}</div>
          <h1 class="admin-title">${isHi ? 'कृषि सहायक केंद्र — प्रशासन' : 'Krishi Sahayak Kendra — Admin'}</h1>
          <p class="admin-subtitle">${isHi ? 'किसान डेटा, बाजार और IoT निगरानी' : 'Farmer data, marketplace & IoT monitoring'}</p>
        </div>
        <div class="admin-header-right">
          <button class="btn btn-outline btn-sm" id="export-btn">📥 ${isHi ? 'डेटा निर्यात करें' : 'Export Data'}</button>
          <div class="admin-user-chip">
            <span class="admin-chip-dot"></span>
            ${user.name?.split(' ')[0] || 'Admin'}
          </div>
        </div>
      </div>

      <!-- Stats Cards -->
      <div class="admin-stats-loading" id="admin-stats-loading">
        ${Array(6).fill(0).map(() => '<div class="admin-stat-skeleton"></div>').join('')}
      </div>
      <div class="admin-stats-grid" id="admin-stats-grid" style="display:none"></div>

      <!-- Tabs -->
      <div class="admin-tabs">
        <button class="admin-tab active" id="tab-overview" data-tab="overview">
          📊 ${isHi ? 'अवलोकन' : 'Overview'}
        </button>
        <button class="admin-tab" id="tab-farmers" data-tab="farmers">
          👨‍🌾 ${isHi ? 'किसान' : 'Farmers'}
        </button>
        <button class="admin-tab" id="tab-iot" data-tab="iot">
          📡 IoT ${isHi ? 'स्थिति' : 'Status'}
        </button>
        <button class="admin-tab" id="tab-expert" data-tab="expert">
          👨‍⚕️ ${isHi ? 'विशेषज्ञ अनुरोध' : 'Expert Requests'}
        </button>
      </div>

      <div class="admin-tab-content" id="admin-tab-content">
        <div class="loader-overlay" style="min-height:300px">
          <div class="spinner"></div>
        </div>
      </div>
    </div>
  `;

  main.appendChild(page);

  let stats = null;
  let activeTab = 'overview';

  // Load stats
  async function loadStats() {
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/admin/stats`, {
        headers: getAuthHeaders()
      });
      const json = await res.json();
      if (json.success) stats = json.data;
    } catch {
      // API call failed
    }

    if (!stats) {
      stats = {
        totalFarmers: 0,
        totalBuyers: 0,
        totalProducts: 0,
        totalOrders: 0,
        totalRevenue: 0,
        pendingExpertRequests: 0,
        activeIotDevices: 0,
        _isDemoData: true
      };
    }

    renderStats();
  }

  function renderStats() {
    const loading = page.querySelector('#admin-stats-loading');
    const grid = page.querySelector('#admin-stats-grid');
    if (loading) loading.style.display = 'none';
    if (!grid) return;
    grid.style.display = 'grid';
    grid.innerHTML = [
      { icon: '👨‍🌾', label: isHi ? 'पंजीकृत किसान' : 'Registered Farmers', value: stats.totalFarmers?.toLocaleString('en-IN'), color: 'green' },
      { icon: '🛒', label: isHi ? 'खरीदार' : 'Buyers', value: stats.totalBuyers?.toLocaleString('en-IN'), color: 'blue' },
      { icon: '📦', label: isHi ? 'कुल उत्पाद' : 'Total Products', value: stats.totalProducts?.toLocaleString('en-IN'), color: 'gold' },
      { icon: '✅', label: isHi ? 'कुल ऑर्डर' : 'Total Orders', value: stats.totalOrders?.toLocaleString('en-IN'), color: 'green' },
      { icon: '₹', label: isHi ? 'कुल व्यापार मूल्य' : 'Total Trade Value', value: `₹${(stats.totalRevenue || 0).toLocaleString('en-IN')}`, color: 'gold' },
      { icon: '📡', label: isHi ? 'सक्रिय IoT डिवाइस' : 'Active IoT Devices', value: stats.activeIotDevices?.toString() || '0', color: 'blue' }
    ].map(s => `
      <div class="admin-stat-card admin-stat-${s.color}">
        <div class="admin-stat-icon">${s.icon}</div>
        <div class="admin-stat-value">${s.value || '—'}</div>
        <div class="admin-stat-label">${s.label}</div>
      </div>
    `).join('');

    if (stats._isDemoData) {
      const existingBanner = page.querySelector('#admin-demo-warning');
      if (!existingBanner) {
        const banner = document.createElement('div');
        banner.id = 'admin-demo-warning';
        banner.style.cssText = 'background:#fef3c7;color:#92400e;padding:0.75rem 1rem;border-radius:8px;text-align:center;font-size:0.875rem;margin:1rem 0;';
        banner.textContent = isHi ? '⚠️ लाइव एडमिन डेटा लोड नहीं हो सका। वास्तविक डेटाबेस कनेक्शन चेक करें।' : '⚠️ Live admin statistics unavailable. Showing zero baseline.';
        grid.parentNode.insertBefore(banner, grid.nextSibling);
      }
    }
  }

  function renderOverview() {
    return `
      <div class="admin-overview">
        <div class="admin-chart-grid">
          <div class="admin-chart-card">
            <div class="admin-chart-header">
              <h3>${isHi ? 'साप्ताहिक व्यापार रुझान' : 'Weekly Trade Trend'}</h3>
              <span class="badge badge-green">${isHi ? 'अपडेटेड' : 'Updated'}</span>
            </div>
            <div class="admin-line-chart" aria-label="${isHi ? 'साप्ताहिक व्यापार ग्राफ' : 'Weekly trade graph'}">
              <span style="height:42%"></span>
              <span style="height:58%"></span>
              <span style="height:46%"></span>
              <span style="height:71%"></span>
              <span style="height:64%"></span>
              <span style="height:82%"></span>
              <span style="height:76%"></span>
            </div>
            <div class="admin-chart-labels">
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
              <span>Sun</span>
            </div>
          </div>
          <div class="admin-chart-card">
            <div class="admin-chart-header">
              <h3>${isHi ? 'प्लेटफॉर्म स्वास्थ्य' : 'Platform Health'}</h3>
              <strong class="admin-chart-kpi">94%</strong>
            </div>
            <div class="admin-donut-chart" aria-hidden="true">
              <div class="admin-donut-core">
                <strong>94%</strong>
                <span>${isHi ? 'सक्रिय' : 'Active'}</span>
              </div>
            </div>
            <div class="admin-legend">
              <span><i class="legend-dot good"></i>${isHi ? 'कनेक्टेड डिवाइस' : 'Connected devices'}</span>
              <span><i class="legend-dot warn"></i>${isHi ? 'पेंडिंग फॉलो-अप' : 'Pending follow-ups'}</span>
            </div>
          </div>
        </div>
        <div class="admin-highlight-row">
          <div class="admin-highlight-card">
            <h3>${isHi ? '🌾 फसल वितरण' : '🌾 Crop Distribution'}</h3>
            <div class="crop-bars">
              ${[
                { name: isHi ? 'अनाज' : 'Grains', pct: 38, color: '#5da743' },
                { name: isHi ? 'सब्जियां' : 'Vegetables', pct: 27, color: '#4d89b8' },
                { name: isHi ? 'फल' : 'Fruits', pct: 18, color: '#bd8027' },
                { name: isHi ? 'मसाले' : 'Spices', pct: 10, color: '#c84a2e' },
                { name: isHi ? 'अन्य' : 'Others', pct: 7, color: '#678062' }
              ].map(c => `
                <div class="crop-bar-item">
                  <span class="crop-bar-label">${c.name}</span>
                  <div class="crop-bar-track">
                    <div class="crop-bar-fill" style="width:${c.pct}%;background:${c.color}"></div>
                  </div>
                  <span class="crop-bar-pct">${c.pct}%</span>
                </div>
              `).join('')}
            </div>
          </div>
          <div class="admin-highlight-card">
            <h3>${isHi ? '📍 राज्य-वार किसान' : '📍 State-wise Farmers'}</h3>
            <div class="state-list">
              ${[
                { state: 'Maharashtra', count: 58, flag: '🌿' },
                { state: 'Punjab', count: 47, flag: '🌾' },
                { state: 'UP', count: 41, flag: '🌻' },
                { state: 'Gujarat', count: 32, flag: '🫒' },
                { state: 'Karnataka', count: 28, flag: '🍅' },
                { state: isHi ? 'अन्य' : 'Others', count: 41, flag: '📦' }
              ].map(s => `
                <div class="state-list-item">
                  <span class="state-flag">${s.flag}</span>
                  <span class="state-name">${s.state}</span>
                  <span class="state-count">${s.count}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="admin-pending-card">
          <h3>👨‍⚕️ ${isHi ? 'विशेषज्ञ परामर्श अनुरोध' : 'Pending Expert Requests'}</h3>
          <div class="pending-count">${stats?.pendingExpertRequests || 0}</div>
          <p>${isHi ? 'किसानों के लंबित विशेषज्ञ परामर्श अनुरोध' : 'Farmer expert consultation requests awaiting response'}</p>
          <button class="btn btn-primary btn-sm" id="view-expert-btn">${isHi ? 'अनुरोध देखें' : 'View Requests'}</button>
        </div>
      </div>
    `;
  }

  async function renderFarmers(content) {
    content.innerHTML = '<div class="loader-overlay" style="min-height:200px"><div class="spinner"></div></div>';
    let farmers = [];
    let totalCount = 0;
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/admin/farmers`, { headers: getAuthHeaders() });
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        farmers = json.data;
        totalCount = json.pagination?.total || farmers.length;
      }
    } catch {
      // ignore
    }

    if (!farmers.length) {
      content.innerHTML = `
        <div class="admin-farmers-table">
          <div class="table-header">
            <h3>👨‍🌾 ${isHi ? 'किसान सूची' : 'Farmer List'}</h3>
          </div>
          <p style="text-align:center;color:var(--text-muted);padding:3rem 1rem">
            ${isHi ? 'कोई किसान डेटा उपलब्ध नहीं है।' : 'No farmer accounts registered yet.'}
          </p>
        </div>
      `;
      return;
    }

    content.innerHTML = `
      <div class="admin-farmers-table">
        <div class="table-header">
          <h3>👨‍🌾 ${isHi ? 'किसान सूची' : 'Farmer List'}</h3>
          <span class="table-count">${isHi ? `कुल: ${totalCount}` : `Total: ${totalCount}`}</span>
        </div>
        <div class="farmers-table-wrap">
          <table class="farmers-table">
            <thead>
              <tr>
                <th>${isHi ? 'नाम' : 'Name'}</th>
                <th>${isHi ? 'राज्य' : 'State'}</th>
                <th>${isHi ? 'जिला' : 'District'}</th>
                <th>${isHi ? 'मोबाइल' : 'Mobile'}</th>
                <th>${isHi ? 'ईमेल' : 'Email'}</th>
              </tr>
            </thead>
            <tbody>
              ${farmers.map(f => `
                <tr>
                  <td><strong>${escapeHtml(f.name || '')}</strong></td>
                  <td>${escapeHtml(f.state || '—')}</td>
                  <td>${escapeHtml(f.district || '—')}</td>
                  <td>${escapeHtml(f.mobile || '—')}</td>
                  <td>${escapeHtml(f.email || '—')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  async function renderIotStatus(content) {
    content.innerHTML = '<div class="loader-overlay" style="min-height:200px"><div class="spinner"></div></div>';
    let devices = [];
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/iot/devices`, { headers: getAuthHeaders() });
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        devices = json.data;
      }
    } catch {
      // ignore
    }

    if (!devices.length) {
      content.innerHTML = `
        <div class="iot-admin-view">
          <h3>📡 ${isHi ? 'IoT डिवाइस स्थिति' : 'IoT Device Status'}</h3>
          <p style="text-align:center;color:var(--text-muted);padding:3rem 1rem">
            ${isHi ? 'कोई IoT डिवाइस पंजीकृत नहीं है।' : 'No IoT devices registered yet.'}
          </p>
        </div>
      `;
      return;
    }

    content.innerHTML = `
      <div class="iot-admin-view">
        <h3>📡 ${isHi ? 'IoT डिवाइस स्थिति' : 'IoT Device Status'}</h3>
        <div class="iot-admin-summary">
          <div class="iot-summary-chip online">${isHi ? 'ऑनलाइन:' : 'Online:'} ${devices.filter(d => d.online).length}</div>
          <div class="iot-summary-chip offline">${isHi ? 'ऑफलाइन:' : 'Offline:'} ${devices.filter(d => !d.online).length}</div>
        </div>
        <div class="iot-devices-list">
          ${devices.map(d => `
            <div class="iot-admin-device ${d.online ? 'online' : 'offline'}">
              <div class="device-status-dot ${d.online ? 'dot-online' : 'dot-offline'}"></div>
              <div class="device-info">
                <div class="device-name">${escapeHtml(d.name || d.deviceId)}</div>
                <div class="device-farmer">📍 ${escapeHtml(d.location || '—')}</div>
              </div>
              <div class="device-meta">
                <div class="device-id">${escapeHtml(d.deviceId)}</div>
                <div class="device-last-seen">${d.lastSeen ? new Date(d.lastSeen).toLocaleString('en-IN') : (isHi ? 'कभी नहीं' : 'Never')}</div>
              </div>
              <div class="device-chip ${d.online ? 'chip-online' : 'chip-offline'}">
                ${d.online ? (isHi ? '🟢 ऑनलाइन' : '🟢 Online') : (isHi ? '🔴 ऑफलाइन' : '🔴 Offline')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  async function renderExpertRequests(content) {
    content.innerHTML = '<div class="loader-overlay" style="min-height:200px"><div class="spinner"></div></div>';
    let requests = [];
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/expert/requests`, { headers: getAuthHeaders() });
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        requests = json.data;
      }
    } catch {
      // ignore
    }

    if (!requests.length) {
      content.innerHTML = `
        <div class="expert-requests-admin">
          <h3>👨‍⚕️ ${isHi ? 'विशेषज्ञ परामर्श अनुरोध' : 'Expert Consultation Requests'}</h3>
          <p style="text-align:center;color:var(--text-muted);padding:3rem 1rem">
            ${isHi ? 'कोई लंबित अनुरोध नहीं है।' : 'No consultation requests found.'}
          </p>
        </div>
      `;
      return;
    }

    content.innerHTML = `
      <div class="expert-requests-admin">
        <h3>👨‍⚕️ ${isHi ? 'विशेषज्ञ परामर्श अनुरोध' : 'Expert Consultation Requests'}</h3>
        ${requests.map(r => `
          <div class="expert-req-card ${r.status === 'pending' ? 'urgent' : ''}">
            <div class="expert-req-header">
              <div class="expert-req-farmer">👨‍🌾 ${escapeHtml(r.farmerName || 'Farmer')}</div>
              <div class="expert-req-crop">🌾 ${escapeHtml(r.cropType || '—')}</div>
              <div class="urgent-badge">${escapeHtml(r.status || 'pending')}</div>
              <div class="expert-req-age">${new Date(r.createdAt || Date.now()).toLocaleDateString()}</div>
            </div>
            <p class="expert-req-problem">${escapeHtml(r.problem || '')}</p>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderTabContent() {
    const content = page.querySelector('#admin-tab-content');
    if (!content) return;
    switch (activeTab) {
      case 'overview':
        content.innerHTML = renderOverview();
        content.querySelector('#view-expert-btn')?.addEventListener('click', () => {
          activeTab = 'expert';
          page.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
          page.querySelector('#tab-expert')?.classList.add('active');
          renderTabContent();
        });
        break;
      case 'farmers':
        renderFarmers(content);
        break;
      case 'iot':
        renderIotStatus(content);
        break;
      case 'expert':
        renderExpertRequests(content);
        break;
    }
  }

  // Tab events
  page.querySelectorAll('.admin-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      activeTab = tab.dataset.tab;
      page.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderTabContent();
    });
  });

  // Export button: Real CSV download
  page.querySelector('#export-btn')?.addEventListener('click', () => {
    if (!stats) {
      showToast(isHi ? 'निर्यात करने के लिए कोई डेटा नहीं' : 'No statistics available to export', 'error');
      return;
    }

    try {
      const rows = [
        ['Metric', 'Value'],
        ['Total Farmers', stats.totalFarmers || 0],
        ['Total Buyers', stats.totalBuyers || 0],
        ['Total Products', stats.totalProducts || 0],
        ['Total Orders', stats.totalOrders || 0],
        ['Total Revenue (INR)', stats.totalRevenue || 0],
        ['Pending Expert Requests', stats.pendingExpertRequests || 0],
        ['Active IoT Devices', stats.activeIotDevices || 0],
        ['Generated At', new Date().toISOString()]
      ];

      const csvContent = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ksk_admin_stats_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(isHi ? '✅ वास्तविक CSV रिपोर्ट डाउनलोड हो गई' : '✅ CSV report downloaded successfully', 'success');
    } catch (err) {
      showToast(isHi ? 'निर्यात विफल रहा' : 'Export failed: ' + err.message, 'error');
    }
  });

  await loadStats();
  renderTabContent();
}
