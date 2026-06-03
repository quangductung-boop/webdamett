// ═══════════════════════════════════════════════════════════
//  TDA Z — LOGIN PAGE MODULE
// ═══════════════════════════════════════════════════════════
import './antidebug.js';
import { initParticles } from './matrix.js';

// ── Credentials ───────────────────────────────────────────
const _C = { u: btoa('Tester'), p: btoa('adminz111@') };

const SESSION_KEY = 'tdaz_session_v3';

// ── DOM refs ──────────────────────────────────────────────
const preloader   = document.getElementById('preloader');
const loaderBar   = document.getElementById('preloader-bar');
const loginCard   = document.getElementById('login-card');
const form        = document.getElementById('login-form');
const inputU      = document.getElementById('input-username');
const inputP      = document.getElementById('input-password');
const errorBox    = document.getElementById('login-error');
const errorMsg    = document.getElementById('login-error-msg');
const btnLogin    = document.getElementById('btn-login');
const btnTogglePw = document.getElementById('btn-toggle-pw');
const eyeShow     = document.getElementById('pw-eye-show');
const eyeHide     = document.getElementById('pw-eye-hide');

// ── Preloader ─────────────────────────────────────────────
let progress = 0;
const steps  = [15, 38, 65, 82, 100];
let si = 0;

const tick = () => {
  if (si >= steps.length) return;
  const target = steps[si++];
  const animate = () => {
    if (progress < target) {
      progress += 2;
      loaderBar.style.width = progress + '%';
      requestAnimationFrame(animate);
    } else if (si < steps.length) {
      setTimeout(tick, 200 + Math.random() * 300);
    } else {
      // Done — reveal login
      setTimeout(() => {
        preloader.classList.add('hidden');
        loginCard.style.display = 'block';
        initParticles('particle-canvas');
      }, 350);
    }
  };
  animate();
};

setTimeout(tick, 400);

// ── Toggle password visibility ────────────────────────────
btnTogglePw?.addEventListener('click', () => {
  const isPass = inputP.type === 'password';
  inputP.type = isPass ? 'text' : 'password';
  eyeShow.style.display = isPass ? 'none' : '';
  eyeHide.style.display = isPass ? '' : 'none';
});

// ── Sanitize input (XSS prevention) ──────────────────────
const sanitize = (str) =>
  str.replace(/[<>"'&]/g, c => ({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#x27;','&':'&amp;'}[c]));

// ── Show / hide error ─────────────────────────────────────
const showError = (msg) => {
  errorMsg.textContent = msg;
  errorBox.classList.add('visible');
  inputU.classList.add('input-error');
  inputP.classList.add('input-error');
  // Shake animation
  [inputU, inputP].forEach(el => {
    el.animate([
      {transform:'translateX(-5px)'},{transform:'translateX(5px)'},
      {transform:'translateX(-4px)'},{transform:'translateX(4px)'},
      {transform:'translateX(0)'}
    ], { duration: 320, easing: 'ease-out' });
  });
};

const clearError = () => {
  errorBox.classList.remove('visible');
  inputU.classList.remove('input-error');
  inputP.classList.remove('input-error');
};

[inputU, inputP].forEach(el => el.addEventListener('input', clearError));

// ── Form submit ───────────────────────────────────────────
form?.addEventListener('submit', async (e) => {
  e.preventDefault();

  const user = sanitize(inputU.value.trim());
  const pass = sanitize(inputP.value);

  if (!user || !pass) {
    showError('Vui lòng điền đầy đủ thông tin.');
    return;
  }

  // Loading state
  btnLogin.classList.add('loading');
  btnLogin.disabled = true;

  // Simulate auth delay (min 900ms for realism)
  await new Promise(r => setTimeout(r, 900 + Math.random() * 400));

  const validU = atob(_C.u);
  const validP = atob(_C.p);

  if (user === validU && pass === validP) {
    // Store session
    const sessionData = {
      user,
      ts: Date.now(),
      exp: Date.now() + 3600_000 // 1h
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionData));

    // Redirect to dashboard
    btnLogin.style.background = 'linear-gradient(135deg,#0a6b2e,#39ff7e,#075a24)';
    btnLogin.style.boxShadow  = '0 0 30px rgba(57,255,126,.45)';
    await new Promise(r => setTimeout(r, 400));
    window.location.href = '/home.html';
  } else {
    btnLogin.classList.remove('loading');
    btnLogin.disabled = false;
    showError('Sai tên đăng nhập hoặc mật khẩu. Thử lại.');
  }
});
