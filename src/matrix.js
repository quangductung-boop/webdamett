// Matrix rain animation inside canvas with a purple/cyan cyberpunk palette.
let canvas = null;
let ctx = null;
let animationFrameId = null;

// Character set (Cyber Monospace-like symbols)
const katakana = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZ*+-<>#%";
const alphabet = katakana.split("");

let fontSize = 16;
let columns = 0;
let rainDrops = [];

export function initMatrixRain(canvasId) {
  canvas = document.getElementById(canvasId);
  if (!canvas) return;

  ctx = canvas.getContext("2d");
  
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  animate();
}

function resizeCanvas() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  
  columns = Math.floor(canvas.width / fontSize) + 1;
  rainDrops = [];
  for (let x = 0; x < columns; x++) {
    // Randomize initial heights
    rainDrops[x] = Math.random() * -100;
  }
}

function animate() {
  if (!ctx || !canvas) return;

  // Semitransparent black background to produce fading trail
  ctx.fillStyle = "rgba(10, 6, 18, 0.08)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < rainDrops.length; i++) {
    const text = alphabet[Math.floor(Math.random() * alphabet.length)];
    
    // Gradient coloring: first char is cyan, rest are purple shades
    if (Math.random() > 0.95) {
      ctx.fillStyle = "#00f2fe"; // bright cyan highlight
    } else {
      ctx.fillStyle = "rgba(186, 85, 211, 0.8)"; // neon purple
    }

    ctx.font = fontSize + "px monospace";
    ctx.fillText(text, i * fontSize, rainDrops[i] * fontSize);

    // Send drop back to top after it exits window with randomized delay
    if (rainDrops[i] * fontSize > canvas.height && Math.random() > 0.975) {
      rainDrops[i] = 0;
    }
    
    rainDrops[i] += 0.55; // slower matrix animation as requested
  }

  animationFrameId = requestAnimationFrame(animate);
}

export function stopMatrixRain() {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
  }
  window.removeEventListener("resize", resizeCanvas);
}
