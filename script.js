const canvas = document.getElementById("portrait");
const ctx = canvas.getContext("2d");

const stage = document.querySelector(".stage");
const button = document.getElementById("reveal");

const photo = new Image();
photo.src = "her-photo.jpg";

let particles = [];
let startTime = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (photo.complete && photo.naturalWidth) {
    createParticles();
  }
}

function createParticles() {
  const off = document.createElement("canvas");
  const sample = off.getContext("2d");

  const sx = photo.width * 0.49;
  const sy = photo.height * 0.31;
  const sw = photo.width * 0.51;
  const sh = photo.height * 0.67;

  const targetW = Math.min(
    window.innerWidth * 0.78,
    window.innerHeight * 0.66 * sw / sh
  );

  const targetH = targetW * sh / sw;

  const left = (window.innerWidth - targetW) / 2;
  const top = Math.max(
    window.innerHeight * 0.17,
    (window.innerHeight - targetH) / 2 +
    window.innerHeight * 0.04
  );

  const w = 260;
  const h = Math.floor(w * sh / sw);

  off.width = w;
  off.height = h;

  sample.drawImage(
    photo, sx, sy, sw, sh,
    0, 0, w, h
  );

  const pixels = sample.getImageData(
    0, 0, w, h
  ).data;

  particles = [];

  for (let y = 0; y < h; y += 3) {
    for (let x = 0; x < w; x += 3) {

      const i = (y * w + x) * 4;

      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];

      const brightness =
        (r * 0.299 + g * 0.587 + b * 0.114) / 255;

      if (brightness < 0.075) continue;

      particles.push({
        x: left + x / w * targetW,
        y: top + y / h * targetH,
        startX: Math.random() * window.innerWidth,
        startY: Math.random() * window.innerHeight,
        size: 0.55 + brightness * 1.2,
        opacity: 0.35 + brightness * 0.65
      });
    }
  }
}

function ease(t) {
  return 1 - Math.pow(1 - t, 3);
}

function animate(now) {
  ctx.clearRect(
    0, 0,
    window.innerWidth,
    window.innerHeight
  );

  const progress = Math.min(
    1,
    (now - startTime) / 5200
  );

  const movement = ease(progress);

  for (const p of particles) {

    const x = p.startX +
      (p.x - p.startX) * movement;

    const y = p.startY +
      (p.y - p.startY) * movement;

    const glow = Math.sin(
      now * 0.001 + p.x * 0.03
    ) * 0.6;

    ctx.beginPath();

    ctx.arc(
      x + glow,
      y,
      p.size,
      0,
      Math.PI * 2
    );

    ctx.fillStyle =
      `rgba(255, 224, 199, ${p.opacity})`;

    ctx.shadowBlur = 5;
    ctx.shadowColor = "#f4c7a5";

    ctx.fill();
  }

  ctx.shadowBlur = 0;

  if (progress < 1) {
    requestAnimationFrame(animate);
  } else {
    stage.classList.add("finished");
  }
}

function reveal() {
  if (!photo.complete || !photo.naturalWidth) {
    alert("Please wait for the photograph to load.");
    return;
  }

  createParticles();

  stage.classList.add("started");
  stage.classList.remove("finished");

  startTime = performance.now();

  requestAnimationFrame(animate);
}

photo.onload = resize;

button.addEventListener("click", reveal);

window.addEventListener("resize", resize);
