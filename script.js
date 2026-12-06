(() => {
  const PHOTO_FILE = "her-photo.jpg";
  const CHARS = ["0", "1", "{", "}", "<", ">", "/", "*", "+", "#", "=", ";", ":"];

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
    stage.style.background = "#05070d";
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

    const maxW = Math.min(canvas.width * 0.72, 420);
    const maxH = canvas.height * 0.72;
    const scale = Math.min(maxW / img.width, maxH / img.height);

    const drawW = Math.max(40, Math.floor(img.width * scale));
    const drawH = Math.max(40, Math.floor(img.height * scale));
    const startX = Math.floor((canvas.width - drawW) / 2);
    const startY = Math.floor((canvas.height - drawH) / 2);

    const sampleCanvas = document.createElement("canvas");
    const sampleCtx = sampleCanvas.getContext("2d");
    sampleCanvas.width = drawW;
    sampleCanvas.height = drawH;
    sampleCtx.drawImage(img, 0, 0, drawW, drawH);

    const data = sampleCtx.getImageData(0, 0, drawW, drawH).data;
    const step = 7;
    const glyphs = [];

    for (let y = 0; y < drawH; y += step) {
      for (let x = 0; x < drawW; x += step) {
        const i = (y * drawW + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        const lum = (r + g + b) / 3;

        if (a > 90 && lum > 38) {
          glyphs.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            tx: startX + x,
            ty: startY + y,
            ch: CHARS[Math.floor(Math.random() * CHARS.length)],
            color: `rgb(${Math.min(255, r + 40)}, ${Math.min(255, g + 28)}, ${Math.min(255, b + 20)})`,
            size: 9,
            speed: 0.012 + Math.random() * 0.012
          });
        }
      }
    }

    ctx.fillStyle = "#05070d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    function frame() {
      ctx.fillStyle = "rgba(5, 7, 13, 0.2)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        g.x += (g.tx - g.x) * g.speed;
        g.y += (g.ty - g.y) * g.speed;

        if (Math.random() < 0.015) {
          g.ch = CHARS[Math.floor(Math.random() * CHARS.length)];
        }

        ctx.font = `bold ${g.size}px monospace`;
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
