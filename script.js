const canvas = document.getElementById("canvas");
const ctx = canvas ? canvas.getContext("2d") : null;
const btn = document.getElementById("startBtn") || document.querySelector("button");

const codeChars = ["0", "1", "{", "}", "<", ">", "/", "*", "+", "#", "=", ";"];
let particles = [];
let animationId = null;
let imageLoaded = false;

const img = new Image();
img.crossOrigin = "anonymous";
img.src = "her-photo.jpg";

img.onload = () => {
  imageLoaded = true;
};

function resizeCanvas() {
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

resizeCanvas();
window.addEventListener("resize", resizeCanvas);

function buildCodeParticles() {
  particles = [];
  const tempCanvas = document.createElement("canvas");
  const tempCtx = tempCanvas.getContext("2d");

  const maxWidth = Math.min(canvas.width * 0.72, 460);
  const maxHeight = canvas.height * 0.72;
  const scale = Math.min(maxWidth / img.width, maxHeight / img.height);

  const drawW = Math.floor(img.width * scale);
  const drawH = Math.floor(img.height * scale);
  const offsetX = Math.floor((canvas.width - drawW) / 2);
  const offsetY = Math.floor((canvas.height - drawH) / 2);

  tempCanvas.width = drawW;
  tempCanvas.height = drawH;
  tempCtx.drawImage(img, 0, 0, drawW, drawH);

  const pixels = tempCtx.getImageData(0, 0, drawW, drawH).data;
  const gap = 7; // Spacing between characters (smaller = more detail, slower on weak devices)

  for (let y = 0; y < drawH; y += gap) {
    for (let x = 0; x < drawW; x += gap) {
      const idx = (y * drawW + x) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];
      const a = pixels[idx + 3];

      const brightness = (r + g + b) / 3;
      if (a > 80 && brightness > 35) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          tx: offsetX + x,
          ty: offsetY + y,
          char: codeChars[Math.floor(Math.random() * codeChars.length)],
          color: `rgb(${Math.min(255, r + 35)}, ${Math.min(255, g + 25)}, ${Math.min(255, b + 20)})`,
          size: Math.max(8, gap + 1),
          ease: 0.018 + Math.random() * 0.014 // Slow, gradual pull toward her face
        });
      }
    }
  }
}

function animate() {
  if (!ctx) return;
  ctx.fillStyle = "rgba(8, 10, 18, 0.22)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    p.x += (p.tx - p.x) * p.ease;
    p.y += (p.ty - p.y) * p.ease;

    ctx.font = `600 ${p.size}px monospace`;
    ctx.fillStyle = p.color;
    ctx.fillText(p.char, p.x, p.y);
  }

  animationId = requestAnimationFrame(animate);
}

function startEffect() {
  if (!imageLoaded) {
    alert("Please wait for the photograph to load.");
    return;
  }
  resizeCanvas();
  buildCodeParticles();
  if (animationId) cancelAnimationFrame(animationId);
  ctx.fillStyle = "#080a12";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  animate();
}

if (btn) {
  btn.addEventListener("click", startEffect);
}
