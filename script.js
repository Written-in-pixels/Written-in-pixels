(() => {
  const PHOTO_FILE = "her-photo.jpg";
  const CHARS = ["0", "1", "{", "}", "<", ">", "/", "*", "+", "#", "."];

  let img = new Image();
  let ready = false;
  let rafId = null;

  img.crossOrigin = "anonymous";
  img.onload = () => {
    ready = true;
  };
  img.onerror = () => {
    ready = false;
  };
  img.src = PHOTO_FILE + "?v=" + Date.now();

  function createStage() {
    let stage = document.getElementById("codePortraitStage");
    if (stage) stage.remove();

    stage = document.createElement("canvas");
    stage.id = "codePortraitStage";
    stage.style.position = "fixed";
    stage.style.inset = "0";
    stage.style.width = "100vw";
    stage.style.height = "100vh";
    stage.style.zIndex = "9999";
    stage.style.background = "#000000";
    document.body.appendChild(stage);

    return stage;
  }

  function runCodePortrait() {
    if (!ready || !img.width || !img.height) {
      alert("Still loading her-photo.jpg... wait a few seconds and try again.");
      return;
    }

    if (rafId) cancelAnimationFrame(rafId);

    const canvas = createStage();
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const maxW = Math.min(canvas.width * 0.68, 440);
    const maxH = canvas.height * 0.75;
    const scale = Math.min(maxW / img.width, maxH / img.height);

    const drawW = Math.max(50, Math.floor(img.width * scale));
    const drawH = Math.max(50, Math.floor(img.height * scale));
    const startX = Math.floor((canvas.width - drawW) / 2);
    const startY = Math.floor((canvas.height - drawH) / 2);

    const sampleCanvas = document.createElement("canvas");
    const sampleCtx = sampleCanvas.getContext("2d");
    sampleCanvas.width = drawW;
    sampleCanvas.height = drawH;
    sampleCtx.drawImage(img, 0, 0, drawW, drawH);

    const data = sampleCtx.getImageData(0, 0, drawW, drawH).data;

    // Wider gap creates spaced-out code characters like the reference image
    const gap = 11;
    const glyphs = [];

    for (let y = gap; y < drawH - gap; y += gap) {
      for (let x = gap; x < drawW - gap; x += gap) {
        const i = (y * drawW + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        const lum = (r + g + b) / 3;

        // Check neighbor brightness to highlight facial features, hair, and edges
        const rightIdx = (y * drawW + (x + gap)) * 4;
        const downIdx = ((y + gap) * drawW + x) * 4;
        const rightLum = (data[rightIdx] + data[rightIdx + 1] + data[rightIdx + 2]) / 3;
        const downLum = (data[downIdx] + data[downIdx + 1] + data[downIdx + 2]) / 3;
        const edgeStrength = Math.abs(lum - rightLum) + Math.abs(lum - downLum);

        if (a > 90 && (lum > 75 || edgeStrength > 32)) {
          const warmth = Math.min(1, lum / 220);
          const red = Math.round(215 + warmth * 40);
          const green = Math.round(180 + warmth * 55);
          const blue = Math.round(145 + warmth * 65);

          glyphs.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            tx: startX + x,
            ty: startY + y,
            ch: CHARS[Math.floor(Math.random() * CHARS.length)],
            color: `rgba(${red}, ${green}, ${blue}, 0.92)`,
            size: lum > 145 ? 11 : 9,
            // Very slow pull so characters drift together gradually
            speed: 0.0035 + Math.random() * 0.0035,
            phase: Math.random() * Math.PI * 2
          });
        }
      }
    }

    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let tick = 0;

    function frame() {
      tick += 0.02;
      ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        const distX = g.tx - g.x;
        const distY = g.ty - g.y;
        const dist = Math.hypot(distX, distY);

        // Gentle sway while far away, slowing down as it approaches her face
        const sway = dist > 25 ? Math.sin(tick + g.phase) * 0.35 : 0;

        g.x += distX * g.speed + sway;
        g.y += distY * g.speed;

        if (Math.random() < 0.008) {
          g.ch = CHARS[Math.floor(Math.random() * CHARS.length)];
        }

        ctx.font = `600 ${g.size}px monospace`;
        ctx.fillStyle = g.color;
        ctx.fillText(g.ch, g.x, g.y);
      }

      rafId = requestAnimationFrame(frame);
    }

    frame();
  }

  window.addEventListener("DOMContentLoaded", () => {
    const btn = document.querySelector("button");
    if (btn) {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        runCodePortrait();
      });
    } else {
      document.addEventListener("click", runCodePortrait, { once: true });
    }
  });
})();
