let targetZoom = 300;   // desired camera distance
let currentZoom = 300; // smoothed value

const MIN_ZOOM = 150;
const MAX_ZOOM = 600;

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

canvas.width = innerWidth;
canvas.height = innerHeight;

const cx = canvas.width / 2;
const cy = canvas.height / 2;

const PARTICLES = 5000;
const RADIUS = 180;
const FOV = 500;

let mouseX = 0;
let mouseY = 0;
let audioPower = 0;

const particles = [];

// --------------------
// Create sphere particles (with base positions)
// --------------------
for (let i = 0; i < PARTICLES; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);

  const r = RADIUS + (Math.random() - 0.5) * 20;

  const x = r * Math.sin(phi) * Math.cos(theta);
  const y = r * Math.sin(phi) * Math.sin(theta);
  const z = r * Math.cos(phi);

  particles.push({
    x,
    y,
    z,
    bx: x,
    by: y,
    bz: z,
    vx: 0,
    vy: 0,
    vz: 0,
  });
}

// --------------------
// Mouse interaction (no rotation)
// --------------------
window.addEventListener("mousemove", (e) => {
  mouseX = e.clientX - cx;
  mouseY = e.clientY - cy;
});

// --------------------
// Mic input (optional but clean)
// --------------------
navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
  const audio = new AudioContext();
  const analyser = audio.createAnalyser();
  const src = audio.createMediaStreamSource(stream);

  analyser.fftSize = 256;
  src.connect(analyser);

  const data = new Uint8Array(analyser.frequencyBinCount);

  function audioLoop() {
    analyser.getByteFrequencyData(data);
    audioPower =
      data.reduce((a, b) => a + b, 0) / data.length / 255;
    requestAnimationFrame(audioLoop);
  }

  audioLoop();
});

window.addEventListener("wheel", (e) => {
  e.preventDefault();

  targetZoom += e.deltaY * 0.5; // scroll sensitivity
  targetZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, targetZoom));
}, { passive: false });


// --------------------
// Animation loop (calm + reactive)
// --------------------
function animate() {
  currentZoom += (targetZoom - currentZoom) * 0.08;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  particles.forEach((p) => {
    // --- Mouse repulsion ---
    const dx = p.x - mouseX * 0.3;
    const dy = p.y - mouseY * 0.3;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;

    if (dist < 120) {
      const force = (120 - dist) * 0.04;
      p.vx += (dx / dist) * force;
      p.vy += (dy / dist) * force;
    }

    // --- Voice breathing (depth only) ---
    p.vz += (p.bz * audioPower * 0.6 - (p.z - p.bz)) * 0.01;

    // --- Ease back to base ---
    p.vx += (p.bx - p.x) * 0.002;
    p.vy += (p.by - p.y) * 0.002;
    p.vz += (p.bz - p.z) * 0.002;

    // --- Damping ---
    p.vx *= 0.9;
    p.vy *= 0.9;
    p.vz *= 0.9;

    p.x += p.vx;
    p.y += p.vy;
    p.z += p.vz;

    // --- Projection ---
    const scale = FOV / (FOV + p.z + currentZoom);
    const x2d = cx + p.x * scale;
    const y2d = cy + p.y * scale;

    const size = scale * 1.2;
    const alpha = Math.min(scale * 1.1, 1);

    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.beginPath();
    ctx.arc(x2d, y2d, size, 0, Math.PI * 2);
    ctx.fill();
  });

  requestAnimationFrame(animate);
}

animate();
