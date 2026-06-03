// ═══════════════════════════════════════════════════════════
//  TDA Z — ANTI-DEBUG MODULE
//  Blocks F12, Ctrl+Shift+I/J/C/U, right-click,
//  detects devtools via timing + dimension heuristics.
// ═══════════════════════════════════════════════════════════

const _WARP = () => {
  // ── 1. Block keyboard shortcuts ───────────────────────
  document.addEventListener('keydown', (e) => {
    const ctrl  = e.ctrlKey || e.metaKey;
    const shift = e.shiftKey;

    const blocked =
      e.key === 'F12' ||
      (ctrl && shift && ['I','J','C','K'].includes(e.key.toUpperCase())) ||
      (ctrl && e.key.toUpperCase() === 'U') ||
      (ctrl && e.key.toUpperCase() === 'S') ||
      e.key === 'F5' && ctrl;

    if (blocked) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return false;
    }
  }, true);

  // ── 2. Block right-click ──────────────────────────────
  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    return false;
  });

  // ── 3. Block select-all ───────────────────────────────
  document.addEventListener('selectstart', (e) => {
    if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
      e.preventDefault();
    }
  });

  // ── 4. Debugger trap via timing ───────────────────────
  let _devtoolsOpen = false;
  const _checkDebugger = () => {
    const start = performance.now();
    // eslint-disable-next-line no-debugger
    debugger;
    const delta = performance.now() - start;
    if (delta > 80 && !_devtoolsOpen) {
      _devtoolsOpen = true;
      _onDetect();
    }
    if (delta <= 80) _devtoolsOpen = false;
  };

  // ── 5. Dimension heuristic ────────────────────────────
  const _checkSize = () => {
    const threshold = 160;
    const widthDiff  = window.outerWidth  - window.innerWidth;
    const heightDiff = window.outerHeight - window.innerHeight;
    if ((widthDiff > threshold || heightDiff > threshold) && !_devtoolsOpen) {
      _devtoolsOpen = true;
      _onDetect();
    }
  };

  // ── 6. Console log poison ─────────────────────────────
  const _hookConsole = () => {
    const _empty = () => {};
    ['log','warn','error','info','debug','table','dir'].forEach(m => {
      try { console[m] = _empty; } catch (_) {}
    });
  };

  // ── 7. On detection action ────────────────────────────
  const _onDetect = () => {
    // Clear the page body
    try {
      document.body.innerHTML = `
        <div style="
          position:fixed;inset:0;background:#050710;display:flex;
          flex-direction:column;align-items:center;justify-content:center;gap:20px;
          font-family:'Courier New',monospace;
        ">
          <div style="color:#ff3a3a;font-size:2rem;font-weight:900;letter-spacing:.12em;
            text-shadow:0 0 20px #ff3a3a80;">
            ⚠ ACCESS DENIED
          </div>
          <div style="color:rgba(255,100,100,.7);font-size:.8rem;letter-spacing:.15em;max-width:320px;text-align:center;">
            DevTools detected. Session terminated for security compliance.
          </div>
          <div style="color:rgba(180,100,255,.5);font-size:.65rem;letter-spacing:.2em;margin-top:8px;">
            TDA Z SECURITY CORE
          </div>
        </div>`;
      sessionStorage.clear();
      localStorage.removeItem('tdaz_session_v3');
    } catch (_) {}
  };

  // ── 8. Intervals ──────────────────────────────────────
  setInterval(_checkDebugger, 1200);
  setInterval(_checkSize, 800);
  _hookConsole();
};

// Self-invoke immediately
_WARP();

export default _WARP;
