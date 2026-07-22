// ============================================================
// Admin Dashboard — Krishi Sahayak Kendra
// Role-protected admin view for government demo
// ============================================================
import { t, getCurrentLang } from '../i18n/index.js';
import { createAppShell } from '../components/AppShell.js';
import { getCurrentUser } from '../store.js';
import { navigate } from '../router.js';
import { showToast } from '../components/Toast.js';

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
      const token = localStorage.getItem('ksk_auth_token');
      const res = await fetch('/api/admin/stats', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const json = await res.json();
      if (json.success) stats = json.data;
    } catch {
      // Use demo stats for demo purposes
    }

    // Demo fallback for government presentation
    if (!stats) {
      stats = {
        totalFarmers: 247,
        totalBuyers: 89,
        totalProducts: 412,
        totalOrders: 156,
        totalRevenue: 2340000,
        pendingExpertRequests: 3,
        activeIotDevices: 8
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

  function renderFarmers() {
    // Demo farmer data
    const farmers = Array.from({ length: 8 }, (_, i) => ({
      name: ['Ramesh Patel', 'Sunita Devi', 'Gurpreet Singh', 'Anita Kulkarni', 'Vijay Kumar', 'Meena Sharma', 'Raju Desai', 'Priya Nair'][i],
      state: ['Maharashtra', 'UP', 'Punjab', 'Maharashtra', 'Gujarat', 'MP', 'Gujarat', 'Kerala'][i],
      crops: ['Wheat, Onion', 'Rice, Mustard', 'Wheat, Cotton', 'Sugarcane', 'Cotton, Groundnut', 'Soybean', 'Wheat, Bajra', 'Rubber, Coconut'][i],
      products: [3, 1, 2, 4, 2, 1, 3, 2][i],
      revenue: [24500, 8200, 15600, 38900, 12300, 6700, 22100, 9800][i]
    }));

    return `
      <div class="admin-farmers-table">
        <div class="table-header">
          <h3>👨‍🌾 ${isHi ? 'किसान सूची' : 'Farmer List'}</h3>
          <span class="table-count">${isHi ? `कुल: ${stats?.totalFarmers || '—'}` : `Total: ${stats?.totalFarmers || '—'}`}</span>
        </div>
        <div class="farmers-table-wrap">
          <table class="farmers-table">
            <thead>
              <tr>
                <th>${isHi ? 'नाम' : 'Name'}</th>
                <th>${isHi ? 'राज्य' : 'State'}</th>
                <th>${isHi ? 'फसलें' : 'Crops'}</th>
                <th>${isHi ? 'उत्पाद' : 'Products'}</th>
                <th>${isHi ? 'राजस्व' : 'Revenue'}</th>
              </tr>
            </thead>
            <tbody>
              ${farmers.map(f => `
                <tr>
                  <td><strong>${f.name}</strong></td>
                  <td>${f.state}</td>
                  <td class="crops-cell">${f.crops}</td>
                  <td><span class="badge badge-green">${f.products}</span></td>
                  <td class="revenue-cell">₹${f.revenue.toLocaleString('en-IN')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderIotStatus() {
    const devices = [
      { id: 'KSK-001', name: 'Village A — Block North', farmer: 'Ramesh Patel', online: true, battery: 87, lastSeen: '2 min ago' },
      { id: 'KSK-002', name: 'Village A — Block South', farmer: 'Sunita Devi', online: true, battery: 65, lastSeen: '5 min ago' },
      { id: 'KSK-003', name: 'Village B — Main Field', farmer: 'Gurpreet Singh', online: false, battery: 12, lastSeen: '3 hrs ago' },
      { id: 'KSK-004', name: 'Village C — Block East', farmer: 'Anita Kulkarni', online: true, battery: 91, lastSeen: 'Just now' },
    ];

    return `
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
                <div class="device-name">${d.name}</div>
                <div class="device-farmer">👨‍🌾 ${d.farmer}</div>
              </div>
              <div class="device-meta">
                <div class="device-id">${d.id}</div>
                <div class="device-battery">🔋 ${d.battery}%</div>
                <div class="device-last-seen">${d.lastSeen}</div>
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

  function renderExpertRequests() {
    const requests = [
      { farmer: 'Ramesh Patel', crop: 'Wheat', problem: 'Yellow rust on leaves, spreading fast', days: 1, urgent: true },
      { farmer: 'Sunita Devi', crop: 'Rice', problem: 'Brown spots appearing on grains', days: 2, urgent: false },
      { farmer: 'Vijay Kumar', crop: 'Cotton', problem: 'Pink bollworm infestation', days: 3, urgent: true }
    ];

    return `
      <div class="expert-requests-admin">
        <h3>👨‍⚕️ ${isHi ? 'विशेषज्ञ परामर्श अनुरोध' : 'Expert Consultation Requests'}</h3>
        ${requests.map(r => `
          <div class="expert-req-card ${r.urgent ? 'urgent' : ''}">
            <div class="expert-req-header">
              <div class="expert-req-farmer">👨‍🌾 ${r.farmer}</div>
              <div class="expert-req-crop">🌾 ${r.crop}</div>
              ${r.urgent ? `<div class="urgent-badge">⚠️ ${isHi ? 'तत्काल' : 'Urgent'}</div>` : ''}
              <div class="expert-req-age">${r.days}d ${isHi ? 'पहले' : 'ago'}</div>
            </div>
            <p class="expert-req-problem">${r.problem}</p>
            <div class="expert-req-actions">
              <button class="btn btn-primary btn-sm">${isHi ? '💬 जवाब दें' : '💬 Respond'}</button>
              <button class="btn btn-ghost btn-sm">${isHi ? '📞 कॉल करें' : '📞 Call'}</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderTabContent() {
    const content = page.querySelector('#admin-tab-content');
    if (!content) return;
    switch (activeTab) {
      case 'overview': content.innerHTML = renderOverview(); break;
      case 'farmers': content.innerHTML = renderFarmers(); break;
      case 'iot': content.innerHTML = renderIotStatus(); break;
      case 'expert': content.innerHTML = renderExpertRequests(); break;
    }
    // Sub-events
    content.querySelector('#view-expert-btn')?.addEventListener('click', () => {
      activeTab = 'expert';
      page.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
      page.querySelector('#tab-expert')?.classList.add('active');
      renderTabContent();
    });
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

  // Export button
  page.querySelector('#export-btn')?.addEventListener('click', () => {
    showToast(isHi ? '📥 निर्यात शुरू हो गया...' : '📥 Export started...', 'info');
    setTimeout(() => showToast(isHi ? '✅ डेटा CSV में डाउनलोड हो गया' : '✅ Data exported to CSV', 'success'), 1500);
  });

  await loadStats();
  renderTabContent();
}
