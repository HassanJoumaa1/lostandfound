// UI Helper Functions
function escapeHtml(s) {
  if (!s) return '';
  return String(s).replace(/[&<>]/g, function(m) {
    if (m === '&') return '&amp;';
    if (m === '<') return '&lt;';
    if (m === '>') return '&gt;';
    return m;
  });
}

function getInitials(n) {
  if (!n) return '?';
  return n.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();
}

function getIcon(c) {
  return ICON_MAP[c] || ICON_MAP.Other;
}

function formatDate(d) {
  if (!d) return '';
  let date = new Date(d.includes('T') ? d : d + 'T00:00:00');
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function showToast(msg) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerText = msg;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function getFiltered() {
  return allItems.filter(i => {
    if (currentTab === 'lost' && (i.type !== 'lost' || i.status === 'resolved')) return false;
    if (currentTab === 'found' && (i.type !== 'found' || i.status === 'resolved')) return false;
    if (currentTab === 'resolved' && i.status !== 'resolved') return false;
    if (currentTab === 'all' && i.status === 'resolved') return false;
    if (currentCategory && i.category !== currentCategory) return false;
    if (currentLocation && i.location !== currentLocation) return false;
    if (currentSearch && !`${i.title} ${i.description} ${i.location} ${i.id}`.toLowerCase().includes(currentSearch.toLowerCase())) return false;
    return true;
  });
}

function renderAll() {
  const filtered = getFiltered();
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (currentPage > pages) currentPage = 1;
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const active = allItems.filter(i => i.status !== 'resolved');
  
  document.getElementById('statTotal').innerText = allItems.length;
  document.getElementById('statLost').innerText = active.filter(i => i.type === 'lost').length;
  document.getElementById('statFound').innerText = active.filter(i => i.type === 'found').length;
  document.getElementById('statResolved').innerText = allItems.filter(i => i.status === 'resolved').length;
  document.getElementById('countAll').innerText = active.length;
  document.getElementById('countLost').innerText = active.filter(i => i.type === 'lost').length;
  document.getElementById('countFound').innerText = active.filter(i => i.type === 'found').length;
  document.getElementById('countResolved').innerText = allItems.filter(i => i.status === 'resolved').length;
  
  const container = document.getElementById('itemsContainer');
  if (pageItems.length === 0) {
    container.innerHTML = '<div class="empty-state"><h4>No reports match</h4><p>Try adjusting filters or submit a new report.</p></div>';
    document.getElementById('pagination').innerHTML = '';
    return;
  }
  
  const pinIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="12"><path d="M12 22s7-7.5 7-13a7 7 0 1 0-14 0c0 5.5 7 13 7 13z"/><circle cx="12" cy="9" r="2.5"/></svg>';
  const calIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" width="12"><rect x="3" y="5" width="18" height="16" rx="1.5"/><path d="M3 9h18M8 3v4M16 3v4"/></svg>';
  
  container.innerHTML = `<div class="items-grid">` + pageItems.map(item => `
    <article class="item-card" onclick='window.openDetail("${item.id.replace(/'/g, "\\'")}")'>
      <div class="card-status ${item.status === 'resolved' ? 'resolved' : item.type}">
        <span>${item.status === 'resolved' ? 'Resolved' : (item.type === 'lost' ? 'Lost · Open' : 'Found · Available')}</span>
        <span class="case-id">${escapeHtml(item.id)}</span>
      </div>
      <div class="card-img">${getIcon(item.category)}</div>
      <div class="card-body">
        <div class="card-title">${escapeHtml(item.title)}</div>
        <div class="card-desc">${escapeHtml(item.description)}</div>
        <div class="card-meta">
          <span class="meta-chip">${pinIcon} ${escapeHtml(item.location)}</span>
          <span class="meta-chip">${calIcon} ${formatDate(item.date_occurred)}</span>
          <span class="meta-chip">${escapeHtml(item.category)}</span>
        </div>
        <div class="card-footer">
          <div class="reporter"><div class="avatar">${getInitials(item.poster_name)}</div><span>${escapeHtml(item.poster_name.split(' ')[0])}</span></div>
        </div>
      </div>
    </article>`).join('') + `</div>`;
  
  const pagDiv = document.getElementById('pagination');
  if (pages > 1) {
    let html = `<button class="page-btn" onclick="window.goPage(${currentPage - 1})" ${currentPage <= 1 ? 'disabled' : ''}>Prev</button>`;
    for (let p = 1; p <= Math.min(pages, 5); p++) html += `<button class="page-btn ${p === currentPage ? 'active' : ''}" onclick="window.goPage(${p})">${p}</button>`;
    html += `<button class="page-btn" onclick="window.goPage(${currentPage + 1})" ${currentPage >= pages ? 'disabled' : ''}>Next</button>`;
    pagDiv.innerHTML = html;
  } else pagDiv.innerHTML = '';
}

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
    <div class="form-actions"><button class="btn btn-outline" onclick="closeModal('detailModal')">Close</button><a href="mailto:${escapeHtml(item.poster_email)}" class="btn btn-navy">Contact Reporter</a></div>
  `;
  document.getElementById('detailModal').classList.remove('hidden');
};