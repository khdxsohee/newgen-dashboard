import { Asm } from './asm.js';

/* ============ STATE ============ */
const state = {
  view: 'overview',
  metrics: [
    { label: 'Revenue',  value: 84250, delta: +12.4, prefix: '$' },
    { label: 'Users',    value: 3128,  delta: +5.1,  prefix: ''  },
    { label: 'Orders',   value: 941,   delta: -2.3,  prefix: ''  },
    { label: 'Latency',  value: 42,    delta: -18.0, prefix: '', suffix: 'ms' }
  ],
  series: generateSeries(48),
  transactions: generateTransactions(8),
  cpu: 0,
  tick: 0
};

/* ============ MOCK DATA ============ */
function generateSeries(n) {
  const arr = new Float64Array(n);
  let v = 100;
  for (let i = 0; i < n; i++) {
    v += (Math.random() - 0.45) * 18;
    v = Math.max(20, Math.min(220, v));
    arr[i] = v;
  }
  return arr;
}

function generateTransactions(n) {
  const names = ['Alice Chen', 'Ravi Kumar', 'Sara Lopez', 'M. Tariq', 'Elena Popov', 'John Doe', 'Ayesha K.', 'Kenji S.'];
  const statuses = ['good', 'warn', 'bad'];
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({
      id: '#TX' + (1000 + i),
      name: names[i % names.length],
      amount: (Math.random() * 900 + 50).toFixed(2),
      status: statuses[Math.floor(Math.random() * 3)]
    });
  }
  return out;
}

/* ============ RENDER ============ */
const app = document.getElementById('app');

function render() {
  app.innerHTML = `
    <aside class="sidebar">
      <div class="brand">⚡ NewGen</div>
      ${navItem('overview', '📊 Overview')}
      ${navItem('analytics', '📈 Analytics')}
      ${navItem('transactions', '💳 Transactions')}
      ${navItem('settings', '⚙️ Settings')}
    </aside>
    <main class="main">
      ${renderTopbar()}
      ${state.view === 'overview' ? renderOverview() : ''}
      ${state.view === 'analytics' ? renderAnalytics() : ''}
      ${state.view === 'transactions' ? renderTransactions() : ''}
      ${state.view === 'settings' ? renderSettings() : ''}
    </main>
    <div id="toast"></div>
  `;
  bindEvents();
}

function navItem(id, label) {
  return `<div class="nav-item ${state.view === id ? 'active' : ''}" data-view="${id}">${label}</div>`;
}

function renderTopbar() {
  return `
    <div class="topbar">
      <div>
        <h1>Dashboard</h1>
        <div class="sub">Live · updated ${new Date().toLocaleTimeString()}</div>
      </div>
      <div class="controls">
        <button id="refreshBtn">↻ Refresh</button>
        <button id="exportBtn" class="primary">⬇ Export JSON</button>
      </div>
    </div>
  `;
}

function renderOverview() {
  return `
    <div class="grid">
      ${state.metrics.map(m => metricCard(m)).join('')}
    </div>
    <div class="panels">
      <div class="panel">
        <h3>Revenue Trend (Weighted MA via ASM)</h3>
        <canvas id="lineChart"></canvas>
      </div>
      <div class="panel">
        <h3>System Health</h3>
        <canvas id="barChart"></canvas>
      </div>
    </div>
  `;
}

function metricCard(m) {
  const deltaClass = m.delta >= 0 ? 'up' : 'down';
  const arrow = m.delta >= 0 ? '▲' : '▼';
  return `
    <div class="card">
      <div class="label">${m.label}</div>
      <div class="value">${m.prefix || ''}${m.value.toLocaleString()}${m.suffix || ''}</div>
      <div class="delta ${deltaClass}">${arrow} ${Math.abs(m.delta)}%</div>
    </div>
  `;
}

function renderAnalytics() {
  return `
    <div class="panel">
      <h3>Analytics — Raw Series vs Weighted MA (Asm.weightedMA)</h3>
      <canvas id="lineChart"></canvas>
    </div>
  `;
}

function renderTransactions() {
  return `
    <div class="panel">
      <h3>Recent Transactions</h3>
      <table>
        <thead><tr><th>ID</th><th>Customer</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>
          ${state.transactions.map(t => `
            <tr>
              <td>${t.id}</td>
              <td>${t.name}</td>
              <td>$${t.amount}</td>
              <td><span class="badge ${t.status}">${t.status.toUpperCase()}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderSettings() {
  return `
    <div class="panel">
      <h3>Settings</h3>
      <p style="color:var(--muted);font-size:.9rem;line-height:1.6">
        This demo dashboard stores everything in-memory. Hook your API here.
      </p>
    </div>
  `;
}

/* ============ CHARTS (canvas, no lib) ============ */
function drawLineChart(canvas, raw, smooth) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width = canvas.clientWidth * devicePixelRatio;
  const H = canvas.height = canvas.clientHeight * devicePixelRatio;
  ctx.scale(devicePixelRatio, devicePixelRatio);

  const w = canvas.clientWidth, h = canvas.clientHeight;
  const pad = 24;
  const max = Math.max(...raw, ...smooth);
  const min = Math.min(...raw, ...smooth);
  const range = max - min || 1;

  const x = i => pad + (i / (raw.length - 1)) * (w - pad * 2);
  const y = v => h - pad - ((v - min) / range) * (h - pad * 2);

  // grid
  ctx.strokeStyle = 'rgba(255,255,255,.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const gy = pad + (i / 4) * (h - pad * 2);
    ctx.beginPath(); ctx.moveTo(pad, gy); ctx.lineTo(w - pad, gy); ctx.stroke();
  }

  // raw line
  ctx.strokeStyle = 'rgba(79,140,255,.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  raw.forEach((v, i) => i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v)));
  ctx.stroke();

  // smooth (weighted MA)
  ctx.strokeStyle = '#7c5cff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  smooth.forEach((v, i) => i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v)));
  ctx.stroke();

  // fill under smooth
  ctx.lineTo(x(raw.length - 1), h - pad);
  ctx.lineTo(x(0), h - pad);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(124,92,255,.25)');
  grad.addColorStop(1, 'rgba(124,92,255,0)');
  ctx.fillStyle = grad;
  ctx.fill();
}

function drawBarChart(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.clientWidth * devicePixelRatio;
  canvas.height = canvas.clientHeight * devicePixelRatio;
  ctx.scale(devicePixelRatio, devicePixelRatio);
  const w = canvas.clientWidth, h = canvas.clientHeight;

  const data = [state.cpu, 100 - state.cpu, 60 + Math.random() * 20];
  const labels = ['CPU', 'Free', 'Load'];
  const colors = ['#4f8cff', '#2ecc71', '#7c5cff'];
  const barW = (w - 60) / data.length;

  data.forEach((v, i) => {
    const bh = (v / 100) * (h - 60);
    const bx = 30 + i * barW + barW * 0.15;
    const by = h - 30 - bh;
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.roundRect(bx, by, barW * 0.7, bh, 8);
    ctx.fill();
    ctx.fillStyle = '#8a97b0';
    ctx.font = '12px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labels[i], bx + barW * 0.35, h - 10);
    ctx.fillStyle = '#e6edf7';
    ctx.fillText(Math.round(v) + '%', bx + barW * 0.35, by - 6);
  });
}

/* ============ EVENTS ============ */
function bindEvents() {
  document.querySelectorAll('.nav-item').forEach(el => {
    el.onclick = () => { state.view = el.dataset.view; render(); };
  });

  const refresh = document.getElementById('refreshBtn');
  if (refresh) refresh.onclick = () => {
    state.series = generateSeries(48);
    state.transactions = generateTransactions(8);
    toast('Data refreshed ✓');
    render();
    drawCharts();
  };

  const exp = document.getElementById('exportBtn');
  if (exp) exp.onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'newgen-dashboard.json';
    a.click();
    toast('Exported JSON ⬇');
  };

  drawCharts();
}

function drawCharts() {
  const line = document.getElementById('lineChart');
  if (line) {
    const smooth = Asm.weightedMA(state.series, 6);
    drawLineChart(line, state.series, smooth);
  }
  const bar = document.getElementById('barChart');
  if (bar) drawBarChart(bar);
}

/* ============ TOAST ============ */
function toast(msg) {
  const box = document.getElementById('toast');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast-msg';
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 2500);
}

/* ============ LIVE TICK ============ */
setInterval(() => {
  state.tick++;
  state.cpu = Math.max(5, Math.min(95, state.cpu + (Math.random() - 0.5) * 12));
  // shift series
  state.series = new Float64Array([
    ...state.series.slice(1),
    Math.max(20, Math.min(220, state.series[state.series.length - 1] + (Math.random() - 0.5) * 10))
  ]);
  if (state.view === 'overview' || state.view === 'analytics') drawCharts();
}, 2000);

/* ============ BOOT ============ */
render();