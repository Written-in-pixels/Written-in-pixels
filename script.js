(() => {
  const PHOTO_PATH = "her-photo.jpg";
  const GLYPHS = ["0", "1", "{", "}", "<", ">", "/", "*", "+"];

  const canvas = document.getElementById("portraitCanvas");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("introOverlay");
  const playBtn = document.getElementById("playBtn");
  const loadStatus = document.getElementById("loadStatus");

  let particles = [];
  let usePhoto = false;
  let started = false;
  let rafId = null;

  const portraitImg = new Image();
  portraitImg.src = `${PHOTO_PATH}?cb=${Date.now()}`;

  portraitImg.onload = () => {
    usePhoto = true;
    loadStatus.textContent = "Ready";
  };

  portraitImg.onerror = () => {
    usePhoto = false;
    loadStatus.textContent = "Ready";
  };

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  resizeCanvas();
  window.addEventListener("resize", () => {
    resizeCanvas();
    if (started) {
      buildParticles();
    }
  });

  // Draws a clean, recognizable portrait mask onto an offscreen canvas
  // so code characters form real facial features (eyes, nose, lips, hair, shoulders)
  function drawFaceMask(mctx, w, h) {
    mctx.fillStyle = "#000000";
    mctx.fillRect(0, 0, w, h);

    // Outer hair & shoulders (soft warm grey -> medium density)
    mctx.fillStyle = "#8a7358";
    mctx.beginPath();
    mctx.ellipse(w * 0.5, h * 0.42, w * 0.25, h * 0.29, 0, 0, Math.PI * 2);
    mctx.fill();

    // Flowing hair on left & right sides
    mctx.beginPath();
    mctx.ellipse(w * 0.27, h * 0.55, w * 0.08, h * 0.25, 0.12, 0, Math.PI * 2);
    mctx.ellipse(w * 0.73, h * 0.55, w * 0.08, h * 0.25, -0.12, 0, Math.PI * 2);
    mctx.fill();

    // Shoulders
    mctx.beginPath();
    mctx.ellipse(w * 0.5, h * 0.87, w * 0.36, h * 0.14, 0, 0, Math.PI * 2);
    mctx.fill();

    // Neck
    mctx.fillStyle = "#b8956a";
    mctx.fillRect(w * 0.43, h * 0.63, w * 0.14, h * 0.16);

    // Face shape (brighter so face stands out from hair/background)
    mctx.fillStyle = "#ebd0aa";
    mctx.beginPath();
    mctx.ellipse(w * 0.5, h * 0.44, w * 0.165, h * 0.21, 0, 0, Math.PI * 2);
    mctx.fill();

    // Dark cutouts for eyebrows, eyes, nose shadow, and smile
    mctx.fillStyle = "#000000";

    // Eyebrows
    mctx.lineWidth = Math.max(2, w * 0.012);
    mctx.strokeStyle = "#000000";
    mctx.beginPath();
    mctx.moveTo(w * 0.38, h * 0.37);
    mctx.quadraticCurveTo(w * 0.42, h * 0.345, w * 0.46, h * 0.37);
    mctx.moveTo(w * 0.54, h * 0.37);
    mctx.quadraticCurveTo(w * 0.58, h * 0.345, w * 0.62, h * 0.37);
    mctx.stroke();

    // Eyes
    mctx.beginPath();
    mctx.ellipse(w * 0.42, h * 0.41, w * 0.028, h * 0.015, 0, 0, Math.PI * 2);
    mctx.ellipse(w * 0.58, h * 0.41, w * 0.028, h * 0.015, 0, 0, Math.PI * 2);
    mctx.fill();

    // Eye highlights (tiny bright dots inside eyes)
    mctx.fillStyle = "#fff1dc";
    mctx.beginPath();
    mctx.arc(w * 0.425, h * 0.408, Math.max(1.5, w * 0.006), 0, Math.PI * 2);
    mctx.arc(w * 0.585, h * 0.408, Math.max(1.5, w * 0.006), 0, Math.PI * 2);
    mctx.fill();

    // Nose bridge & tip shading
    mctx.strokeStyle = "#5c442c";
    mctx.lineWidth = Math.max(1.5, w * 0.008);
    mctx.beginPath();
    mctx.moveTo(w * 0.5, h * 0.40);
    mctx.lineTo(w * 0.485, h * 0.49);
    mctx.quadraticCurveTo(w * 0.5, h * 0.51, w * 0.52, h * 0.495);
    mctx.stroke();

    // Smile / lips
    mctx.strokeStyle = "#000000";
    mctx.lineWidth = Math.max(2, w * 0.012);
    mctx.beginPath();
    mctx.moveTo(w * 0.44, h * 0.56);
    mctx.quadraticCurveTo(w * 0.5, h * 0.605, w * 0.56, h * 0.56);
    mctx.stroke();
  }

  function buildParticles() {
    particles = [];

    const size = Math.min(canvas.width * 0.58, canvas.height * 0.72, 420);
    const w = Math.max(180, Math.floor(size * 0.85));
    const h = Math.max(220, Math.floor(size));
    const offsetX = Math.floor((canvas.width - w) / 2);
    const offsetY = Math.floor((canvas.height - h) / 2);

    const offscreen = document.createElement("canvas");
    const octx = offscreen.getContext("2d");
    offscreen.width = w;
    offscreen.height = h;

    drawFaceMask(octx, w, h);

    // If photo loaded, subtly blend highlight areas so her face shape gets natural variation
    if (usePhoto && portraitImg.width) {
      octx.save();
      octx.globalAlpha = 0.25;
      octx.filter = "contrast(1.4) brightness(1.1)";
      octx.drawImage(portraitImg, 0, 0, w, h);
      octx.restore();
    }

    const data = octx.getImageData(0, 0, w, h).data;

    // Wide spacing so each symbol stands out cleanly like the reel
    const stepX = 11;
    const stepY = 12;

    for (let y = stepY; y < h - stepY; y += stepY) {
      for (let x = stepX; x < w - stepX; x += stepX) {
        const idx = (y * w + x) * 4;
        const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;

        if (lum > 75) {
          const brightness = Math.min(1, (lum - 75) / 160);
          particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            tx: offsetX + x,
            ty: offsetY + y,
            char: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
            alpha: 0.35 + brightness * 0.65,
            size: brightness > 0.6 ? 9.5 : 8,
            // Slow, gentle convergence
            ease: 0.0022 + Math.random() * 0.0018,
            phase: Math.random() * Math.PI * 2,
            delay: Math.floor(Math.random() * 90)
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

        const swayX = dist > 22 ? Math.cos(drift + p.phase) * 0.28 : 0;
        const swayY = dist > 22 ? Math.sin(drift + p.phase) * 0.28 : 0;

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
    buildParticles();
    started = true;
    renderFrame();
  });
})();
