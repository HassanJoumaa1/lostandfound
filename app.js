// Application Initialization and Event Handlers
let currentPostType = 'lost';
let currentTab = 'all';
let currentSearch = '';
let currentCategory = '';
let currentLocation = '';
let currentPage = 1;
const PAGE_SIZE = 12;

// Submit report function
window.submitPost = async function() {
  console.log('submitPost called');
  console.log('currentUser:', currentUser);
  
  // Check if user is logged in
  if (!currentUser) {
    showToast('Please sign in first to submit a report');
    const modal = document.getElementById('signInModal');
    if (modal) modal.classList.remove('hidden');
    return;
  }
  
  // Get form values
  const title = document.getElementById('itemTitle').value.trim();
  const category = document.getElementById('itemCategory').value;
  const location = document.getElementById('itemLocation').value;
  const desc = document.getElementById('itemDesc').value.trim();
  const date = document.getElementById('itemDate').value;
  const name = document.getElementById('posterName').value.trim();
  const email = document.getElementById('posterEmail').value.trim();
  
  // Validate form
  if (!title) {
    showToast('Please enter an item name');
    return;
  }
  if (!desc) {
    showToast('Please enter a description');
    return;
  }
  if (!date) {
    showToast('Please select a date');
    return;
  }
  if (!name) {
    showToast('Please enter your name');
    return;
  }
  if (!email) {
    showToast('Please enter your email');
    return;
  }
  
  // Create new item
  const newItem = {
    id: nextCaseId(),
    type: currentPostType,
    title: title,
    category: category,
    location: location,
    description: desc,
    date_occurred: date,
    poster_name: name,
    poster_email: email,
    user_id: currentUser.id,
    status: 'active',
    created_at: new Date().toISOString()
  };
  
  console.log('Submitting item:', newItem);
  
  // Add to database
  const success = await addItemToDatabase(newItem);
  
  if (success) {
    // Reset form
    document.getElementById('itemTitle').value = '';
    document.getElementById('itemDesc').value = '';
    document.getElementById('posterName').value = '';
    document.getElementById('posterEmail').value = '';
    if (document.getElementById('itemDate')) {
      document.getElementById('itemDate').valueAsDate = new Date();
    }
    
    // Close modal
    closeModal('postModal');
  }
};

// Open post modal
window.openPost = function(type) {
  console.log('openPost called with type:', type);
  
  if (!currentUser) {
    showToast('Please sign in to report items');
    const modal = document.getElementById('signInModal');
    if (modal) modal.classList.remove('hidden');
    return;
  }
  
  currentPostType = type;
  
  // Update active tab in modal
  const typeOpts = document.querySelectorAll('.type-opt');
  if (typeOpts.length) {
    typeOpts.forEach(opt => opt.classList.remove('active'));
    const activeOpt = document.querySelector(`.type-opt.${type}`);
    if (activeOpt) activeOpt.classList.add('active');
  }
  
  // Set default date
  const dateInput = document.getElementById('itemDate');
  if (dateInput) dateInput.valueAsDate = new Date();
  
  // Pre-fill user info
  if (currentUser) {
    const posterName = document.getElementById('posterName');
    const posterEmail = document.getElementById('posterEmail');
    if (posterName) posterName.value = currentUser.name || '';
    if (posterEmail) posterEmail.value = currentUser.email || '';
  }
  
  // Set modal title
  const modalTitle = document.getElementById('postModalTitle');
  if (modalTitle) {
    modalTitle.innerHTML = type === 'lost' ? 'Report a Lost Item' : 'Submit a Found Item';
  }
  
  // Show modal
  const modal = document.getElementById('postModal');
  if (modal) modal.classList.remove('hidden');
};

// ==================== ADMIN DASHBOARD ====================

// Open Admin Panel
window.openAdmin = function() {
  if (!currentUser) {
    showToast('Please sign in to access admin panel');
    const modal = document.getElementById('signInModal');
    if (modal) modal.classList.remove('hidden');
    return;
  }
  
  if (currentUser.role !== 'admin') {
    showToast('Admin access restricted. Only administrators can access this page.');
    return;
  }
  
  // Create full-page admin panel if it doesn't exist
  let adminPanel = document.getElementById('adminPanel');
  
  if (!adminPanel) {
    adminPanel = document.createElement('div');
    adminPanel.id = 'adminPanel';
    adminPanel.className = 'admin-panel-overlay';
    adminPanel.innerHTML = `
      <div class="admin-panel-container">
        <div class="admin-panel-header">
          <div class="admin-panel-title">
            <h2>🔐 Admin Control Panel</h2>
            <p>Welcome, ${escapeHtml(currentUser.name)} (${escapeHtml(currentUser.email)})</p>
          </div>
          <button class="admin-panel-close" onclick="closeAdminPanel()">✕</button>
        </div>
        
        <div class="admin-tabs">
          <button class="admin-tab active" data-tab="dashboard">📊 Dashboard</button>
          <button class="admin-tab" data-tab="reports">📋 All Reports</button>
          <button class="admin-tab" data-tab="users">👥 Users</button>
          <button class="admin-tab" data-tab="settings">⚙️ Settings</button>
        </div>
        
        <div class="admin-content" id="adminContent">
          <div class="admin-loading">Loading dashboard...</div>
        </div>
      </div>
    `;
    document.body.appendChild(adminPanel);
    
    // Add CSS for admin panel
    const style = document.createElement('style');
    style.textContent = `
      .admin-panel-overlay {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.85);
        z-index: 10000;
        overflow-y: auto;
        animation: fadeIn 0.2s ease;
      }
      .admin-panel-overlay.hidden {
        display: none;
      }
      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      .admin-panel-container {
        max-width: 1400px;
        margin: 20px auto;
        background: var(--paper);
        border-radius: var(--radius-lg);
        min-height: 90vh;
        overflow: hidden;
        box-shadow: 0 25px 50px rgba(0,0,0,0.3);
      }
      .admin-panel-header {
        background: var(--navy);
        color: white;
        padding: 1.5rem 2rem;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .admin-panel-header h2 {
        margin: 0;
        font-family: var(--font-display);
      }
      .admin-panel-header p {
        margin: 5px 0 0;
        opacity: 0.8;
        font-size: 13px;
      }
      .admin-panel-close {
        background: rgba(255,255,255,0.2);
        border: none;
        color: white;
        font-size: 24px;
        cursor: pointer;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        transition: background 0.15s;
      }
      .admin-panel-close:hover {
        background: rgba(255,255,255,0.3);
      }
      .admin-tabs {
        display: flex;
        gap: 0;
        background: var(--white);
        border-bottom: 1px solid var(--line);
        padding: 0 1rem;
        flex-wrap: wrap;
      }
      .admin-tab {
        padding: 12px 24px;
        background: none;
        border: none;
        cursor: pointer;
        font-size: 14px;
        font-weight: 600;
        color: var(--ink2);
        transition: all 0.15s;
      }
      .admin-tab:hover {
        color: var(--navy);
      }
      .admin-tab.active {
        color: var(--navy);
        border-bottom: 3px solid var(--gold);
      }
      .admin-content {
        padding: 2rem;
        max-height: 70vh;
        overflow-y: auto;
      }
      .admin-stats-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 1rem;
        margin-bottom: 2rem;
      }
      .admin-stat-card {
        background: var(--white);
        padding: 1.25rem;
        border-radius: var(--radius);
        border: 1px solid var(--line);
        text-align: center;
      }
      .admin-stat-card .stat-number {
        font-size: 32px;
        font-weight: 700;
        font-family: var(--font-display);
        color: var(--navy);
      }
      .admin-stat-card .stat-label {
        font-size: 12px;
        color: var(--ink3);
        margin-top: 5px;
      }
      .admin-table {
        width: 100%;
        background: var(--white);
        border-radius: var(--radius);
        border-collapse: collapse;
      }
      .admin-table th,
      .admin-table td {
        padding: 12px;
        text-align: left;
        border-bottom: 1px solid var(--line);
      }
      .admin-table th {
        background: var(--paper2);
        font-weight: 600;
        font-size: 12px;
        text-transform: uppercase;
      }
      .admin-table tr:hover {
        background: var(--paper);
      }
      .admin-action-btn {
        padding: 4px 8px;
        border-radius: var(--radius);
        border: 1px solid var(--line);
        background: var(--white);
        cursor: pointer;
        font-size: 11px;
        margin-right: 5px;
      }
      .admin-action-btn.delete {
        color: var(--lost);
        border-color: var(--lost);
      }
      .admin-action-btn.delete:hover {
        background: var(--lost);
        color: white;
      }
      .admin-action-btn.resolve {
        color: var(--found);
        border-color: var(--found);
      }
      .admin-action-btn.resolve:hover {
        background: var(--found);
        color: white;
      }
      .user-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .user-item {
        background: var(--white);
        padding: 1rem;
        border-radius: var(--radius);
        border: 1px solid var(--line);
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .settings-group {
        background: var(--white);
        padding: 1.5rem;
        border-radius: var(--radius);
        margin-bottom: 1rem;
      }
      @media (max-width: 768px) {
        .admin-stats-grid {
          grid-template-columns: repeat(2, 1fr);
        }
        .admin-table {
          font-size: 12px;
        }
        .admin-tab {
          padding: 8px 16px;
          font-size: 12px;
        }
      }
    `;
    document.head.appendChild(style);
  }
  
  adminPanel.classList.remove('hidden');
  renderAdminContent('dashboard');
  
  // Setup tab switching
  const tabs = adminPanel.querySelectorAll('.admin-tab');
  tabs.forEach(tab => {
    tab.onclick = () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderAdminContent(tab.dataset.tab);
    };
  });
};

// Close admin panel
window.closeAdminPanel = function() {
  const panel = document.getElementById('adminPanel');
  if (panel) panel.classList.add('hidden');
};

// Render admin content based on tab
function renderAdminContent(tab) {
  const container = document.getElementById('adminContent');
  if (!container) return;
  
  if (tab === 'dashboard') {
    renderAdminDashboard(container);
  } else if (tab === 'reports') {
    renderAdminReports(container);
  } else if (tab === 'users') {
    renderAdminUsers(container);
  } else if (tab === 'settings') {
    renderAdminSettings(container);
  }
}

// Admin Dashboard
function renderAdminDashboard(container) {
  const total = allItems.length;
  const lost = allItems.filter(i => i.type === 'lost' && i.status !== 'resolved').length;
  const found = allItems.filter(i => i.type === 'found' && i.status !== 'resolved').length;
  const resolved = allItems.filter(i => i.status === 'resolved').length;
  
  // Category breakdown
  const categories = {};
  allItems.forEach(item => {
    if (item.category) {
      categories[item.category] = (categories[item.category] || 0) + 1;
    }
  });
  
  // Recent items
  const recentItems = [...allItems].slice(0, 5);
  
  container.innerHTML = `
    <div class="admin-stats-grid">
      <div class="admin-stat-card"><div class="stat-number">${total}</div><div class="stat-label">Total Reports</div></div>
      <div class="admin-stat-card"><div class="stat-number" style="color: var(--lost);">${lost}</div><div class="stat-label">Open Lost Cases</div></div>
      <div class="admin-stat-card"><div class="stat-number" style="color: var(--found);">${found}</div><div class="stat-label">Items Awaiting Claim</div></div>
      <div class="admin-stat-card"><div class="stat-number" style="color: var(--gold);">${resolved}</div><div class="stat-label">Successfully Returned</div></div>
    </div>
    
    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 1.5rem; margin-bottom: 1.5rem;">
      <div style="background: var(--white); padding: 1.5rem; border-radius: var(--radius);">
        <h3>📊 By Category</h3>
        ${Object.entries(categories).map(([cat, count]) => `
          <div style="display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid var(--line2);">
            <span>${cat}</span>
            <span style="font-weight: 600;">${count}</span>
          </div>
        `).join('') || '<p>No data</p>'}
      </div>
      
      <div style="background: var(--white); padding: 1.5rem; border-radius: var(--radius);">
        <h3>📍 Quick Actions</h3>
        <button class="btn btn-navy" style="width: 100%; margin-bottom: 10px;" onclick="exportReportsData()">📥 Export All Data</button>
        <button class="btn btn-outline" style="width: 100%;" onclick="loadItemsFromSupabase()">🔄 Refresh Data</button>
      </div>
    </div>
    
    <div style="background: var(--white); padding: 1.5rem; border-radius: var(--radius);">
      <h3>📋 Recent Reports</h3>
      <table class="admin-table">
        <thead>
          <tr><th>ID</th><th>Type</th><th>Title</th><th>Location</th><th>Status</th><th>Date</th></tr>
        </thead>
        <tbody>
          ${recentItems.map(item => `
            <tr>
              <td>${escapeHtml(item.id)}</td>
              <td>${item.type === 'lost' ? '🔴 Lost' : '🟢 Found'}</td>
              <td>${escapeHtml(item.title)}</td>
              <td>${escapeHtml(item.location)}</td>
              <td>${item.status === 'resolved' ? '✅ Resolved' : '🟡 Active'}</td>
              <td>${formatDate(item.date_occurred)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// Admin Reports Management
function renderAdminReports(container) {
  container.innerHTML = `
    <div style="background: var(--white); padding: 1.5rem; border-radius: var(--radius);">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 1rem;">
        <h3>📋 All Reports (${allItems.length})</h3>
        <button class="btn btn-navy btn-sm" onclick="exportReportsData()">📥 Export to CSV</button>
      </div>
      <div style="overflow-x: auto;">
        <table class="admin-table">
          <thead>
            <tr>
              <th>ID</th><th>Type</th><th>Title</th><th>Category</th><th>Location</th><th>Reporter</th><th>Status</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${allItems.map(item => `
              <tr>
                <td>${escapeHtml(item.id)}</td>
                <td>${item.type === 'lost' ? '🔴 Lost' : '🟢 Found'}</td>
                <td>${escapeHtml(item.title)}</td>
                <td>${escapeHtml(item.category || '-')}</td>
                <td>${escapeHtml(item.location || '-')}</td>
                <td>${escapeHtml(item.poster_name)}</td>
                <td>${item.status === 'resolved' ? '✅ Resolved' : '🟡 Active'}</td>
                <td>
                  <button class="admin-action-btn resolve" onclick="adminResolveItem('${item.id}')" ${item.status === 'resolved' ? 'disabled' : ''}>✓ Resolve</button>
                  <button class="admin-action-btn delete" onclick="adminDeleteItem('${item.id}')">🗑 Delete</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// Admin Users Management
function renderAdminUsers(container) {
  const usersMap = new Map();
  allItems.forEach(item => {
    if (!usersMap.has(item.poster_email)) {
      usersMap.set(item.poster_email, {
        email: item.poster_email,
        name: item.poster_name,
        reportCount: 1
      });
    } else {
      usersMap.get(item.poster_email).reportCount++;
    }
  });
  
  const users = Array.from(usersMap.values());
  
  container.innerHTML = `
    <div style="background: var(--white); padding: 1.5rem; border-radius: var(--radius);">
      <h3>👥 Users (${users.length})</h3>
      <p style="margin-bottom: 1rem; color: var(--ink2);">Users who have submitted reports</p>
      <div class="user-list">
        ${users.map(user => `
          <div class="user-item">
            <div>
              <strong>${escapeHtml(user.name)}</strong><br>
              <small>${escapeHtml(user.email)}</small>
            </div>
            <div>
              <span class="badge" style="background: var(--navy); color: white;">📝 ${user.reportCount} report(s)</span>
            </div>
          </div>
        `).join('')}
      </div>
      ${users.length === 0 ? '<p style="text-align: center; padding: 2rem;">No users found</p>' : ''}
    </div>
  `;
}

// Admin Settings
function renderAdminSettings(container) {
  const ADMIN_EMAIL = window.ADMIN_EMAIL || 'admin@liu.edu.lb';
  
  container.innerHTML = `
    <div style="background: var(--white); padding: 1.5rem; border-radius: var(--radius);">
      <h3>⚙️ Admin Settings</h3>
      
      <div class="settings-group">
        <label><strong>Admin Email Configuration</strong></label>
        <p style="margin-top: 5px; color: var(--ink2);">Current admin email: <code>${ADMIN_EMAIL}</code></p>
        <p style="font-size: 12px; margin-top: 10px; color: var(--ink3);">To change the admin email, edit the ADMIN_EMAIL variable in auth.js file.</p>
      </div>
      
      <div class="settings-group">
        <label><strong>System Statistics</strong></label>
        <ul style="margin-top: 10px; list-style: none; padding-left: 0;">
          <li>📊 Total Reports: ${allItems.length}</li>
          <li>👥 Active Users: ${new Set(allItems.map(i => i.poster_email)).size}</li>
          <li>🏷️ Categories: ${new Set(allItems.map(i => i.category)).size}</li>
          <li>📍 Locations: ${new Set(allItems.map(i => i.location)).size}</li>
          <li>🔄 Last Updated: ${new Date().toLocaleString()}</li>
        </ul>
      </div>
      
      <div class="settings-group">
        <label><strong>Data Management</strong></label>
        <div style="margin-top: 10px; display: flex; gap: 10px; flex-wrap: wrap;">
          <button class="btn btn-navy btn-sm" onclick="exportReportsData()">📥 Export All Data (CSV)</button>
          <button class="btn btn-outline btn-sm" onclick="if(confirm('Refresh all data?')) loadItemsFromSupabase()">🔄 Refresh Data</button>
        </div>
      </div>
      
      <div class="settings-group">
        <label><strong>About</strong></label>
        <p style="margin-top: 5px;">LIU Lost & Found Portal v1.0</p>
        <p style="font-size: 12px; color: var(--ink3);">Student Services · Campus Safety</p>
      </div>
    </div>
  `;
}

// Admin actions
window.adminResolveItem = async function(id) {
  if (confirm('Mark this item as resolved/returned?')) {
    await updateItemStatus(id, 'resolved');
    renderAdminContent('reports');
    renderAdminContent('dashboard');
    showToast('Item marked as resolved');
  }
};

window.adminDeleteItem = async function(id) {
  if (confirm('Are you sure you want to permanently delete this report? This cannot be undone.')) {
    await deleteItemFromDatabase(id);
    renderAdminContent('reports');
    renderAdminContent('dashboard');
    showToast('Item deleted successfully');
  }
};

// Export data as CSV
window.exportReportsData = function() {
  if (!allItems.length) {
    showToast('No data to export');
    return;
  }
  
  const headers = ['ID', 'Type', 'Title', 'Category', 'Location', 'Description', 'Date', 'Reporter', 'Email', 'Status', 'Created'];
  const rows = allItems.map(item => [
    item.id,
    item.type,
    `"${(item.title || '').replace(/"/g, '""')}"`,
    item.category || '',
    item.location || '',
    `"${(item.description || '').replace(/"/g, '""')}"`,
    item.date_occurred || '',
    `"${(item.poster_name || '').replace(/"/g, '""')}"`,
    item.poster_email || '',
    item.status,
    item.created_at ? new Date(item.created_at).toLocaleDateString() : ''
  ]);
  
  const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `liu_lost_found_export_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  showToast(`Exported ${allItems.length} reports`);
};

// ==================== EVENT LISTENERS ====================

function initEventListeners() {
  console.log('Initializing event listeners...');
  
  // Landing page buttons
  const landingSignInBtn = document.getElementById('landingSignInBtn');
  const landingSignUpBtn = document.getElementById('landingSignUpBtn');
  const landingGetStartedBtn = document.getElementById('landingGetStartedBtn');
  
  if (landingSignInBtn) {
    landingSignInBtn.onclick = () => {
      const signInForm = document.getElementById('signInForm');
      const signUpForm = document.getElementById('signUpForm');
      if (signInForm) signInForm.style.display = 'block';
      if (signUpForm) signUpForm.style.display = 'none';
      const modal = document.getElementById('signInModal');
      if (modal) modal.classList.remove('hidden');
    };
  }
  
  if (landingSignUpBtn) {
    landingSignUpBtn.onclick = () => {
      const signInForm = document.getElementById('signInForm');
      const signUpForm = document.getElementById('signUpForm');
      if (signInForm) signInForm.style.display = 'none';
      if (signUpForm) signUpForm.style.display = 'block';
      const modal = document.getElementById('signInModal');
      if (modal) modal.classList.remove('hidden');
    };
  }
  
  if (landingGetStartedBtn) {
    landingGetStartedBtn.onclick = () => {
      const modal = document.getElementById('signInModal');
      if (modal) modal.classList.remove('hidden');
    };
  }
  
  // Portal sign out button
  const signOutPortalBtn = document.getElementById('signOutPortalBtn');
  if (signOutPortalBtn) {
    signOutPortalBtn.onclick = async (e) => {
      e.preventDefault();
      await signOut();
    };
  }
  
  // Sign In button
  const signInBtn = document.getElementById('signInBtn');
  if (signInBtn) {
    const newBtn = signInBtn.cloneNode(true);
    signInBtn.parentNode.replaceChild(newBtn, signInBtn);
    newBtn.onclick = (e) => {
      e.preventDefault();
      const signInForm = document.getElementById('signInForm');
      const signUpForm = document.getElementById('signUpForm');
      if (signInForm) signInForm.style.display = 'block';
      if (signUpForm) signUpForm.style.display = 'none';
      const modal = document.getElementById('signInModal');
      if (modal) modal.classList.remove('hidden');
    };
  }
  
  // Sign Up button
  const signUpBtn = document.getElementById('signUpBtn');
  if (signUpBtn) {
    const newBtn = signUpBtn.cloneNode(true);
    signUpBtn.parentNode.replaceChild(newBtn, signUpBtn);
    newBtn.onclick = (e) => {
      e.preventDefault();
      const signInForm = document.getElementById('signInForm');
      const signUpForm = document.getElementById('signUpForm');
      if (signInForm) signInForm.style.display = 'none';
      if (signUpForm) signUpForm.style.display = 'block';
      const modal = document.getElementById('signInModal');
      if (modal) modal.classList.remove('hidden');
    };
  }
  
  // Sign Out button
  const signOutBtn = document.getElementById('signOutBtn');
  if (signOutBtn) {
    const newBtn = signOutBtn.cloneNode(true);
    signOutBtn.parentNode.replaceChild(newBtn, signOutBtn);
    newBtn.onclick = async (e) => {
      e.preventDefault();
      await signOut();
    };
  }
  
  // Submit Sign In
  const submitSignIn = document.getElementById('submitSignInBtn');
  if (submitSignIn) {
    const newBtn = submitSignIn.cloneNode(true);
    submitSignIn.parentNode.replaceChild(newBtn, submitSignIn);
    newBtn.onclick = async () => {
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;
      
      if (!email || !password) {
        showToast('Please enter both email and password');
        return;
      }
      
      const success = await signIn(email, password);
      if (success && currentUser) {
        closeModal('signInModal');
        loadItemsFromSupabase();
      }
    };
  }
  
  // Submit Sign Up
  const submitSignUp = document.getElementById('submitSignUpBtn');
  if (submitSignUp) {
    const newBtn = submitSignUp.cloneNode(true);
    submitSignUp.parentNode.replaceChild(newBtn, submitSignUp);
    newBtn.onclick = async () => {
      const fullName = document.getElementById('signupFullName').value.trim();
      const studentId = document.getElementById('signupStudentId').value.trim();
      const email = document.getElementById('signupEmail').value.trim();
      const password = document.getElementById('signupPassword').value;
      const confirmPassword = document.getElementById('signupConfirmPassword').value;
      
      if (!fullName || !studentId || !email || !password) {
        showToast('Please fill all required fields');
        return;
      }
      
      if (password !== confirmPassword) {
        showToast('Passwords do not match');
        return;
      }
      
      if (password.length < 6) {
        showToast('Password must be at least 6 characters');
        return;
      }
      
      if (!email.endsWith('@students.liu.edu.lb') && !email.endsWith('@liu.edu.lb')) {
        showToast('Please use your LIU email (@students.liu.edu.lb or @liu.edu.lb)');
        return;
      }
      
      const success = await signUp(email, password, fullName, studentId);
      if (success) {
        const signInForm = document.getElementById('signInForm');
        const signUpForm = document.getElementById('signUpForm');
        if (signInForm) signInForm.style.display = 'block';
        if (signUpForm) signUpForm.style.display = 'none';
        const loginEmail = document.getElementById('loginEmail');
        if (loginEmail) loginEmail.value = email;
        showToast('Account created successfully! Please sign in.');
      }
    };
  }
  
  // Cancel buttons
  const cancelSignIn = document.getElementById('cancelSignInBtn');
  if (cancelSignIn) {
    const newBtn = cancelSignIn.cloneNode(true);
    cancelSignIn.parentNode.replaceChild(newBtn, cancelSignIn);
    newBtn.onclick = () => closeModal('signInModal');
  }
  
  const cancelSignUp = document.getElementById('cancelSignUpBtn');
  if (cancelSignUp) {
    const newBtn = cancelSignUp.cloneNode(true);
    cancelSignUp.parentNode.replaceChild(newBtn, cancelSignUp);
    newBtn.onclick = () => closeModal('signInModal');
  }
  
  const closeSignIn = document.getElementById('closeSignInModal');
  if (closeSignIn) {
    const newBtn = closeSignIn.cloneNode(true);
    closeSignIn.parentNode.replaceChild(newBtn, closeSignIn);
    newBtn.onclick = () => closeModal('signInModal');
  }
  
  // Toggle between sign in and sign up
  const toggleAuth = document.getElementById('toggleAuthModeBtn');
  if (toggleAuth) {
    const newBtn = toggleAuth.cloneNode(true);
    toggleAuth.parentNode.replaceChild(newBtn, toggleAuth);
    newBtn.onclick = () => {
      const signInForm = document.getElementById('signInForm');
      const signUpForm = document.getElementById('signUpForm');
      if (signInForm) signInForm.style.display = 'none';
      if (signUpForm) signUpForm.style.display = 'block';
    };
  }
  
  const toggleToSignIn = document.getElementById('toggleToSignInBtn');
  if (toggleToSignIn) {
    const newBtn = toggleToSignIn.cloneNode(true);
    toggleToSignIn.parentNode.replaceChild(newBtn, toggleToSignIn);
    newBtn.onclick = () => {
      const signInForm = document.getElementById('signInForm');
      const signUpForm = document.getElementById('signUpForm');
      if (signInForm) signInForm.style.display = 'block';
      if (signUpForm) signUpForm.style.display = 'none';
    };
  }
  
  // Report button listeners
  const reportLostBtn = document.getElementById('reportLostBtn');
  const reportFoundBtn = document.getElementById('reportFoundBtn');
  
  if (reportLostBtn) {
    const newBtn = reportLostBtn.cloneNode(true);
    reportLostBtn.parentNode.replaceChild(newBtn, reportLostBtn);
    newBtn.onclick = () => window.openPost('lost');
  }
  
  if (reportFoundBtn) {
    const newBtn = reportFoundBtn.cloneNode(true);
    reportFoundBtn.parentNode.replaceChild(newBtn, reportFoundBtn);
    newBtn.onclick = () => window.openPost('found');
  }
  
  // Admin button
  const adminBtn = document.getElementById('adminBtn');
  if (adminBtn) {
    const newBtn = adminBtn.cloneNode(true);
    adminBtn.parentNode.replaceChild(newBtn, adminBtn);
    newBtn.onclick = window.openAdmin;
  }
  
  // Submit post button
  const submitPostBtn = document.getElementById('submitPostBtn');
  if (submitPostBtn) {
    const newBtn = submitPostBtn.cloneNode(true);
    submitPostBtn.parentNode.replaceChild(newBtn, submitPostBtn);
    newBtn.onclick = window.submitPost;
  }
  
  // Cancel and close post modal buttons
  const cancelPost = document.getElementById('cancelPostBtn');
  if (cancelPost) {
    const newBtn = cancelPost.cloneNode(true);
    cancelPost.parentNode.replaceChild(newBtn, cancelPost);
    newBtn.onclick = () => closeModal('postModal');
  }
  
  const closePost = document.getElementById('closePostModal');
  if (closePost) {
    const newBtn = closePost.cloneNode(true);
    closePost.parentNode.replaceChild(newBtn, closePost);
    newBtn.onclick = () => closeModal('postModal');
  }
  
  // Detail modal close
  const closeDetail = document.getElementById('closeDetailModal');
  if (closeDetail) {
    const newBtn = closeDetail.cloneNode(true);
    closeDetail.parentNode.replaceChild(newBtn, closeDetail);
    newBtn.onclick = () => closeModal('detailModal');
  }
  
  // Type toggle in modal
  const typeOpts = document.querySelectorAll('.type-opt');
  typeOpts.forEach(opt => {
    const newOpt = opt.cloneNode(true);
    opt.parentNode.replaceChild(newOpt, opt);
    newOpt.onclick = () => {
      currentPostType = newOpt.dataset.type;
      document.querySelectorAll('.type-opt').forEach(o => o.classList.remove('active'));
      newOpt.classList.add('active');
    };
  });
  
  // Tab navigation
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(tab => {
    const newTab = tab.cloneNode(true);
    tab.parentNode.replaceChild(newTab, tab);
    newTab.onclick = (e) => {
      e.preventDefault();
      currentTab = newTab.dataset.tab;
      currentPage = 1;
      document.querySelectorAll('.nav-link').forEach(t => t.classList.remove('active'));
      newTab.classList.add('active');
      renderAll();
    };
  });
  
  // Search and filters
  const searchInput = document.getElementById('searchInput');
  const searchInputTop = document.getElementById('searchInputTop');
  const catFilter = document.getElementById('catFilter');
  const locFilter = document.getElementById('locFilter');
  
  if (searchInput) {
    searchInput.oninput = (e) => {
      currentSearch = e.target.value;
      if (searchInputTop) searchInputTop.value = e.target.value;
      currentPage = 1;
      renderAll();
    };
  }
  
  if (searchInputTop) {
    searchInputTop.oninput = (e) => {
      currentSearch = e.target.value;
      if (searchInput) searchInput.value = e.target.value;
      currentPage = 1;
      renderAll();
    };
  }
  
  if (catFilter) {
    catFilter.onchange = (e) => {
      currentCategory = e.target.value;
      currentPage = 1;
      renderAll();
    };
  }
  
  if (locFilter) {
    locFilter.onchange = (e) => {
      currentLocation = e.target.value;
      currentPage = 1;
      renderAll();
    };
  }
  
  // Logo reset
  const logoReset = document.getElementById('logoReset');
  if (logoReset) {
    const newLogo = logoReset.cloneNode(true);
    logoReset.parentNode.replaceChild(newLogo, logoReset);
    newLogo.onclick = (e) => {
      e.preventDefault();
      currentTab = 'all';
      currentSearch = '';
      currentCategory = '';
      currentLocation = '';
      currentPage = 1;
      
      if (searchInput) searchInput.value = '';
      if (searchInputTop) searchInputTop.value = '';
      if (catFilter) catFilter.value = '';
      if (locFilter) locFilter.value = '';
      
      document.querySelectorAll('.nav-link').forEach(t => t.classList.remove('active'));
      const allTab = document.querySelector('.nav-link[data-tab="all"]');
      if (allTab) allTab.classList.add('active');
      
      renderAll();
      showToast('All filters cleared');
    };
  }
  
  // Enter key submission
  const loginPassword = document.getElementById('loginPassword');
  if (loginPassword) {
    loginPassword.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        document.getElementById('submitSignInBtn').click();
      }
    });
  }
  
  const signupConfirmPassword = document.getElementById('signupConfirmPassword');
  if (signupConfirmPassword) {
    signupConfirmPassword.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        document.getElementById('submitSignUpBtn').click();
      }
    });
  }
  
  console.log('Event listeners initialized');
}

// ==================== PAGE NAVIGATION ====================

window.goPage = function(p) {
  currentPage = p;
  renderAll();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.openDetail = function(id) {
  const item = allItems.find(i => i.id === id);
  if (!item) return;
  
  document.getElementById('detailTitle').innerHTML = `${escapeHtml(item.title)} <span style="font-size:12px">${escapeHtml(item.id)}</span>`;
  document.getElementById('detailBody').innerHTML = `
    <div class="detail-hero">${getIcon(item.category)}</div>
    <dl>
      <div class="detail-row"><dt>Status</dt><dd><span class="badge">${item.status === 'resolved' ? 'Resolved' : item.type === 'lost' ? 'Lost' : 'Found'}</span></dd></div>
      <div class="detail-row"><dt>Location</dt><dd>${escapeHtml(item.location)}</dd></div>
      <div class="detail-row"><dt>Date</dt><dd>${formatDate(item.date_occurred)}</dd></div>
      <div class="detail-row"><dt>Description</dt><dd>${escapeHtml(item.description)}</dd></div>
      <div class="detail-row"><dt>Reported by</dt><dd>${escapeHtml(item.poster_name)}<br><a href="mailto:${escapeHtml(item.poster_email)}">${escapeHtml(item.poster_email)}</a></dd></div>
    </dl>
    <div class="form-actions">
      <button class="btn btn-outline" onclick="closeModal('detailModal')">Close</button>
      <a href="mailto:${escapeHtml(item.poster_email)}" class="btn btn-navy">Contact Reporter</a>
    </div>
  `;
  document.getElementById('detailModal').classList.remove('hidden');
};

// ==================== INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', function() {
  console.log('DOM loaded, initializing app...');
  loadSession();
  loadItemsFromSupabase();
  initEventListeners();
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded (fallback), initializing app...');
    loadSession();
    loadItemsFromSupabase();
    initEventListeners();
  });
} else {
  console.log('DOM already loaded, initializing app immediately...');
  loadSession();
  loadItemsFromSupabase();
  initEventListeners();
}