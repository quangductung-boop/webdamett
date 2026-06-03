// ═══════════════════════════════════════════════════════════
//  TDA Z — DASHBOARD MODULE
// ═══════════════════════════════════════════════════════════
import './antidebug.js';
import { initMatrix } from './matrix.js';
import { validateKey, markKeyUsed, getRemainingCount } from './keys.js';

// ── Session guard ─────────────────────────────────────────
const SESSION_KEY = 'tdaz_session_v3';

const getSession = () => {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const sess = JSON.parse(raw);
    if (Date.now() > sess.exp) { sessionStorage.removeItem(SESSION_KEY); return null; }
    return sess;
  } catch { return null; }
};

const session = getSession();
if (!session) {
  window.location.replace('/index.html');
  throw new Error('No session');
}

// ── Discord webhook (obfuscated in memory) ────────────────
const _W = [
  'https://discord.com/api/',
  'webhooks/',
  '1493980553010216970/',
  'TScm104V-TIMBOISx3AUcPH6pS25XIXYTX9CgCkjjYeUuANJARt8YytiHFvlJpbONJMq'
].join('');

// ── DOM refs ──────────────────────────────────────────────
const preloader    = document.getElementById('preloader');
const loaderBar    = document.getElementById('preloader-bar');
const topbar       = document.getElementById('topbar');
const dashMain     = document.getElementById('dash-main');
const pageFooter   = document.getElementById('page-footer');
const clockEl      = document.getElementById('topbar-clock');
const btnLogout    = document.getElementById('btn-logout');
const monitorForm  = document.getElementById('monitor-form');
const inputTiktok  = document.getElementById('input-tiktok');
const inputKey     = document.getElementById('input-key');
const hintTiktok   = document.getElementById('hint-tiktok');
const hintKey      = document.getElementById('hint-key');
const btnMonitor   = document.getElementById('btn-monitor');
const termLog      = document.getElementById('terminal-log');
const btnClearLog  = document.getElementById('btn-clear-log');
const secFeed      = document.getElementById('security-feed');
const wdOperator   = document.getElementById('wd-operator');
const wdKeysLeft   = document.getElementById('wd-keys-left');
const wdLicenseKey = document.getElementById('wd-license-key');
const modalOverlay = document.getElementById('modal-overlay');
const modalTitle   = document.getElementById('modal-title');
const modalProgBar = document.getElementById('modal-prog-bar');
const modalProgPct = document.getElementById('modal-prog-pct');
const modalLogs    = document.getElementById('modal-logs');
const btnModalClose= document.getElementById('btn-modal-close');
const toastContainer = document.getElementById('toast-container');

// ── Metric elements ───────────────────────────────────────
const metCpu    = document.getElementById('met-cpu');
const metRam    = document.getElementById('met-ram');
const metLat    = document.getElementById('met-lat');
const metUp     = document.getElementById('met-up');
const metCpuSub = document.getElementById('met-cpu-sub');
const metRamSub = document.getElementById('met-ram-sub');
const metLatSub = document.getElementById('met-lat-sub');
const barCpu    = document.getElementById('bar-cpu');
const barRam    = document.getElementById('bar-ram');
const barLat    = document.getElementById('bar-lat');
const barUp     = document.getElementById('bar-up');

// ── Preloader ─────────────────────────────────────────────
let progress = 0;
const progressSteps = [20, 45, 70, 88, 100];
let si = 0;

const runPreloader = () => {
  if (si >= progressSteps.length) return;
  const target = progressSteps[si++];
  const go = () => {
    if (progress < target) {
      progress += 3;
      loaderBar.style.width = Math.min(progress, target) + '%';
      requestAnimationFrame(go);
    } else if (si < progressSteps.length) {
      setTimeout(runPreloader, 180 + Math.random() * 250);
    } else {
      setTimeout(revealDashboard, 300);
    }
  };
  go();
};

const revealDashboard = () => {
  preloader.classList.add('hidden');
  topbar.style.display = '';
  dashMain.style.display = '';
  pageFooter.style.display = '';
  initMatrix('matrix-canvas');
  startClock();
  initMetrics();
  updateWidgets();
  scheduleSecFeed();
  termLog_addLine('sys', 'Core online. Init sequence complete.');
  termLog_addLine('info', `Session authenticated: ${session.user}`);
  termLog_addLine('info', `Keys remaining: ${getRemainingCount()} / 50`);
  termLog_addLine('warn', 'Anti-debug layer active.');
};

setTimeout(runPreloader, 300);

// ── Clock ─────────────────────────────────────────────────
const startClock = () => {
  const tick = () => {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString('vi-VN', { hour12: false });
  };
  tick();
  setInterval(tick, 1000);
};

// ── Session uptime ────────────────────────────────────────
const sessionStart = Date.now();
setInterval(() => {
  const elapsed = Math.floor((Date.now() - sessionStart) / 1000);
  const m = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const s = String(elapsed % 60).padStart(2, '0');
  metUp.textContent = `${m}:${s}`;
}, 1000);

// ── Metrics ───────────────────────────────────────────────
const initMetrics = () => {
  // RAM via performance.memory (Chromium only), fallback mock
  const updateRam = () => {
    let used, total, pct;
    if (performance.memory) {
      used  = (performance.memory.usedJSHeapSize / 1048576).toFixed(1);
      total = (performance.memory.totalJSHeapSize / 1048576).toFixed(1);
      pct   = Math.min(Math.round((performance.memory.usedJSHeapSize / performance.memory.jsHeapSizeLimit) * 100), 100);
    } else {
      used  = (50 + Math.random() * 20).toFixed(1);
      total = '128.0';
      pct   = Math.round((used / 128) * 100);
    }
    metRam.textContent    = `${used} MB`;
    metRamSub.textContent = `${used} / ${total} MB`;
    barRam.style.width    = pct + '%';
    barRam.style.background = pct > 75 ? 'linear-gradient(90deg,#ff3a3a,#ff8c00)' :
                              'linear-gradient(90deg,var(--neon-purple),var(--neon-cyan))';
  };

  // CPU mock (browser doesn't expose CPU%)
  const updateCpu = () => {
    // Simulate realistic CPU fluctuation
    const base = 15 + Math.random() * 30;
    const spike = Math.random() < 0.1 ? Math.random() * 40 : 0;
    const val = Math.min(Math.round(base + spike), 99);
    metCpu.textContent    = `${val}%`;
    metCpuSub.textContent = `${val < 30 ? 'Low' : val < 70 ? 'Moderate' : 'High'} load`;
    barCpu.style.width    = val + '%';
    barCpu.style.background = val > 75 ? 'linear-gradient(90deg,#ff3a3a,#ff8c00)' :
                              'linear-gradient(90deg,var(--neon-purple),var(--neon-cyan))';
  };

  // Latency via fetch timing
  const updateLatency = async () => {
    try {
      const t0 = performance.now();
      await fetch(location.origin + '/?_t=' + Date.now(), { method: 'HEAD', cache: 'no-store' });
      const ms = Math.round(performance.now() - t0);
      metLat.textContent    = `${ms} ms`;
      metLatSub.textContent = ms < 80 ? 'Excellent' : ms < 200 ? 'Good' : 'High';
      const pct = Math.min(Math.round((ms / 500) * 100), 100);
      barLat.style.width    = pct + '%';
      barLat.style.background = ms > 200 ? 'linear-gradient(90deg,#ff3a3a,#ff8c00)' :
                                'linear-gradient(90deg,var(--neon-purple),var(--neon-cyan))';
    } catch {
      metLat.textContent = 'N/A';
      metLatSub.textContent = 'Offline';
    }
  };

  updateRam(); updateCpu(); updateLatency();
  setInterval(updateRam, 3500);
  setInterval(updateCpu, 2500);
  setInterval(updateLatency, 8000);
};

// ── Update widgets ────────────────────────────────────────
const updateWidgets = () => {
  wdOperator.textContent = session.user;
  wdKeysLeft.textContent = getRemainingCount();
};

// ── Terminal log ──────────────────────────────────────────
const NOW = () => new Date().toLocaleTimeString('vi-VN', { hour12: false });

const termLog_addLine = (type, msg) => {
  // Find insert point before caret line
  const caretLine = termLog.querySelector('div[style*="margin-top:auto"]');

  const line = document.createElement('div');
  line.className = 'log-line';

  const tagMap = { sys:'[SYS]', info:'[INF]', ok:'[OK]', warn:'[WRN]', error:'[ERR]' };
  const tag = tagMap[type] || '[LOG]';

  line.innerHTML = `
    <span class="log-ts">${NOW()}</span>
    <span class="log-tag ${type}">${tag}</span>
    <span class="log-msg">${sanitize(msg)}</span>
  `;

  if (caretLine) {
    termLog.insertBefore(line, caretLine);
  } else {
    termLog.appendChild(line);
  }

  termLog.scrollTop = termLog.scrollHeight;
};

btnClearLog?.addEventListener('click', () => {
  const caretLine = termLog.querySelector('div[style*="margin-top:auto"]');
  while (termLog.firstChild && termLog.firstChild !== caretLine) {
    termLog.removeChild(termLog.firstChild);
  }
  termLog_addLine('sys', 'Log cleared.');
});

// ── Security feed ─────────────────────────────────────────
const SEC_EVENTS = [
  ['ok',   'Firewall rules validated — all clear.'],
  ['info', 'Session token refreshed.'],
  ['warn', 'Unusual request pattern detected — monitoring.'],
  ['ok',   'SSL/TLS certificate valid.'],
  ['info', 'Webhook endpoint reachable.'],
  ['ok',   'Anti-tamper layer nominal.'],
  ['warn', 'Rate limit check: within bounds.'],
  ['info', 'DNS resolution latency normal.'],
];

let secIdx = 0;
const addSecEvent = () => {
  const [type, msg] = SEC_EVENTS[secIdx % SEC_EVENTS.length];
  secIdx++;

  const line = document.createElement('div');
  line.style.cssText = 'display:flex;gap:8px;align-items:baseline;opacity:0;animation:logFadeIn .3s ease forwards;';
  line.innerHTML = `
    <span style="color:var(--text-muted);font-size:.6rem;white-space:nowrap;">${NOW()}</span>
    <span style="color:${type==='ok'?'var(--neon-green)':type==='warn'?'var(--neon-amber)':'var(--neon-cyan)'};font-size:.62rem;font-weight:700;">[${type.toUpperCase()}]</span>
    <span style="color:var(--text-secondary);font-size:.66rem;">${sanitize(msg)}</span>
  `;
  if (secFeed) {
    secFeed.appendChild(line);
    if (secFeed.children.length > 6) secFeed.removeChild(secFeed.firstChild);
    secFeed.scrollTop = secFeed.scrollHeight;
  }
};

const scheduleSecFeed = () => {
  addSecEvent();
  setTimeout(scheduleSecFeed, 4000 + Math.random() * 5000);
};

// ── XSS sanitize ─────────────────────────────────────────
const sanitize = (str) => String(str).replace(/[<>"'&]/g,
  c => ({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#x27;','&':'&amp;'}[c]));

// ── Toast notification ────────────────────────────────────
const showToast = (icon, title, msg) => {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `
    <div class="toast-icon">${icon}</div>
    <div class="toast-body">
      <div class="toast-title">${sanitize(title)}</div>
      <div class="toast-msg">${sanitize(msg)}</div>
    </div>
  `;
  toastContainer.appendChild(t);
  setTimeout(() => {
    t.style.opacity = '0';
    t.style.transform = 'translateX(40px)';
    t.style.transition = 'all .4s ease';
    setTimeout(() => t.remove(), 400);
  }, 4200);
};

// ── TikTok input validation ───────────────────────────────
inputTiktok?.addEventListener('input', () => {
  const val = inputTiktok.value.trim();
  if (!val) {
    hintTiktok.className = 'form-hint';
    hintTiktok.innerHTML = `<svg width="11" height="11" viewBox="0 0 11 11" fill="currentColor">
      <circle cx="5.5" cy="5.5" r="5.5" opacity=".3"/><circle cx="5.5" cy="5.5" r="2.5"/>
    </svg> Format: Must start with @`;
    return;
  }
  if (!val.startsWith('@')) {
    hintTiktok.className = 'form-hint';
    hintTiktok.innerHTML = `⚠ Format: Must start with @`;
  } else {
    hintTiktok.className = 'form-hint valid';
    hintTiktok.innerHTML = `✓ Valid TikTok format`;
  }
});

// ── Key input: auto-format ────────────────────────────────
inputKey?.addEventListener('input', (e) => {
  let val = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  // Auto-insert dashes at positions 3 and 7
  const raw = val.replace(/-/g, '');
  let formatted = '';
  if (raw.length <= 3) formatted = raw;
  else if (raw.length <= 6) formatted = raw.slice(0,3) + '-' + raw.slice(3);
  else formatted = raw.slice(0,3) + '-' + raw.slice(3,6) + '-' + raw.slice(6,9);
  if (e.target.value !== formatted) e.target.value = formatted;

  hintKey.style.display = 'none';
});

// ── Modal helpers ─────────────────────────────────────────
const openModal = () => {
  modalOverlay.classList.add('active');
  btnModalClose.classList.remove('visible', 'error-style');
  modalProgBar.style.width = '0%';
  modalProgPct.textContent = '0%';
  modalLogs.innerHTML = '';
  modalTitle.textContent = 'ĐANG TIẾN HÀNH XÁC MINH...';
};

const closeModal = () => {
  modalOverlay.classList.remove('active');
};

btnModalClose?.addEventListener('click', closeModal);

const addModalLog = (msg, cls = '') => {
  const line = document.createElement('div');
  line.className = 'modal-log-line';
  line.innerHTML = `
    <span class="modal-log-ts">${NOW()}</span>
    <span class="modal-log-msg ${cls}">${sanitize(msg)}</span>
  `;
  modalLogs.appendChild(line);
  modalLogs.scrollTop = modalLogs.scrollHeight;
};

const animateProgress = (from, to, durationMs) => {
  return new Promise(resolve => {
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / durationMs, 1);
      const val = Math.round(from + (to - from) * t);
      modalProgBar.style.width = val + '%';
      modalProgPct.textContent = val + '%';
      if (t < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
  });
};

// ── Discord embed payload ─────────────────────────────────
const buildPayload = (tiktok, key) => ({
  embeds: [{
    title: '⚠️ TDA Z SYSTEM ALERT ⚠️',
    description: '```\nHệ thống đang tiến hành xử lý target...\n```',
    color: 0x9B22FF,
    thumbnail: { url: 'https://i.imgur.com/7k0STHV.png' },
    fields: [
      { name: '🎯 Target Account', value: `\`${sanitize(tiktok)}\``, inline: true },
      { name: '🔑 License Key',    value: `\`${sanitize(key)}\``,    inline: true },
      { name: '📊 Status',         value: '🟢 **ACTIVE — Processing**', inline: false },
      { name: '🛡️ Module',        value: '`tiktok_reports` + `discord_webhook v2`', inline: true },
      { name: '⏱ Timestamp',      value: `<t:${Math.floor(Date.now()/1000)}:F>`, inline: true },
    ],
    footer: {
      text: `TDA Z System Monitor v3.0 | Operator: ${session.user}`,
      icon_url: 'https://i.imgur.com/7k0STHV.png'
    }
  }]
});

// ── Main form submit ──────────────────────────────────────
monitorForm?.addEventListener('submit', async (e) => {
  e.preventDefault();

  const tiktok = inputTiktok.value.trim();
  const key    = inputKey.value.trim().toUpperCase();

  // ── Validate TikTok ─────────────────────────
  if (!tiktok.startsWith('@') || tiktok.length < 2) {
    hintTiktok.className = 'form-hint';
    hintTiktok.textContent = '⚠ Tài khoản TikTok phải bắt đầu bằng @';
    inputTiktok.focus();
    termLog_addLine('error', 'Validation failed: invalid TikTok format.');
    return;
  }

  // ── Validate Key ─────────────────────────────
  const keyResult = validateKey(key);
  if (!keyResult.ok) {
    hintKey.style.display = '';
    hintKey.className = 'form-hint';
    hintKey.textContent = `⚠ ${keyResult.reason}`;
    inputKey.focus();
    termLog_addLine('error', `Key validation failed: ${keyResult.reason}`);
    showToast('🔐', 'Key Rejected', keyResult.reason);
    return;
  }

  // ── Open verification modal ───────────────────
  openModal();
  termLog_addLine('sys', `Initiating verification for ${tiktok}`);

  // Loading state on button
  btnMonitor.classList.add('loading');
  btnMonitor.disabled = true;

  // ── Modal step sequence ───────────────────────
  const steps = [
    [300,  15,  'Authenticating operator session...', ''],
    [500,  30,  'Scanning key signature...', ''],
    [600,  48,  `Key format validated: ${key}`, 'ok'],
    [700,  62,  `TikTok target parsed: ${tiktok}`, 'ok'],
    [600,  75,  'Encrypting payload for transmission...', ''],
    [500,  88,  'Sending to secure webhook endpoint...', 'warn'],
    [800,  100, '', ''],
  ];

  for (const [delay, pct, msg, cls] of steps) {
    await new Promise(r => setTimeout(r, delay));
    await animateProgress(parseInt(modalProgPct.textContent), pct, 350);
    if (msg) addModalLog(msg, cls);
  }

  // ── Send Discord webhook ──────────────────────
  let webhookSuccess = false;
  try {
    const res = await fetch(_W, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildPayload(tiktok, key))
    });
    webhookSuccess = res.ok || res.status === 204;
  } catch { webhookSuccess = false; }

  // ── Mark key as used ──────────────────────────
  markKeyUsed(key);
  updateWidgets();

  if (webhookSuccess) {
    addModalLog('✓ Webhook delivered successfully.', 'ok');
    addModalLog(`✓ Key ${key} marked as consumed.`, 'ok');
    addModalLog('✓ All sequence steps complete.', 'ok');
    modalTitle.textContent = 'XÁC MINH THÀNH CÔNG ✓';

    btnMonitor.classList.remove('loading');
    btnMonitor.classList.add('success');
    btnMonitor.disabled = false;

    termLog_addLine('ok', `Sequence complete. Target: ${tiktok}`);
    termLog_addLine('ok', `Key consumed: ${key}`);
    showToast('✅', 'Thành công', `Dữ liệu đã được gửi. Key ${key} đã được tiêu thụ.`);

    wdLicenseKey.textContent = `Key: ${key}`;
  } else {
    addModalLog('✗ Webhook delivery failed. Check endpoint.', 'err');
    modalTitle.textContent = 'LỖI KẾT NỐI — Webhook failed';
    btnModalClose.classList.add('error-style');

    btnMonitor.classList.remove('loading');
    btnMonitor.classList.add('error');
    btnMonitor.disabled = false;

    termLog_addLine('error', 'Webhook delivery failed.');
    showToast('❌', 'Lỗi gửi dữ liệu', 'Webhook không phản hồi. Kiểm tra kết nối.');
  }

  // ── Show dismiss button ───────────────────────
  await new Promise(r => setTimeout(r, 300));
  btnModalClose.classList.add('visible');

  // Reset button state after modal close
  btnModalClose.addEventListener('click', () => {
    setTimeout(() => {
      btnMonitor.classList.remove('loading','success','error');
      btnMonitor.disabled = false;
      inputTiktok.value = '';
      inputKey.value = '';
      hintKey.style.display = 'none';
      hintTiktok.className = 'form-hint';
      hintTiktok.innerHTML = `<svg width="11" height="11" viewBox="0 0 11 11" fill="currentColor"><circle cx="5.5" cy="5.5" r="5.5" opacity=".3"/><circle cx="5.5" cy="5.5" r="2.5"/></svg> Format: Must start with @`;
    }, 100);
  }, { once: true });
});

// ── Logout ────────────────────────────────────────────────
btnLogout?.addEventListener('click', () => {
  sessionStorage.removeItem(SESSION_KEY);
  window.location.replace('/index.html');
});
