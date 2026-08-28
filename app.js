/* ============================================================
   Story Connect — Survey Management JavaScript
   Enterprise SaaS Logic, Data & Chart Rendering
   ============================================================ */

'use strict';

// ─── Data ─────────────────────────────────────────────────────
const SURVEYS = [
  { id: 1, name: 'Q3 2025 Employee Pulse Survey', type: 'Pulse', status: 'Active', dept: 'All Staff', participation: 78, responses: 248, due: '2025-08-31', owner: 'Alexandra H.', anonymous: true },
  { id: 2, name: 'Concierge Team Engagement Check', type: 'Pulse', status: 'Active', dept: 'Concierge', participation: 91, responses: 41, due: '2025-08-20', owner: 'James M.', anonymous: true },
  { id: 3, name: 'Annual Engagement Survey 2025', type: 'Annual', status: 'Closed', dept: 'All Staff', participation: 85, responses: 892, due: '2025-06-30', owner: 'Alexandra H.', anonymous: true },
  { id: 4, name: 'Housekeeping Wellbeing Pulse', type: 'Pulse', status: 'Active', dept: 'Housekeeping', participation: 69, responses: 62, due: '2025-08-25', owner: 'Maria S.', anonymous: true },
  { id: 5, name: 'F&B Department eNPS', type: 'eNPS', status: 'Active', dept: 'F&B', participation: 75, responses: 88, due: '2025-09-01', owner: 'Tom R.', anonymous: false },
  { id: 6, name: 'New Joiner Onboarding Feedback', type: 'Pulse', status: 'Active', dept: 'All Staff', participation: 95, responses: 34, due: '2025-08-18', owner: 'HR Team', anonymous: false },
  { id: 7, name: 'Q2 2025 Employee Pulse Survey', type: 'Pulse', status: 'Closed', dept: 'All Staff', participation: 82, responses: 312, due: '2025-05-31', owner: 'Alexandra H.', anonymous: true },
  { id: 8, name: 'Spa & Wellness Team Satisfaction', type: 'Pulse', status: 'Active', dept: 'Spa & Wellness', participation: 88, responses: 28, due: '2025-09-05', owner: 'Lisa K.', anonymous: true },
  { id: 9, name: 'Exit Survey — August 2025', type: 'Exit', status: 'Active', dept: 'All Staff', participation: 60, responses: 12, due: '2025-08-31', owner: 'HR Team', anonymous: false },
  { id: 10, name: 'Global eNPS Q3 2025', type: 'eNPS', status: 'Draft', dept: 'All Staff', participation: 0, responses: 0, due: '2025-09-15', owner: 'Alexandra H.', anonymous: true },
  { id: 11, name: 'Front Office Service Excellence', type: 'Pulse', status: 'Archived', dept: 'Front Office', participation: 82, responses: 78, due: '2025-04-30', owner: 'James M.', anonymous: true },
  { id: 12, name: 'Leadership Effectiveness Survey', type: 'Annual', status: 'Draft', dept: 'All Staff', participation: 0, responses: 0, due: '2025-10-01', owner: 'Alexandra H.', anonymous: true },
];

const QUESTIONS = [
  { text: 'How satisfied are you with your overall work experience at The Grand Story?', type: 'Rating', scale: 5 },
  { text: 'Do you feel recognised and valued for your contributions?', type: 'Yes / No' },
  { text: 'How would you rate the support you receive from your direct manager?', type: 'Rating', scale: 5 },
  { text: 'Is there anything specific that would improve your day-to-day work experience?', type: 'Text' },
  { text: 'How likely are you to recommend The Grand Story as a place to work?', type: 'Rating', scale: 10 },
  { text: 'How do you feel about the communication from leadership?', type: 'Rating', scale: 5 },
  { text: 'Do you have the resources you need to perform your role effectively?', type: 'Yes / No' },
  { text: 'What is the biggest challenge you face in your role currently?', type: 'Text' },
];

const RESPONSES = [
  { anon: true, dept: 'Concierge', score: 5, date: 'Aug 14, 2025', text: 'Great working environment and supportive management.' },
  { anon: true, dept: 'F&B', score: 4, date: 'Aug 14, 2025', text: 'I enjoy my role, though better scheduling would help.' },
  { anon: false, initials: 'MR', dept: 'Front Office', score: 5, date: 'Aug 13, 2025', text: 'Exceptional culture and a real sense of belonging.' },
  { anon: true, dept: 'Housekeeping', score: 3, date: 'Aug 13, 2025', text: 'More recognition from leadership would be appreciated.' },
  { anon: true, dept: 'Spa & Wellness', score: 5, date: 'Aug 12, 2025', text: 'Loving the new wellbeing initiatives introduced this quarter.' },
];

const QB_QUESTIONS = [
  { id: 1, type: 'rating', text: 'How satisfied are you with your overall work experience?', required: true, scale: 5 },
  { id: 2, type: 'yesno', text: 'Do you feel valued and recognised for your contributions?', required: true },
  { id: 3, type: 'text', text: 'What one thing would most improve your daily work experience?', required: false },
];

let qbQuestions = [...QB_QUESTIONS];
let currentView = 'table';
let sortField = 'name';
let sortAsc = true;

// ─── Page Navigation ─────────────────────────────────────────
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const pageEl = document.getElementById('page-' + page);
  if (pageEl) {
    pageEl.classList.add('active');
    pageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.scrollTo(0, 0);
  }

  // Highlight nav
  const navMap = { list: 'nav-surveys', analytics: 'nav-analytics' };
  const navEl = document.getElementById(navMap[page] || 'nav-surveys');
  if (navEl) navEl.classList.add('active');

  // Init charts on demand
  if (page === 'detail') { initDetailCharts(); }
  if (page === 'analytics') { initAnalyticsCharts(); }
}

// ─── Toast ────────────────────────────────────────────────────
function showToast(msg) {
  const tc = document.getElementById('toast-container');
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span class="toast-dot"></span>${msg}`;
  tc.appendChild(t);
  setTimeout(() => { if (t.parentNode) t.parentNode.removeChild(t); }, 3000);
}

// ─── Dropdown ─────────────────────────────────────────────────
function toggleDropdown(id) {
  const menu = document.getElementById(id);
  menu.classList.toggle('open');
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.dropdown-wrap')) {
    document.querySelectorAll('.dropdown-menu.open').forEach(m => m.classList.remove('open'));
  }
});

// ─── Survey Table ─────────────────────────────────────────────
function getFilteredSurveys() {
  const q = (document.getElementById('survey-search')?.value || '').toLowerCase();
  const status = document.getElementById('filter-status')?.value || '';
  const dept = document.getElementById('filter-dept')?.value || '';
  const type = document.getElementById('filter-type')?.value || '';

  return SURVEYS.filter(s => {
    const matchQ = !q || s.name.toLowerCase().includes(q) || s.dept.toLowerCase().includes(q) || s.owner.toLowerCase().includes(q);
    const matchS = !status || s.status === status;
    const matchD = !dept || s.dept === dept;
    const matchT = !type || s.type === type;
    return matchQ && matchS && matchD && matchT;
  }).sort((a, b) => {
    let va = a[sortField], vb = b[sortField];
    if (typeof va === 'string') va = va.toLowerCase(), vb = vb.toLowerCase();
    if (va < vb) return sortAsc ? -1 : 1;
    if (va > vb) return sortAsc ? 1 : -1;
    return 0;
  });
}

function filterSurveys() {
  const surveys = getFilteredSurveys();
  document.getElementById('table-count').textContent = `Showing ${surveys.length} of ${SURVEYS.length} surveys`;
  renderTableRows(surveys);
  renderGridCards(surveys);
}

function clearFilters() {
  document.getElementById('survey-search').value = '';
  document.getElementById('filter-status').value = '';
  document.getElementById('filter-dept').value = '';
  document.getElementById('filter-type').value = '';
  filterSurveys();
}

function sortTable(field) {
  if (sortField === field) sortAsc = !sortAsc;
  else { sortField = field; sortAsc = true; }
  filterSurveys();
}

function starsHtml(score, max = 5, cls = 'resp-star') {
  return Array.from({ length: max }, (_, i) =>
    `<span class="${cls}${i < score ? '' : ' empty'}">★</span>`
  ).join('');
}

function renderTableRows(surveys) {
  const tbody = document.getElementById('survey-tbody');
  tbody.innerHTML = surveys.map(s => `
    <tr onclick="showPage('detail')">
      <td><input type="checkbox" class="table-checkbox" onclick="event.stopPropagation()" /></td>
      <td>
        <div class="survey-name-cell">
          <span class="survey-name-main">${s.name}</span>
          <span class="survey-name-sub">${s.owner} · ${s.type}</span>
        </div>
      </td>
      <td><span class="status-badge status-${s.status.toLowerCase()}">${s.status}</span></td>
      <td><span class="type-pill">${s.type}</span></td>
      <td>${s.dept}</td>
      <td>
        <div class="part-wrap">
          <div class="part-bar"><div class="part-fill" style="width:${s.participation}%"></div></div>
          <span class="part-pct">${s.participation}%</span>
        </div>
      </td>
      <td><strong>${s.responses.toLocaleString()}</strong></td>
      <td>${formatDate(s.due)}</td>
      <td>
        <div class="row-actions" onclick="event.stopPropagation()">
          <button class="row-btn" title="View" onclick="showPage('detail')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
          <button class="row-btn" title="Edit" onclick="showPage('create')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4z"/></svg>
          </button>
          <button class="row-btn" title="Delete" onclick="showToast('Survey deleted.')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderGridCards(surveys) {
  const grid = document.getElementById('survey-grid');
  grid.innerHTML = surveys.map(s => `
    <div class="survey-grid-card" onclick="showPage('detail')">
      <div class="sgc-top">
        <div class="sgc-title">${s.name}</div>
        <span class="status-badge status-${s.status.toLowerCase()}">${s.status}</span>
      </div>
      <div class="sgc-meta">${s.dept} · ${s.type} · ${s.owner}</div>
      <div class="part-wrap" style="margin-bottom:10px">
        <div class="part-bar" style="height:4px"><div class="part-fill" style="width:${s.participation}%"></div></div>
        <span class="part-pct">${s.participation}%</span>
      </div>
      <div class="sgc-stat">
        <div class="sgc-stat-item">
          <span class="sgc-stat-label">Responses</span>
          <span class="sgc-stat-value">${s.responses}</span>
        </div>
        <div class="sgc-stat-item">
          <span class="sgc-stat-label">Due</span>
          <span class="sgc-stat-value" style="font-size:13px">${formatDate(s.due)}</span>
        </div>
      </div>
    </div>
  `).join('');
}

function formatDate(d) {
  const date = new Date(d);
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function setView(v) {
  currentView = v;
  const table = document.getElementById('table-wrap');
  const grid = document.getElementById('survey-grid');
  const btnTable = document.getElementById('view-table');
  const btnGrid = document.getElementById('view-grid');

  if (v === 'table') {
    table.style.display = '';
    grid.style.display = 'none';
    btnTable.classList.add('active');
    btnGrid.classList.remove('active');
  } else {
    table.style.display = 'none';
    grid.style.display = 'grid';
    btnTable.classList.remove('active');
    btnGrid.classList.add('active');
  }
}

// ─── Detail Page ──────────────────────────────────────────────
function renderDetailQuestions() {
  const container = document.getElementById('detail-questions-list');
  if (!container) return;

  container.innerHTML = QUESTIONS.map((q, i) => `
    <div class="question-item">
      <div class="q-num">${i + 1}</div>
      <div class="q-body">
        <div class="q-text">${q.text}</div>
        <div class="q-meta">
          <span class="q-type-tag">
            ${q.type === 'Rating' ? '★' : q.type === 'Text' ? '✍' : '◐'} ${q.type}
            ${q.scale ? `· 1–${q.scale}` : ''}
          </span>
        </div>
        ${q.type === 'Rating' && q.scale === 5 ? `
          <div class="q-rating-preview">
            ${Array.from({length: 5}, (_, j) => `<span class="q-star${j < 4 ? '' : ' empty'}">★</span>`).join('')}
          </div>` : ''}
      </div>
    </div>
  `).join('');
}

function renderResponses() {
  const container = document.getElementById('responses-list');
  if (!container) return;

  container.innerHTML = `
    <div class="response-row" style="font-size:11px;font-weight:600;color:var(--subtle);text-transform:uppercase;letter-spacing:.05em;">
      <span></span><span>Respondent</span><span>Department</span><span>Score</span><span>Comment</span>
    </div>
    ${RESPONSES.map(r => `
      <div class="response-row">
        <div class="resp-avatar ${r.anon ? 'resp-anon' : ''}">${r.anon ? '?' : r.initials}</div>
        <span style="font-size:13px;color:var(--charcoal-3)">${r.anon ? 'Anonymous' : 'Named Respondent'}</span>
        <span style="font-size:12.5px;color:var(--mid)">${r.dept}</span>
        <span class="resp-score">${starsHtml(r.score, 5, 'resp-star')}</span>
        <span style="font-size:12.5px;color:var(--charcoal-3);font-style:italic">"${r.text}"</span>
      </div>
    `).join('')}
  `;
}

// ─── Question Builder ─────────────────────────────────────────
function renderQBuilder() {
  const container = document.getElementById('questions-builder');
  if (!container) return;

  container.innerHTML = qbQuestions.map((q, i) => `
    <div class="qb-item" id="qb-${q.id}">
      <div class="qb-header">
        <span class="qb-drag-handle">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
        </span>
        <span class="qb-num">Q${i + 1}</span>
        <span class="qb-type-badge qb-type-${q.type}">${getTypeLabel(q.type)}</span>
        <div class="qb-actions">
          <button class="qb-action-btn" onclick="duplicateQuestion(${q.id})" title="Duplicate">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
          </button>
          <button class="qb-action-btn del" onclick="deleteQuestion(${q.id})" title="Delete">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/></svg>
          </button>
        </div>
      </div>
      <div class="qb-body">
        <input
          type="text"
          class="form-input"
          placeholder="Enter your question…"
          value="${q.text}"
          oninput="updateQuestionText(${q.id}, this.value)"
        />
        ${renderQbControls(q)}
        <div class="qb-required-row">
          <input type="checkbox" id="req-${q.id}" ${q.required ? 'checked' : ''} />
          <label for="req-${q.id}">Required question</label>
        </div>
      </div>
    </div>
  `).join('');

  updateQCount();
}

function renderQbControls(q) {
  if (q.type === 'rating') {
    const scale = q.scale || 5;
    return `
      <div>
        <div style="font-size:12px;color:var(--mid);margin-bottom:8px;font-weight:500">Scale: 1 to ${scale}</div>
        <div class="rating-scale-preview">
          ${[5, 7, 10].map(n => `
            <button class="rating-scale-btn ${n === scale ? 'active' : ''}" onclick="setRatingScale(${q.id}, ${n})">${n}</button>
          `).join('')}
          <span style="font-size:12px;color:var(--subtle);margin-left:4px">point scale</span>
        </div>
      </div>
    `;
  }
  if (q.type === 'yesno') {
    return `
      <div style="display:flex;gap:8px">
        <div style="padding:8px 20px;border:1px solid #4ade80;background:#EAFAF1;color:#16a34a;border-radius:8px;font-weight:600;font-size:13px">✓ Yes</div>
        <div style="padding:8px 20px;border:1px solid #fca5a5;background:var(--red-bg);color:var(--red);border-radius:8px;font-weight:600;font-size:13px">✗ No</div>
      </div>
    `;
  }
  if (q.type === 'text') {
    return `<textarea class="form-input form-textarea" placeholder="Respondent's open text answer will appear here…" style="background:var(--bg);cursor:not-allowed" disabled rows="2"></textarea>`;
  }
  if (q.type === 'mcq') {
    return `
      <div style="display:flex;flex-direction:column;gap:6px">
        ${['Option A', 'Option B', 'Option C'].map(o => `
          <div style="display:flex;align-items:center;gap:8px">
            <div style="width:16px;height:16px;border-radius:50%;border:2px solid var(--border);flex-shrink:0"></div>
            <input type="text" class="form-input" style="flex:1" placeholder="${o}" />
          </div>
        `).join('')}
        <button class="btn btn-ghost btn-sm" style="align-self:flex-start;margin-top:4px" onclick="showToast('Option added.')">+ Add option</button>
      </div>
    `;
  }
  return '';
}

function getTypeLabel(type) {
  const labels = { rating: '★ Rating', text: '✍ Text', yesno: '◐ Yes / No', mcq: '◉ MCQ' };
  return labels[type] || type;
}

function addQuestion(type) {
  const id = Date.now();
  const defaults = {
    rating: { text: 'How would you rate…', scale: 5, required: true },
    text: { text: 'Please describe…', required: false },
    yesno: { text: 'Do you agree that…', required: true },
    mcq: { text: 'Which best describes…', required: true },
  };
  qbQuestions.push({ id, type, ...defaults[type] });
  renderQBuilder();
  showToast('Question added.');
}

function deleteQuestion(id) {
  if (qbQuestions.length <= 1) { showToast('At least one question required.'); return; }
  qbQuestions = qbQuestions.filter(q => q.id !== id);
  renderQBuilder();
}

function duplicateQuestion(id) {
  const q = qbQuestions.find(q => q.id === id);
  if (q) {
    qbQuestions.push({ ...q, id: Date.now() });
    renderQBuilder();
    showToast('Question duplicated.');
  }
}

function updateQuestionText(id, val) {
  const q = qbQuestions.find(q => q.id === id);
  if (q) q.text = val;
  updatePreview();
}

function setRatingScale(id, scale) {
  const q = qbQuestions.find(q => q.id === id);
  if (q) { q.scale = scale; renderQBuilder(); }
}

function updateQCount() {
  const count = qbQuestions.length;
  const countEl = document.getElementById('q-count');
  const previewEl = document.getElementById('preview-q-count');
  const psEl = document.getElementById('ps-q-count');
  if (countEl) countEl.textContent = count;
  if (previewEl) previewEl.textContent = count;
  if (psEl) psEl.textContent = count;
  updatePreview();
}

function updatePreview() {
  const titleInput = document.getElementById('survey-title');
  const previewTitle = document.getElementById('preview-title');
  if (titleInput && previewTitle) {
    previewTitle.textContent = titleInput.value || 'Survey Title';
  }
}

function toggleDept(el) {
  if (el.textContent === 'All Staff') {
    document.querySelectorAll('.dept-tag').forEach(t => t.classList.remove('selected'));
    el.classList.toggle('selected');
  } else {
    document.querySelector('.dept-tag')?.classList.remove('selected');
    el.classList.toggle('selected');
  }
}

// ─── Charts ───────────────────────────────────────────────────
const GOLD = '#C9A84C';
const GOLD_LIGHT = '#E4C97E';
const GOLD_PALE = 'rgba(201,168,76,0.12)';
const CHARCOAL = '#2D2D2D';
const BORDER = '#E8E4DD';
const MID = '#A8A8A8';

const chartDefaults = {
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: CHARCOAL,
      titleColor: '#fff',
      bodyColor: 'rgba(255,255,255,.75)',
      padding: 12,
      cornerRadius: 8,
      titleFont: { family: 'Inter', size: 12, weight: '600' },
      bodyFont: { family: 'Inter', size: 12 },
    }
  },
  scales: {
    x: { grid: { color: BORDER, drawBorder: false }, ticks: { color: MID, font: { family: 'Inter', size: 11 } } },
    y: { grid: { color: BORDER, drawBorder: false }, ticks: { color: MID, font: { family: 'Inter', size: 11 } } },
  }
};

const chartInstances = {};

function destroyChart(id) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
}

function initDetailCharts() {
  // Participation Donut
  destroyChart('participationDonut');
  const ctx1 = document.getElementById('participationDonut');
  if (ctx1) {
    chartInstances['participationDonut'] = new Chart(ctx1, {
      type: 'doughnut',
      data: {
        datasets: [{
          data: [78.5, 21.5],
          backgroundColor: [GOLD, '#F0EDE8'],
          borderWidth: 0,
          hoverOffset: 4,
        }]
      },
      options: {
        cutout: '72%',
        plugins: {
          legend: { display: false },
          tooltip: chartDefaults.plugins.tooltip,
        },
        animation: { animateRotate: true, duration: 900 },
      }
    });
  }

  // Mini Trend
  destroyChart('miniTrendChart');
  const ctx2 = document.getElementById('miniTrendChart');
  if (ctx2) {
    const labels = ['Apr', 'May', 'Jun', 'Jul', 'Aug'];
    chartInstances['miniTrendChart'] = new Chart(ctx2, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          data: [3.8, 3.9, 4.1, 4.3, 4.2],
          borderColor: GOLD,
          backgroundColor: GOLD_PALE,
          borderWidth: 2,
          fill: true,
          tension: 0.45,
          pointRadius: 4,
          pointBackgroundColor: GOLD,
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
        }]
      },
      options: {
        plugins: { legend: { display: false }, tooltip: chartDefaults.plugins.tooltip },
        scales: {
          x: { grid: { display: false }, ticks: { color: MID, font: { family: 'Inter', size: 11 } } },
          y: { min: 3.5, max: 5, grid: { color: BORDER }, ticks: { color: MID, font: { family: 'Inter', size: 11 } } }
        },
        animation: { duration: 800 }
      }
    });
  }
}

function initAnalyticsCharts() {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug'];

  // Participation Trend
  destroyChart('participationTrendChart');
  const ctx1 = document.getElementById('participationTrendChart');
  if (ctx1) {
    chartInstances['participationTrendChart'] = new Chart(ctx1, {
      type: 'line',
      data: {
        labels: months,
        datasets: [
          {
            label: 'This Year',
            data: [68, 71, 74, 72, 77, 80, 79, 78],
            borderColor: GOLD,
            backgroundColor: GOLD_PALE,
            borderWidth: 2.5,
            fill: true,
            tension: 0.4,
            pointRadius: 5,
            pointBackgroundColor: GOLD,
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
          },
          {
            label: 'Last Year',
            data: [60, 63, 65, 67, 70, 72, 71, 73],
            borderColor: '#E8E4DD',
            backgroundColor: 'transparent',
            borderWidth: 2,
            fill: false,
            tension: 0.4,
            pointRadius: 4,
            pointBackgroundColor: '#E8E4DD',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            borderDash: [6, 4],
          }
        ]
      },
      options: {
        plugins: { legend: { display: false }, tooltip: chartDefaults.plugins.tooltip },
        scales: {
          x: { grid: { color: BORDER }, ticks: { color: MID, font: { family: 'Inter', size: 11 } } },
          y: { min: 50, max: 100, grid: { color: BORDER }, ticks: { color: MID, font: { family: 'Inter', size: 11 }, callback: v => v + '%' } }
        },
        animation: { duration: 900, easing: 'easeInOutQuart' }
      }
    });
  }

  // Satisfaction Trend
  destroyChart('satisfactionTrendChart');
  const ctx2 = document.getElementById('satisfactionTrendChart');
  if (ctx2) {
    chartInstances['satisfactionTrendChart'] = new Chart(ctx2, {
      type: 'line',
      data: {
        labels: months,
        datasets: [{
          label: 'Avg. Satisfaction',
          data: [3.6, 3.7, 3.9, 4.0, 4.0, 4.1, 4.3, 4.2],
          borderColor: '#60a5fa',
          backgroundColor: 'rgba(96,165,250,0.08)',
          borderWidth: 2.5,
          fill: true,
          tension: 0.4,
          pointRadius: 5,
          pointBackgroundColor: '#60a5fa',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
        }]
      },
      options: {
        plugins: { legend: { display: false }, tooltip: chartDefaults.plugins.tooltip },
        scales: {
          x: { grid: { color: BORDER }, ticks: { color: MID, font: { family: 'Inter', size: 11 } } },
          y: { min: 3, max: 5, grid: { color: BORDER }, ticks: { color: MID, font: { family: 'Inter', size: 11 }, stepSize: 0.5 } }
        },
        animation: { duration: 900, easing: 'easeInOutQuart' }
      }
    });
  }

  // Rating Distribution
  destroyChart('ratingDistChart');
  const ctx3 = document.getElementById('ratingDistChart');
  if (ctx3) {
    chartInstances['ratingDistChart'] = new Chart(ctx3, {
      type: 'bar',
      data: {
        labels: ['1 ★', '2 ★', '3 ★', '4 ★', '5 ★'],
        datasets: [{
          label: 'Responses',
          data: [48, 120, 380, 1240, 2059],
          backgroundColor: [
            'rgba(239,68,68,0.7)',
            'rgba(245,158,11,0.7)',
            'rgba(234,179,8,0.7)',
            'rgba(201,168,76,0.8)',
            GOLD,
          ],
          borderRadius: 6,
          borderSkipped: false,
        }]
      },
      options: {
        plugins: { legend: { display: false }, tooltip: chartDefaults.plugins.tooltip },
        scales: {
          x: { grid: { display: false }, ticks: { color: MID, font: { family: 'Inter', size: 12 } } },
          y: { grid: { color: BORDER }, ticks: { color: MID, font: { family: 'Inter', size: 11 } } }
        },
        animation: { duration: 900, easing: 'easeInOutQuart' }
      }
    });
  }

  // Department Comparison
  destroyChart('deptCompChart');
  const ctx4 = document.getElementById('deptCompChart');
  if (ctx4) {
    chartInstances['deptCompChart'] = new Chart(ctx4, {
      type: 'bar',
      data: {
        labels: ['Front Office', 'F&B', 'Housekeeping', 'Concierge', 'Spa'],
        datasets: [{
          label: 'Participation %',
          data: [82, 75, 69, 91, 88],
          backgroundColor: GOLD_PALE,
          borderColor: GOLD,
          borderWidth: 1.5,
          borderRadius: 6,
          borderSkipped: false,
          hoverBackgroundColor: GOLD,
        }]
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false }, tooltip: chartDefaults.plugins.tooltip },
        scales: {
          x: { min: 0, max: 100, grid: { color: BORDER }, ticks: { color: MID, font: { family: 'Inter', size: 11 }, callback: v => v + '%' } },
          y: { grid: { display: false }, ticks: { color: CHARCOAL, font: { family: 'Inter', size: 12 } } }
        },
        animation: { duration: 900 }
      }
    });
  }

  // Survey Type Pie
  destroyChart('surveyTypePieChart');
  const ctx5 = document.getElementById('surveyTypePieChart');
  if (ctx5) {
    chartInstances['surveyTypePieChart'] = new Chart(ctx5, {
      type: 'doughnut',
      data: {
        labels: ['Pulse', 'Annual', 'eNPS', 'Exit', 'Onboarding'],
        datasets: [{
          data: [22, 8, 7, 4, 6],
          backgroundColor: [GOLD, '#60a5fa', '#4ade80', '#f97316', '#a78bfa'],
          borderColor: '#fff',
          borderWidth: 3,
          hoverOffset: 6,
        }]
      },
      options: {
        cutout: '65%',
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: { font: { family: 'Inter', size: 11 }, color: MID, padding: 12, usePointStyle: true, pointStyleWidth: 8 }
          },
          tooltip: chartDefaults.plugins.tooltip,
        },
        animation: { animateRotate: true, duration: 900 }
      }
    });
  }

  // eNPS Chart
  destroyChart('enpsChart');
  const ctx6 = document.getElementById('enpsChart');
  if (ctx6) {
    chartInstances['enpsChart'] = new Chart(ctx6, {
      type: 'bar',
      data: {
        labels: ['Q4\'24', 'Q1\'25', 'Q2\'25', 'Q3\'25'],
        datasets: [
          {
            type: 'bar',
            label: 'eNPS',
            data: [28, 33, 35, 42],
            backgroundColor: GOLD_PALE,
            borderColor: GOLD,
            borderWidth: 1.5,
            borderRadius: 8,
            borderSkipped: false,
            yAxisID: 'y',
          },
          {
            type: 'line',
            label: 'Trend',
            data: [28, 33, 35, 42],
            borderColor: '#60a5fa',
            borderWidth: 2,
            tension: 0.4,
            pointRadius: 5,
            pointBackgroundColor: '#60a5fa',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            fill: false,
            yAxisID: 'y',
          }
        ]
      },
      options: {
        plugins: { legend: { display: false }, tooltip: chartDefaults.plugins.tooltip },
        scales: {
          x: { grid: { display: false }, ticks: { color: MID, font: { family: 'Inter', size: 12 } } },
          y: { grid: { color: BORDER }, ticks: { color: MID, font: { family: 'Inter', size: 11 } } }
        },
        animation: { duration: 900 }
      }
    });
  }
}

// ─── Init ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  filterSurveys();
  renderDetailQuestions();
  renderResponses();
  renderQBuilder();

  const titleInput = document.getElementById('survey-title');
  if (titleInput) titleInput.addEventListener('input', updatePreview);

  // Interactive preview stars
  document.querySelectorAll('.preview-star').forEach((star, i, all) => {
    star.addEventListener('click', () => {
      all.forEach((s, j) => s.classList.toggle('active', j <= i));
    });
  });

  showPage('list');
});
