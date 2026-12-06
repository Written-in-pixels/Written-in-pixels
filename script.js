(() => {
  const PHOTO_PATH = "her-photo.jpg";
  const GLYPHS = ["0", "1", "{", "}", "<", ">", "/", "*", "+"];

  const canvas = document.getElementById("portraitCanvas");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("introOverlay");
  const playBtn = document.getElementById("playBtn");
  const loadStatus = document.getElementById("loadStatus");

  let particles = [];
  let imageReady = false;
  let started = false;
  let rafId = null;

  const portraitImg = new Image();
  portraitImg.src = `${PHOTO_PATH}?cb=${Date.now()}`;

  portraitImg.onload = () => {
    imageReady = true;
    loadStatus.textContent = "Ready";
  };

  portraitImg.onerror = () => {
    imageReady = false;
    loadStatus.textContent = "Ready (using sculpted code portrait)";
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

  function sampleFromPhoto(drawW, drawH, offsetX, offsetY, gap) {
    const offscreen = document.createElement("canvas");
    const octx = offscreen.getContext("2d");
    offscreen.width = drawW;
    offscreen.height = drawH;

    octx.filter = "contrast(1.85) brightness(1.08)";
    octx.drawImage(portraitImg, 0, 0, drawW, drawH);

    const data = octx.getImageData(0, 0, drawW, drawH).data;
    const list = [];

    for (let y = gap; y < drawH - gap; y += gap) {
      for (let x = gap; x < drawW - gap; x += gap) {
        const idx = (y * drawW + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];

        const lum = (r + g + b) / 3;

        const rightIdx = (y * drawW + (x + gap)) * 4;
        const downIdx = ((y + gap) * drawW + x) * 4;
        const rightLum = (data[rightIdx] + data[rightIdx + 1] + data[rightIdx + 2]) / 3;
        const downLum = (data[downIdx] + data[downIdx + 1] + data[downIdx + 2]) / 3;
        const edge = Math.abs(lum - rightLum) + Math.abs(lum - downLum);

        if (a > 90 && (lum > 115 || edge > 45)) {
          const glow = Math.min(1, lum / 235);
          list.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            tx: offsetX + x,
            ty: offsetY + y,
            char: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
            alpha: 0.45 + glow * 0.55,
            size: glow > 0.65 ? 10.5 : 8.5,
            // Slow drift so the portrait assembles gradually
            ease: 0.0014 + Math.random() * 0.0015,
            phase: Math.random() * Math.PI * 2,
            delay: Math.floor(Math.random() * 150)
          });
        }
      }
    }

    return list;
  }

  function sampleFallbackPortrait(drawW, drawH, offsetX, offsetY, gap) {
    const offscreen = document.createElement("canvas");
    const octx = offscreen.getContext("2d");
    offscreen.width = drawW;
    offscreen.height = drawH;

    octx.fillStyle = "#000000";
    octx.fillRect(0, 0, drawW, drawH);

    // Hair / head silhouette
    octx.fillStyle = "#d8b48a";
    octx.beginPath();
    octx.ellipse(drawW * 0.5, drawH * 0.44, drawW * 0.24, drawH * 0.31, 0, 0, Math.PI * 2);
    octx.fill();

    // Flowing hair strands on sides
    octx.beginPath();
    octx.ellipse(drawW * 0.28, drawH * 0.56, drawW * 0.09, drawH * 0.26, 0.15, 0, Math.PI * 2);
    octx.ellipse(drawW * 0.72, drawH * 0.56, drawW * 0.09, drawH * 0.26, -0.15, 0, Math.PI * 2);
    octx.fill();

    // Neck and shoulders
    octx.beginPath();
    octx.ellipse(drawW * 0.5, drawH * 0.86, drawW * 0.36, drawH * 0.16, 0, 0, Math.PI * 2);
    octx.fill();

    // Eyes, eyebrows, and smile cut out in dark so features read clearly
    octx.fillStyle = "#000000";
    octx.beginPath();
    octx.ellipse(drawW * 0.41, drawH * 0.41, drawW * 0.035, drawH * 0.018, 0, 0, Math.PI * 2);
    octx.ellipse(drawW * 0.59, drawH * 0.41, drawW * 0.035, drawH * 0.018, 0, 0, Math.PI * 2);
    octx.fill();

    octx.strokeStyle = "#000000";
    octx.lineWidth = Math.max(2, drawW * 0.015);
    octx.beginPath();
    octx.arc(drawW * 0.5, drawH * 0.51, drawW * 0.08, 0.2, Math.PI - 0.2);
    octx.stroke();

    const data = octx.getImageData(0, 0, drawW, drawH).data;
    const list = [];

    for (let y = gap; y < drawH - gap; y += gap) {
      for (let x = gap; x < drawW - gap; x += gap) {
        const idx = (y * drawW + x) * 4;
        const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
        if (lum > 100) {
          list.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            tx: offsetX + x,
            ty: offsetY + y,
            char: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
            alpha: 0.88,
            size: 9.5,
            ease: 0.0014 + Math.random() * 0.0015,
            phase: Math.random() * Math.PI * 2,
            delay: Math.floor(Math.random() * 150)
          });
        }
      }
    }

    return list;
  }

  function buildParticles() {
    const maxW = Math.min(canvas.width * 0.65, 420);
    const maxH = canvas.height * 0.75;

    const srcW = imageReady && portraitImg.width ? portraitImg.width : 360;
    const srcH = imageReady && portraitImg.height ? portraitImg.height : 460;
    const scale = Math.min(maxW / srcW, maxH / srcH);

    const drawW = Math.max(60, Math.floor(srcW * scale));
    const drawH = Math.max(60, Math.floor(srcH * scale));
    const offsetX = Math.floor((canvas.width - drawW) / 2);
    const offsetY = Math.floor((canvas.height - drawH) / 2);

    const gap = 10;

    particles = imageReady && portraitImg.width
      ? sampleFromPhoto(drawW, drawH, offsetX, offsetY, gap)
      : sampleFallbackPortrait(drawW, drawH, offsetX, offsetY, gap);
  }

  let frame = 0;
  let drift = 0;

  function renderFrame() {
    if (!started) return;

    frame++;
    drift += 0.012;

    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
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

        const swayX = dist > 26 ? Math.cos(drift + p.phase) * 0.3 : 0;
        const swayY = dist > 26 ? Math.sin(drift + p.phase) * 0.3 : 0;

        p.x += dx * p.ease + swayX;
        p.y += dy * p.ease + swayY;

        if (dist > 18 && Math.random() < 0.008) {
          p.char = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
      }

      ctx.font = `600 ${p.size}px monospace`;
      ctx.fillStyle = `rgba(245, 212, 170, ${p.alpha})`;
      ctx.fillText(p.char, p.x, p.y);
    }

    rafId = requestAnimationFrame(renderFrame);
  }

  playBtn.addEventListener("click", () => {
    if (rafId) cancelAnimationFrame(rafId);
    overlay.classList.add("is-hidden");
    frame = 0;
    buildParticles();
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    started = true;
    renderFrame();
  });
})();
