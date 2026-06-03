// ═══════════════════════════════════════════════════════════
//  TDA Z — PARTICLE CANVAS (Hacker floating particles)
// ═══════════════════════════════════════════════════════════
export function initParticles(canvasId = 'particle-canvas') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, particles;
  const COUNT = 60;

  const resize = () => {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  };

  const randBetween = (a, b) => a + Math.random() * (b - a);

  const CHARS = '01アイウエオカキクケコZXV@#$%&TDA';

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x  = randBetween(0, W);
      this.y  = randBetween(-H, 0);
      this.vy = randBetween(0.2, 0.9);
      this.vx = randBetween(-0.15, 0.15);
      this.size = randBetween(9, 13);
      this.alpha = randBetween(0.04, 0.14);
      this.char  = CHARS[Math.floor(Math.random() * CHARS.length)];
      this.color = Math.random() > 0.6
        ? `rgba(0,245,255,${this.alpha})`
        : `rgba(184,74,255,${this.alpha})`;
      this.life = 0;
      this.maxLife = randBetween(150, 400);
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.life++;
      if (this.y > H + 20 || this.life > this.maxLife) this.reset();
      // Occasionally change character
      if (Math.random() < 0.008) this.char = CHARS[Math.floor(Math.random() * CHARS.length)];
    }
    draw() {
      ctx.fillStyle = this.color;
      ctx.font = `${this.size}px 'Space Mono', monospace`;
      ctx.fillText(this.char, this.x, this.y);
    }
  }

  const init = () => {
    resize();
    particles = Array.from({ length: COUNT }, () => new Particle());
    // Scatter initial y positions
    particles.forEach(p => { p.y = randBetween(0, H); });
  };

  const frame = () => {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(frame);
  };

  window.addEventListener('resize', () => { resize(); });
  init();
  frame();
}

// ═══════════════════════════════════════════════════════════
//  TDA Z — MATRIX RAIN CANVAS (for dashboard)
// ═══════════════════════════════════════════════════════════
export function initMatrix(canvasId = 'matrix-canvas') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const FONT_SIZE = 13;
  let W, H, cols, drops;

  const CHARS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEFZ@#%&';

  const resize = () => {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    cols = Math.floor(W / FONT_SIZE);
    drops = Array(cols).fill(0).map(() => Math.random() * -100);
  };

  const frame = () => {
    ctx.fillStyle = 'rgba(5,4,16,0.06)';
    ctx.fillRect(0, 0, W, H);

    ctx.font = `${FONT_SIZE}px 'Space Mono', monospace`;

    for (let i = 0; i < cols; i++) {
      const char = CHARS[Math.floor(Math.random() * CHARS.length)];
      const x = i * FONT_SIZE;
      const y = drops[i] * FONT_SIZE;

      // Lead char slightly brighter
      ctx.fillStyle = `rgba(0,245,255,0.6)`;
      ctx.fillText(char, x, y);

      // Trail
      ctx.fillStyle = `rgba(0,245,255,0.055)`;
      ctx.fillText(char, x, y);

      if (y > H && Math.random() > 0.975) drops[i] = 0;
      drops[i] += 0.5;
    }
    requestAnimationFrame(frame);
  };

  window.addEventListener('resize', resize);
  resize();
  frame();
}
