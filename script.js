(() => {
  const GLYPHS = ["0", "1", "{", "}", "<", ">", "/", "*", "+"];

  const canvas = document.getElementById("portraitCanvas");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("introOverlay");
  const playBtn = document.getElementById("playBtn");
  const loadStatus = document.getElementById("loadStatus");

  let particles = [];
  let started = false;
  let rafId = null;

  loadStatus.textContent = "Ready";

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  resizeCanvas();
  window.addEventListener("resize", () => {
    resizeCanvas();
    if (started) {
      buildPortrait();
    }
  });

  function drawClearFace(mctx, w, h) {
    mctx.fillStyle = "#000000";
    mctx.fillRect(0, 0, w, h);

    // Hair volume & side locks (medium brightness)
    mctx.fillStyle = "#7a644b";
    mctx.beginPath();
    mctx.ellipse(w * 0.5, h * 0.37, w * 0.27, h * 0.26, 0, 0, Math.PI * 2);
    mctx.fill();

    // Left & right hair falling down
    mctx.beginPath();
    mctx.ellipse(w * 0.25, h * 0.54, w * 0.085, h * 0.27, 0.14, 0, Math.PI * 2);
    mctx.ellipse(w * 0.75, h * 0.54, w * 0.085, h * 0.27, -0.14, 0, Math.PI * 2);
    mctx.fill();

    // Shoulders
    mctx.beginPath();
    mctx.ellipse(w * 0.5, h * 0.88, w * 0.42, h * 0.15, 0, 0, Math.PI * 2);
    mctx.fill();

    // Neck
    mctx.fillStyle = "#b8966d";
    mctx.beginPath();
    mctx.rect(w * 0.42, h * 0.60, w * 0.16, h * 0.18);
    mctx.fill();

    // Face oval (bright warm tone so face is clearly visible)
    mctx.fillStyle = "#f2d8b3";
    mctx.beginPath();
    mctx.ellipse(w * 0.5, h * 0.42, w * 0.185, h * 0.22, 0, 0, Math.PI * 2);
    mctx.fill();

    // Cut out dark eyes, eyebrows, nose shadow, and mouth so features pop
    mctx.fillStyle = "#000000";
    mctx.strokeStyle = "#000000";

    // Eyebrows
    mctx.lineWidth = Math.max(3, w * 0.015);
    mctx.beginPath();
    mctx.moveTo(w * 0.37, h * 0.35);
    mctx.quadraticCurveTo(w * 0.42, h * 0.325, w * 0.465, h * 0.35);
    mctx.moveTo(w * 0.535, h * 0.35);
    mctx.quadraticCurveTo(w * 0.58, h * 0.325, w * 0.63, h * 0.35);
    mctx.stroke();

    // Eyes
    mctx.beginPath();
    mctx.ellipse(w * 0.415, h * 0.395, w * 0.034, h * 0.018, 0, 0, Math.PI * 2);
    mctx.ellipse(w * 0.585, h * 0.395, w * 0.034, h * 0.018, 0, 0, Math.PI * 2);
    mctx.fill();

    // Bright catchlights inside eyes
    mctx.fillStyle = "#fff5e4";
    mctx.beginPath();
    mctx.arc(w * 0.422, h * 0.392, Math.max(2, w * 0.008), 0, Math.PI * 2);
    mctx.arc(w * 0.592, h * 0.392, Math.max(2, w * 0.008), 0, Math.PI * 2);
    mctx.fill();

    // Nose line
    mctx.strokeStyle = "#4d3822";
    mctx.lineWidth = Math.max(2, w * 0.01);
    mctx.beginPath();
    mctx.moveTo(w * 0.5, h * 0.38);
    mctx.lineTo(w * 0.48, h * 0.485);
    mctx.quadraticCurveTo(w * 0.5, h * 0.505, w * 0.525, h * 0.488);
    mctx.stroke();

    // Smile / lips
    mctx.strokeStyle = "#000000";
    mctx.lineWidth = Math.max(3, w * 0.015);
    mctx.beginPath();
    mctx.moveTo(w * 0.43, h * 0.55);
    mctx.quadraticCurveTo(w * 0.5, h * 0.60, w * 0.57, h * 0.55);
    mctx.stroke();
  }

  function buildPortrait() {
    particles = [];

    const height = Math.min(canvas.height * 0.72, 430);
    const width = Math.min(canvas.width * 0.65, height * 0.9);

    const w = Math.max(220, Math.floor(width));
    const h = Math.max(260, Math.floor(height));
    const offsetX = Math.floor((canvas.width - w) / 2);
    const offsetY = Math.floor((canvas.height - h) / 2);

    const offscreen = document.createElement("canvas");
    const octx = offscreen.getContext("2d");
    offscreen.width = w;
    offscreen.height = h;

    drawClearFace(octx, w, h);

    const data = octx.getImageData(0, 0, w, h).data;
    const step = 12;

    for (let y = step; y < h - step; y += step) {
      for (let x = step; x < w - step; x += step) {
        const idx = (y * w + x) * 4;
        const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;

        if (lum > 70) {
          const strength = Math.min(1, (lum - 70) / 165);
          particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            tx: offsetX + x,
            ty: offsetY + y,
            char: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
            alpha: 0.35 + strength * 0.65,
            size: strength > 0.65 ? 9.5 : 8,
            // Slow, gentle convergence so you watch the face appear gradually
            ease: 0.0024 + Math.random() * 0.0018,
            phase: Math.random() * Math.PI * 2,
            delay: Math.floor(Math.random() * 80)
          });
        }
      }
    }
  }

  let frame = 0;
  let drift = 0;

  function renderFrame() {
    if (!started) return;

    frame++;
    drift += 0.012;

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      if (frame < p.delay) {
        p.x += Math.cos(drift + p.phase) * 0.35;
        p.y += Math.sin(drift + p.phase) * 0.35;
      } else {
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const dist = Math.hypot(dx, dy);

        const swayX = dist > 20 ? Math.cos(drift + p.phase) * 0.25 : 0;
        const swayY = dist > 20 ? Math.sin(drift + p.phase) * 0.25 : 0;

        p.x += dx * p.ease + swayX;
        p.y += dy * p.ease + swayY;

        if (dist > 14 && Math.random() < 0.008) {
          p.char = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
      }

      ctx.font = `600 ${p.size}px monospace`;
      ctx.fillStyle = `rgba(244, 212, 172, ${p.alpha})`;
      ctx.fillText(p.char, p.x, p.y);
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  playBtn.addEventListener("click", () => {
    if (rafId) cancelAnimationFrame(rafId);
    overlay.classList.add("is-hidden");
    frame = 0;
    buildPortrait();
    started = true;
    renderFrame();
  });
})();
