const API = "http://localhost:5000/analyze";

// --- Navigation ---
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}
function goBack() { show('s-form'); }
function switchTab(btn, paneId) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById(paneId).classList.add('active');
}

// --- Loading messages ---
const LOAD_MSGS = [
  'Sending your profile to the AI...',
  'Analyzing skill gaps against industry benchmarks...',
  'Computing placement readiness score...',
  'Building your personalized learning plan...',
  'Generating roadmap and certifications...',
];
let loadTimer = null;
function startLoading() {
  show('s-loading');
  let i = 0;
  document.getElementById('loading-msg').textContent = LOAD_MSGS[0];
  loadTimer = setInterval(() => {
    i = (i + 1) % LOAD_MSGS.length;
    document.getElementById('loading-msg').textContent = LOAD_MSGS[i];
  }, 2000);
}
function stopLoading() { clearInterval(loadTimer); }

// --- Submit ---
async function submitProfile() {
  const profile = {
    name:            document.getElementById('f-name').value.trim() || 'Student',
    branch:          document.getElementById('f-branch').value.trim(),
    domain:          document.getElementById('f-domain').value,
    cgpa:            document.getElementById('f-cgpa').value,
    skills:          document.getElementById('f-skills').value.trim(),
    projects:        document.getElementById('f-projects').value.trim(),
    certifications:  document.getElementById('f-certs').value.trim(),
    coding_activity: document.getElementById('f-coding').value.trim(),
    experience:      document.getElementById('f-exp').value.trim(),
  };

  startLoading();
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Server error ${res.status}: ${errText}`);
    }
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    renderResult(data);
  } catch (err) {
    stopLoading();
    show('s-form');
    alert('Analysis failed: ' + err.message);
  }
}

// --- Render result ---
function barColor(pct) {
  if (pct >= 75) return '#1D9E75';
  if (pct >= 55) return '#378ADD';
  if (pct >= 35) return '#BA7517';
  return '#E24B4A';
}

function renderResult(d) {
  stopLoading();
  document.getElementById('r-name').textContent = d.name;
  document.getElementById('r-meta').textContent = `${d.branch} · ${d.domain}`;
  document.getElementById('r-score').textContent = Math.round(d.readiness_score) + '%';
  document.getElementById('r-gaps').textContent = d.total_gaps;
  document.getElementById('r-role').textContent = d.best_role;
  document.getElementById('r-time').textContent = d.weeks_to_ready + ' wks';

  // Domain bars
  const bars = document.getElementById('r-domain-bars');
  bars.innerHTML = (d.domain_scores || []).map(item => {
    const pct = Math.round(item.score);
    return `<div class="bar-row">
      <span class="bar-name">${item.domain}</span>
      <div class="bar-bg"><div class="bar-fill" style="width:${pct}%;background:${barColor(pct)};"></div></div>
      <span class="bar-pct">${pct}%</span>
    </div>`;
  }).join('');

  // Gap tags
  const tagEl = document.getElementById('r-gap-tags');
  tagEl.innerHTML = (d.gap_tags || []).map(t => {
    const cls = t.type === 'missing' ? 'tag-red' : t.type === 'weak' ? 'tag-amber' : 'tag-green';
    return `<span class="tag ${cls}">${t.skill}</span>`;
  }).join('');
  document.getElementById('r-summary').textContent = d.summary || '';

  // Critical / weak gaps
  const renderGapList = (items) => (items || []).map(g =>
    `<div class="gap-item"><strong>${g.skill}</strong><p>${g.reason}</p></div>`
  ).join('');
  document.getElementById('r-critical-gaps').innerHTML = renderGapList(d.critical_gaps);
  document.getElementById('r-weak-gaps').innerHTML = renderGapList(d.weak_gaps);

  // Recommendations
  document.getElementById('r-recs').innerHTML = (d.recommendations || []).map(r =>
    `<div class="rec-item"><div class="rec-title">${r.title}</div><div class="rec-meta">${r.meta}</div></div>`
  ).join('');

  // Roadmap
  document.getElementById('r-roadmap').innerHTML = (d.roadmap || []).map((step, i) => {
    const cls = step.status === 'done' ? 'done' : step.status === 'current' ? 'current' : 'todo';
    const lbl = step.status === 'done' ? '✓' : step.status === 'current' ? '→' : i + 1;
    return `<div class="step-row">
      <div class="step-num ${cls}">${lbl}</div>
      <div><div class="step-title">${step.title}</div><div class="step-sub">${step.detail}</div></div>
    </div>`;
  }).join('');

  // Certifications
  document.getElementById('r-certs').innerHTML = (d.certifications || []).map(c =>
    `<div class="cert-card">
      <span class="tag ${c.status === 'recommended' ? 'tag-blue' : 'tag-amber'}">${c.status}</span>
      <div class="cert-name">${c.name}</div>
      <div class="cert-meta">${c.meta}</div>
    </div>`
  ).join('');

  show('s-result');
}