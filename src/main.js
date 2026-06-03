import './style.css';
import { initMatrixRain, stopMatrixRain } from './matrix';
import { playClickSound, playSuccessSound, playErrorSound } from './audio';
import { initAntiDebug } from './antidebug';
import { isValidKey, predefinedKeys } from './keys';

// Global configurations
const SESSION_LIFETIME_MS = 60 * 60 * 1000; // 1 hour
let isMuted = false;

// Helper functions for key usage state persistence
function getUsedKeys() {
  const keysStr = localStorage.getItem("tdaz_used_keys");
  if (!keysStr) return [];
  try {
    return JSON.parse(keysStr);
  } catch (e) {
    return [];
  }
}

function markKeyAsUsed(key) {
  const formattedKey = key.trim().toUpperCase();
  const used = getUsedKeys();
  if (!used.includes(formattedKey)) {
    used.push(formattedKey);
    localStorage.setItem("tdaz_used_keys", JSON.stringify(used));
  }
}

// DOM Elements
const loader = document.getElementById("loader");
const authSection = document.getElementById("auth-section");
const dashboardSection = document.getElementById("dashboard-section");
const loginForm = document.getElementById("login-form");
const loginBtn = document.getElementById("login-btn");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const authErrorMsg = document.getElementById("auth-error-msg");

const logoutBtn = document.getElementById("logout-btn");
const soundToggle = document.getElementById("sound-toggle");
const validatorForm = document.getElementById("validator-form");
const tiktokAccInput = document.getElementById("tiktok-acc");
const licenseKeyInput = document.getElementById("license-key");
const verifyStatus = document.getElementById("verify-status");
const terminal = document.getElementById("terminal");

// Stats metric DOM elements
const metricCpu = document.getElementById("metric-cpu");
const metricRam = document.getElementById("metric-ram");
const chartCpu = document.getElementById("chart-cpu");
const chartRam = document.getElementById("chart-ram");

// Initialize application
document.addEventListener("DOMContentLoaded", () => {
  // Start Matrix rain canvas animation
  initMatrixRain("matrix-canvas");

  // Start Security Anti-debugging protection
  initAntiDebug();

  // Mock loader progression
  setTimeout(() => {
    if (loader) {
      loader.style.opacity = "0";
      setTimeout(() => {
        loader.style.display = "none";
      }, 500);
    }
  }, 1200);

  // Check auth session
  checkAuthSession();

  // Add haptic click sounds to buttons only (not focus, to avoid AudioContext autoplay policy violations)
  document.querySelectorAll("button").forEach(el => {
    el.addEventListener("click", triggerInteractionSound);
  });

  // Sound toggle button config
  if (soundToggle) {
    soundToggle.addEventListener("click", () => {
      isMuted = !isMuted;
      soundToggle.textContent = isMuted ? "SOUNDS OFF" : "SOUNDS ON";
      soundToggle.classList.toggle("muted", isMuted);
    });
  }

  // Start System Metrics update loops
  startMetricsLoop();

  // Render License Key Registry Database
  renderRegistryKeys();

  // Registry Search logic
  const regSearch = document.getElementById("registry-search");
  if (regSearch) {
    regSearch.addEventListener("input", (e) => {
      const activeFilterBtn = document.querySelector(".registry-filters .filter-btn.active");
      const activeFilter = activeFilterBtn ? activeFilterBtn.getAttribute("data-filter") : "all";
      renderRegistryKeys(activeFilter, e.target.value);
    });
  }

  // Registry Filter buttons logic
  document.querySelectorAll(".registry-filters .filter-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      document.querySelectorAll(".registry-filters .filter-btn").forEach(b => b.classList.remove("active"));
      e.target.classList.add("active");
      const filter = e.target.getAttribute("data-filter");
      const query = regSearch ? regSearch.value : "";
      if (!isMuted) playClickSound();
      renderRegistryKeys(filter, query);
    });
  });

  // Terminal command input listener
  const cmdInput = document.getElementById("terminal-cmd-input");
  if (cmdInput) {
    cmdInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const cmdText = cmdInput.value.trim();
        cmdInput.value = "";
        if (cmdText) {
          handleTerminalCommand(cmdText);
        }
      }
    });
  }

  // Decrypt Key Registry database logic
  const decryptPassInput = document.getElementById("registry-decrypt-pass");
  const decryptBtn = document.getElementById("registry-decrypt-btn");
  const decryptError = document.getElementById("registry-decrypt-error");
  const lockedView = document.getElementById("registry-locked-view");
  const unlockedView = document.getElementById("registry-unlocked-view");
  const regBadge = document.getElementById("registry-badge");

  const handleDecrypt = () => {
    const password = decryptPassInput.value;
    if (password === "ducanhdz") {
      lockedView.style.display = "none";
      unlockedView.style.display = "block";
      if (regBadge) regBadge.textContent = "UNLOCKED";
      if (!isMuted) playSuccessSound();
      addTerminalLog("[SYS] Key registry decrypted successfully. Database online.", "success");
      decryptPassInput.value = "";
      decryptError.textContent = "";
    } else {
      decryptError.textContent = "Sai mật khẩu giải mã!";
      if (!isMuted) playErrorSound();
      addTerminalLog("[SEC] Decryption failure: Invalid authorization code.", "warn");
    }
  };

  if (decryptBtn) {
    decryptBtn.addEventListener("click", handleDecrypt);
  }
  if (decryptPassInput) {
    decryptPassInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        handleDecrypt();
      }
    });
  }
});

// Event Listeners
if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    handleLogin();
  });
}

if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.removeItem("tdaz_session_exp");
    localStorage.removeItem("tdaz_session_user");
    showAuth();
    addTerminalLog("[SYS] User logout completed.", "warn");
  });
}

if (validatorForm) {
  validatorForm.addEventListener("submit", (e) => {
    e.preventDefault();
    handleVerification();
  });
}

/**
 * Trigger interaction beep sound
 */
function triggerInteractionSound() {
  if (!isMuted) {
    playClickSound();
  }
}

/**
 * Check existing authentication session
 */
function checkAuthSession() {
  const exp = localStorage.getItem("tdaz_session_exp");
  const user = localStorage.getItem("tdaz_session_user");
  const now = Date.now();

  if (exp && user && parseInt(exp) > now) {
    showDashboard(user);
    addTerminalLog(`[SYS] Active authenticated session found for ${user}`, "info");
  } else {
    showAuth();
  }
}

/**
 * Handle user Login checks
 */
function handleLogin() {
  const user = sanitizeInput(usernameInput.value.trim());
  const pass = sanitizeInput(passwordInput.value);

  if (!user || !pass) {
    showAuthError("Please fill out all identification fields.");
    if (!isMuted) playErrorSound();
    return;
  }

  // Authentication check: Tester / adminz111@
  if (user === "Tester" && pass === "adminz111@") {
    // Generate localStorage session with 1 hour duration
    const expirationTime = Date.now() + SESSION_LIFETIME_MS;
    localStorage.setItem("tdaz_session_exp", expirationTime.toString());
    localStorage.setItem("tdaz_session_user", user);

    showDashboard(user);
    if (!isMuted) playSuccessSound();
    addTerminalLog(`[SYS] Login success. Authorized session for: ${user}`, "success");
  } else {
    showAuthError("Access Denied: Invalid Security Credentials.");
    if (!isMuted) playErrorSound();
    addTerminalLog(`[SEC] Invalid login attempt for user: ${user}`, "warn");
  }
}

/**
 * Render validation inputs check
 */
function handleVerification() {
  verifyStatus.style.display = "none";
  verifyStatus.className = "validator-status";
  verifyStatus.textContent = "";

  const tiktokAcc = sanitizeInput(tiktokAccInput.value.trim());
  const licenseKey = sanitizeInput(licenseKeyInput.value.trim());
  const formattedKey = licenseKey.toUpperCase();

  if (!tiktokAcc || !licenseKey) {
    showVerifyStatus("error", "Lỗi: Cần điền đầy đủ cả tài khoản TikTok và License Key.");
    if (!isMuted) playErrorSound();
    return;
  }

  // Regex validation: TikTok accounts must start with @ and have valid chars
  const tiktokRegex = /^@[a-zA-Z0-9_\.]{2,30}$/;
  if (!tiktokRegex.test(tiktokAcc)) {
    showVerifyStatus("error", "Lỗi định dạng: Tài khoản TikTok phải bắt đầu bằng chữ @.");
    if (!isMuted) playErrorSound();
    addTerminalLog(`[SEC] TikTok syntax validation error for ${tiktokAcc}`, "warn");
    return;
  }

  // Modal overlay elements
  const overlay = document.getElementById("verification-overlay");
  const progressFill = document.getElementById("verify-progress-fill");
  const percentageText = document.getElementById("verify-percentage");
  const logsBox = document.getElementById("verify-step-logs");
  const footer = document.getElementById("verify-modal-footer");
  const closeBtn = document.getElementById("close-modal-btn");

  if (!overlay || !progressFill || !percentageText || !logsBox || !footer || !closeBtn) {
    console.warn("Modal elements missing");
    return;
  }

  // Setup overlay
  overlay.style.display = "flex";
  progressFill.style.width = "0%";
  percentageText.textContent = "0%";
  logsBox.innerHTML = "";
  footer.style.display = "none";

  // Disable verify button
  const verifyBtn = document.getElementById("verify-btn");
  if (verifyBtn) verifyBtn.disabled = true;

  // Phase animations
  const steps = [
    {
      pct: 20,
      delay: 0,
      log: "🚀 Khởi tạo kênh bảo mật và kết nối đến registry của TDA Z...",
      type: "pending"
    },
    {
      pct: 45,
      delay: 500,
      log: `🔍 Đang phân tích tài khoản đích: ${tiktokAcc}`,
      type: "info"
    },
    {
      pct: 70,
      delay: 1000,
      log: `🔐 Đang kiểm tra chữ ký License Key: ${formattedKey}...`,
      type: "info"
    },
    {
      pct: 88,
      delay: 1500,
      log: "🛡️ Đang kiểm tra trùng lặp khóa từ cơ sở dữ liệu cục bộ...",
      type: "pending"
    }
  ];

  steps.forEach(step => {
    setTimeout(() => {
      progressFill.style.width = `${step.pct}%`;
      percentageText.textContent = `${step.pct}%`;
      appendVerifyLog(step.log, step.type);
      if (!isMuted) playClickSound();
    }, step.delay);
  });

  // Final Validation Phase (after 2100ms)
  setTimeout(() => {
    progressFill.style.width = "100%";
    percentageText.textContent = "100%";

    const usedKeys = getUsedKeys();
    const isValid = isValidKey(formattedKey);
    const isAlreadyUsed = usedKeys.includes(formattedKey);

    // Remove any old event listeners by cloning button
    const newCloseBtn = closeBtn.cloneNode(true);
    closeBtn.parentNode.replaceChild(newCloseBtn, closeBtn);

    if (isValid && !isAlreadyUsed) {
      // Success case
      appendVerifyLog("✅ Xác thực thành công! License Key hợp lệ.", "success");
      appendVerifyLog("🌐 Đang truyền gói tin bảo mật đến Discord webhook...", "info");
      
      if (!isMuted) playSuccessSound();

      // Mark key as used
      markKeyAsUsed(formattedKey);
      renderRegistryKeys(); // re-render the list

      // Configure Success Dismiss Button
      newCloseBtn.className = "btn-modal-dismiss success";
      newCloseBtn.innerHTML = `<span class="btn-icon">✓</span> <span class="btn-text">XÁC NHẬN</span>`;
      
      newCloseBtn.addEventListener("click", () => {
        overlay.style.display = "none";
        if (verifyBtn) verifyBtn.disabled = false;
        showVerifyStatus("success", "Key Accepted. System sequence validated successfully.");
        addTerminalLog(`[SYS] Validated license key ${formattedKey} for ${tiktokAcc}`, "success");
        
        // Trigger Webhook
        sendDiscordEmbedLogs(tiktokAcc, formattedKey);
      });

    } else {
      // Failure case
      if (isAlreadyUsed) {
        appendVerifyLog("❌ Xác thực thất bại: Key này đã được sử dụng trước đó!", "error");
      } else {
        appendVerifyLog("❌ Xác thực thất bại: License Key không hợp lệ hoặc đã bị thu hồi!", "error");
      }
      
      if (!isMuted) playErrorSound();

      // Configure Failure Dismiss Button
      newCloseBtn.className = "btn-modal-dismiss failure";
      newCloseBtn.innerHTML = `<span class="btn-icon">✗</span> <span class="btn-text">ĐÓNG</span>`;
      
      newCloseBtn.addEventListener("click", () => {
        overlay.style.display = "none";
        if (verifyBtn) verifyBtn.disabled = false;
        if (isAlreadyUsed) {
          showVerifyStatus("error", "Validation Failed: Key has already been used.");
          addTerminalLog(`[SEC] Key reuse blocked: ${formattedKey} by ${tiktokAcc}`, "warn");
        } else {
          showVerifyStatus("error", "Validation Failed: Invalid or revoked license key.");
          addTerminalLog(`[SEC] Invalid key validation attempt: ${formattedKey}`, "warn");
        }
      });
    }

    // Show closing footer
    footer.style.display = "flex";

  }, 2100);
}

/**
 * Transmit Logs to Discord Webhook via modern Fetch Request
 */
function sendDiscordEmbedLogs(tiktokUser, keyUsed) {
  // Grab webhook URL from Vite environment configuration
  const webhookUrl = import.meta.env.VITE_DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    addTerminalLog("[SYS] Discord webhook URL not configured.", "warn");
    return;
  }

  const timestamp = new Date().toISOString();
  
  // Discord JSON Embed payload
  const payload = {
    embeds: [
      {
        title: "🛡️ TDA Z System Verification Log",
        color: 12210922, // Neon Purple hex equivalent
        thumbnail: {
          url: "https://icons.iconarchive.com/icons/custom-icon-design/pretty-office-10/128/Shield-icon.png"
        },
        fields: [
          {
            name: "Authorized Operator",
            value: `\`${localStorage.getItem("tdaz_session_user") || "Unknown"}\``,
            inline: true
          },
          {
            name: "Validated Target Account",
            value: `\`${tiktokUser}\``,
            inline: true
          },
          {
            name: "Validated License Key",
            value: `\`${keyUsed}\``,
            inline: false
          },
          {
            name: "Execution Stamp",
            value: timestamp,
            inline: false
          }
        ],
        footer: {
          text: "⚡ TDA Z Secure Sentinel Console",
          icon_url: "https://icons.iconarchive.com/icons/google/noto-emoji-symbols/128/32223-key-icon.png"
        }
      }
    ]
  };

  fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  })
  .then(res => {
    if (res.ok) {
      addTerminalLog("[SYS] Sent payload to Discord monitoring channel.", "info");
    } else {
      addTerminalLog("[SYS] Webhook error response received.", "warn");
    }
  })
  .catch(err => {
    addTerminalLog(`[ERR] Webhook payload transmission failed: ${err.message}`, "warn");
  });
}

/**
 * Add a dynamic simulation log into the console simulator window
 */
function addTerminalLog(message, type = "info") {
  if (!terminal) return;

  const line = document.createElement("div");
  line.className = "terminal-line";

  const tagSpan = document.createElement("span");
  if (type === "warn") {
    tagSpan.className = "warn-tag";
    tagSpan.textContent = "[SEC] ";
  } else if (type === "success") {
    tagSpan.className = "success-tag";
    tagSpan.textContent = "[OK] ";
  } else {
    tagSpan.className = "sys-tag";
    tagSpan.textContent = "[SYS] ";
  }

  const contentSpan = document.createElement("span");
  if (type === "info") contentSpan.className = "info-tag";
  // Use textContent (safe, no XSS) — no need to HTML-encode for DOM text nodes
  contentSpan.textContent = message;

  line.appendChild(tagSpan);
  line.appendChild(contentSpan);

  // Insert before caret element
  const caret = terminal.querySelector(".terminal-caret");
  if (caret) {
    terminal.insertBefore(line, caret);
  } else {
    terminal.appendChild(line);
  }

  // Scroll to bottom
  terminal.scrollTop = terminal.scrollHeight;
}

/**
 * Simulated hardware metric updates loop
 */
function startMetricsLoop() {
  // Initial ping and speed checks
  pingLatency();
  updateNetworkStats();

  setInterval(() => {
    if (dashboardSection && dashboardSection.classList.contains("active")) {
      // CPU Core + load estimation
      const cores = navigator.hardwareConcurrency || 4;
      const cpu = Math.floor(Math.random() * 25) + 5; // 5% to 30% event loop load
      if (metricCpu && chartCpu) {
        metricCpu.textContent = `${cpu}%`;
        chartCpu.style.width = `${cpu}%`;
      }
      const trendCpu = document.getElementById("trend-cpu");
      if (trendCpu) {
        trendCpu.textContent = `${cores} Cores Detected`;
      }

      // RAM Heap usage or capacity estimation
      if (metricRam && chartRam) {
        if (window.performance && performance.memory) {
          const usedMem = (performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1);
          const limitMem = (performance.memory.jsHeapLimit / (1024 * 1024)).toFixed(0);
          metricRam.textContent = `${usedMem}MB`;
          chartRam.style.width = `${Math.round((performance.memory.usedJSHeapSize / performance.memory.jsHeapLimit) * 100)}%`;
          const trendRam = document.getElementById("trend-ram");
          if (trendRam) {
            trendRam.textContent = `JS Heap Limit: ${limitMem}MB`;
          }
        } else {
          const simulatedUsage = Math.floor(Math.random() * 15) + 35; // 35% to 50%
          metricRam.textContent = `${simulatedUsage}%`;
          chartRam.style.width = `${simulatedUsage}%`;
          const devMem = navigator.deviceMemory || 8;
          const trendRam = document.getElementById("trend-ram");
          if (trendRam) {
            trendRam.textContent = `Device Memory: ~${devMem}GB`;
          }
        }
      }

      // Storage quota estimation
      if (navigator.storage && navigator.storage.estimate) {
        navigator.storage.estimate().then(estimate => {
          const usedMB = (estimate.usage / (1024 * 1024)).toFixed(1);
          const pct = ((estimate.usage / estimate.quota) * 100).toFixed(3);
          const metricDisk = document.getElementById("metric-disk");
          if (metricDisk) {
            metricDisk.textContent = `${usedMB}MB`;
          }
          const chartDisk = document.getElementById("chart-disk");
          if (chartDisk) {
            chartDisk.style.width = `${Math.max(1, parseFloat(pct) * 100)}%`;
          }
        });
      }

      // Ping latency & Network Speed
      pingLatency();
      updateNetworkStats();

      // Add routine check updates in log occasionally
      if (Math.random() > 0.9) {
        addTerminalLog("System telemetry packet transmitted to live registry.", "info");
      }
    }
  }, 5000);
}

// Helper views triggers
function showDashboard(username) {
  authSection.style.display = "none";
  dashboardSection.style.display = "grid";
  setTimeout(() => {
    dashboardSection.classList.add("active");
  }, 100);

  const displayEl = document.getElementById("user-display");
  if (displayEl) {
    displayEl.textContent = `OPERATOR: ${username}`;
  }
}

function showAuth() {
  dashboardSection.style.display = "none";
  dashboardSection.classList.remove("active");
  authSection.style.display = "flex";
  authErrorMsg.textContent = "";
}

function showAuthError(msg) {
  if (authErrorMsg) {
    authErrorMsg.textContent = `[!] ${msg}`;
  }
}

function showVerifyStatus(type, msg) {
  if (verifyStatus) {
    verifyStatus.style.display = "block";
    verifyStatus.className = `validator-status ${type}`;
    verifyStatus.textContent = msg;
  }
}

/**
 * XSS prevention - Escapes HTML markup from raw input strings.
 * Used ONLY when inserting user content via innerHTML.
 * Note: Do NOT escape '/' — it is not an XSS vector in text contexts.
 * @param {string} rawString
 * @returns {string} HTML-safe string
 */
function sanitizeInput(rawString) {
  if (!rawString) return "";
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#x27;"
  };
  return rawString.replace(/[&<>"']/g, (s) => map[s]);
}

// Net Latency Ping helper
function pingLatency() {
  const startTime = Date.now();
  fetch(window.location.href, { method: "HEAD", cache: "no-cache" })
    .then(() => {
      const latency = Date.now() - startTime;
      const metricNet = document.getElementById("metric-net");
      if (metricNet) {
        metricNet.textContent = `${latency}ms`;
      }
      const chartNet = document.getElementById("chart-net");
      if (chartNet) {
        chartNet.style.width = `${Math.min(100, (latency / 200) * 100)}%`;
      }
      const trendNet = document.getElementById("trend-net");
      if (trendNet) {
        trendNet.textContent = latency < 45 ? "Low Ping (Stable)" : latency < 120 ? "Average Ping" : "High Ping Latency";
      }
    })
    .catch(() => {
      const metricNet = document.getElementById("metric-net");
      if (metricNet) {
        metricNet.textContent = "ERR";
      }
    });
}

// Network Stats Update helper
function updateNetworkStats() {
  const upEl = document.getElementById("net-up");
  const downEl = document.getElementById("net-down");
  const sessionsEl = document.getElementById("net-sessions");

  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (conn) {
    const downlink = conn.downlink || 10;
    if (downEl) downEl.textContent = `${downlink} Mbps`;
    if (upEl) upEl.textContent = `${(downlink * 0.35).toFixed(1)} Mbps`;
  } else {
    const simDown = (Math.random() * 20 + 50).toFixed(1);
    if (downEl) downEl.textContent = `${simDown} Mbps`;
    if (upEl) upEl.textContent = `${(simDown * 0.35).toFixed(1)} Mbps`;
  }

  if (sessionsEl) {
    sessionsEl.textContent = Math.floor(Math.random() * 3) + 2; // 2-4 active sessions
  }
}

// Render License Keys table in left column registry
function renderRegistryKeys(filter = "all", searchQuery = "") {
  const grid = document.getElementById("registry-grid");
  if (!grid) return;
  grid.innerHTML = "";

  const usedKeys = getUsedKeys();
  const query = searchQuery.trim().toUpperCase();

  predefinedKeys.forEach(key => {
    const formattedKey = key.toUpperCase();
    const isUsed = usedKeys.includes(formattedKey);

    // Apply search filter
    if (query && !formattedKey.includes(query)) return;

    // Apply status filter
    if (filter === "ready" && isUsed) return;
    if (filter === "used" && !isUsed) return;

    const item = document.createElement("div");
    item.className = `registry-key-item ${isUsed ? 'used' : 'ready'}`;
    item.setAttribute("data-key", formattedKey);
    item.innerHTML = `
      <span>${formattedKey}</span>
      <span class="key-status-dot"></span>
    `;

    // Click to autofill and copy key
    item.addEventListener("click", () => {
      if (!isMuted) playClickSound();
      
      if (licenseKeyInput) {
        licenseKeyInput.value = formattedKey;
        licenseKeyInput.focus();
      }

      navigator.clipboard.writeText(formattedKey).then(() => {
        addTerminalLog(`[SYS] Copied key ${formattedKey} to clipboard.`, "info");
      }).catch(err => {
        console.debug("Clipboard copy failed:", err);
      });
    });

    grid.appendChild(item);
  });

  if (grid.children.length === 0) {
    grid.innerHTML = `<div class="info-tag" style="grid-column: 1/-1; text-align: center; padding: 20px; opacity: 0.5;">No keys match search criteria.</div>`;
  }
}

// Terminal shell parser and parser log output
function handleTerminalCommand(cmdText) {
  // Add echo log
  addTerminalLog(`> ${cmdText}`, "info");

  const args = cmdText.trim().split(" ");
  const baseCmd = args[0].toLowerCase();

  switch (baseCmd) {
    case "/help":
      addTerminalLog("[SYS] --- TRỢ GIÚP HỆ THỐNG ---", "info");
      addTerminalLog("/help - Hiển thị menu trợ giúp lệnh.", "info");
      addTerminalLog("/status - Xem chi tiết cấu hình và trạng thái thực tế.", "info");
      addTerminalLog("/keys - Hiển thị thống kê license key của hệ thống.", "info");
      addTerminalLog("/ping - Đo độ trễ phản hồi máy chủ thực tế.", "info");
      addTerminalLog("/sound - Bật hoặc tắt âm thanh SFX.", "info");
      addTerminalLog("/clear - Xóa sạch nhật ký màn hình console.", "info");
      addTerminalLog("/credits - Thông tin nhà phát triển phần mềm.", "info");
      break;
    case "/status":
      addTerminalLog("[SYS] --- TRẠNG THÁI HỆ THỐNG THỰC TẾ ---", "info");
      const cores = navigator.hardwareConcurrency || 4;
      addTerminalLog(`[SYS] CPU Cores: ${cores} logical threads`, "info");
      
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (conn) {
        addTerminalLog(`[SYS] Connection speed: ${conn.downlink || 'unknown'} Mbps (Type: ${conn.effectiveType || 'N/A'})`, "info");
      }
      
      if (window.performance && performance.memory) {
        const usedMem = (performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1);
        const limitMem = (performance.memory.jsHeapLimit / (1024 * 1024)).toFixed(0);
        addTerminalLog(`[SYS] Browser Memory Usage: ${usedMem}MB / ${limitMem}MB`, "info");
      } else {
        const devMem = navigator.deviceMemory || 8;
        addTerminalLog(`[SYS] System RAM Capacity: ~${devMem}GB`, "info");
      }
      
      if (navigator.storage && navigator.storage.estimate) {
        navigator.storage.estimate().then(estimate => {
          const usedMB = (estimate.usage / (1024 * 1024)).toFixed(1);
          const limitGB = (estimate.quota / (1024 * 1024 * 1024)).toFixed(1);
          addTerminalLog(`[SYS] Local Storage Usage: ${usedMB}MB / ${limitGB}GB Quota`, "info");
        });
      }
      addTerminalLog(`[SYS] Active Operator Session: ${localStorage.getItem("tdaz_session_user") || "Guest"}`, "info");
      break;
    case "/keys":
      const usedKeys = getUsedKeys();
      const totalKeys = predefinedKeys.length;
      const totalUsed = usedKeys.length;
      const totalReady = totalKeys - totalUsed;
      addTerminalLog("[SYS] --- THỐNG KÊ LICENSE KEY ---", "info");
      addTerminalLog(`[SYS] Tổng số key hệ thống: ${totalKeys}`, "info");
      addTerminalLog(`[SYS] Sẵn sàng sử dụng: ${totalReady} key`, "success");
      addTerminalLog(`[SYS] Đã sử dụng (Khóa): ${totalUsed} key`, "warn");
      break;
    case "/ping":
      addTerminalLog("[SYS] Đang ping đến máy chủ...", "info");
      const start = Date.now();
      fetch(window.location.href, { method: "HEAD", cache: "no-cache" })
        .then(() => {
          const delay = Date.now() - start;
          addTerminalLog(`[SYS] Phản hồi từ máy chủ: ${delay}ms`, "success");
        })
        .catch(err => {
          addTerminalLog(`[SYS] Ping thất bại: ${err.message}`, "warn");
        });
      break;
    case "/sound":
      isMuted = !isMuted;
      const soundBtn = document.getElementById("sound-toggle");
      if (soundBtn) {
        soundBtn.textContent = isMuted ? "SOUNDS OFF" : "SOUNDS ON";
        soundBtn.classList.toggle("muted", isMuted);
      }
      addTerminalLog(`[SYS] Trạng thái âm thanh SFX: ${isMuted ? "TẮT" : "BẬT"}`, "info");
      break;
    case "/clear":
      const lines = terminal.querySelectorAll(".terminal-line");
      lines.forEach(l => l.remove());
      addTerminalLog("[SYS] Terminal cleared.", "info");
      break;
    case "/credits":
      addTerminalLog("[SYS] ==================================", "info");
      addTerminalLog("[SYS] SYSTEM DESIGNED & CODED BY DUC ANH", "success");
      addTerminalLog("[SYS] Giao diện điều khiển TDA Z Panel v2.0", "info");
      addTerminalLog("[SYS] ==================================", "info");
      break;
    default:
      addTerminalLog(`[ERR] Lệnh không hợp lệ: "${baseCmd}". Nhập /help để xem danh sách lệnh.`, "warn");
  }
}

// Step validation progress logs
function appendVerifyLog(msg, type = "info") {
  const logsBox = document.getElementById("verify-step-logs");
  if (!logsBox) return;
  const line = document.createElement("div");
  line.className = `verify-log-line ${type}`;
  line.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
  logsBox.appendChild(line);
  logsBox.scrollTop = logsBox.scrollHeight;
}
