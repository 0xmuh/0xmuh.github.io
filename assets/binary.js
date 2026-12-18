/* Draws any image as 0s and 1s on a canvas (keeps the image's own colors).
   Used for research covers on the homepage cards and on each research page. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const live = new Set();

  function binaryImage(canvas, src, opts = {}) {
    const cell = opts.cell || 7;
    // which characters to draw with: '01' by default, 'mixed' = letters, digits and symbols, or any string you give
    const PRESET = { mixed: '0123456789ABCDEFGHJKLMNPRSTUVWXYZabcdefghkmnpqrstuvwxyz{}[]()<>$#@%&*=+-/\\|;:!?', hex: '0123456789ABCDEF', '': '01' };
    const chars = Array.from(PRESET[(opts.chars || '').toLowerCase()] ?? opts.chars);
    const pick = () => (Math.random() * chars.length) | 0;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const W = canvas.clientWidth || canvas.parentElement.clientWidth;
      const H = canvas.clientHeight || Math.round(W * 9 / 16);
      canvas.width = W * dpr; canvas.height = H * dpr;
      const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = Math.floor(W / cell), rows = Math.floor(H / cell);
      // sample the image (cover-fit) at one pixel per digit
      const s = document.createElement('canvas'); s.width = cols; s.height = rows;
      const sx = s.getContext('2d', { willReadFrequently: true });
      // fit 'full' shows the whole picture (no cropping); default fills the box
      const k = opts.fit === 'full' ? Math.min(cols / img.width, rows / img.height) : Math.max(cols / img.width, rows / img.height);
      const dw = img.width * k, dh = img.height * k;
      // position: 'top' keeps the top of the picture (e.g. a head) instead of the middle
      const oy = opts.position === 'top' ? 0 : (rows - dh) / 2;
      sx.drawImage(img, (cols - dw) / 2, oy, dw, dh);
      const px = sx.getImageData(0, 0, cols, rows).data;
      const n = cols * rows, bits = new Uint8Array(n), col = new Array(n), alpha = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const a8 = px[i * 4 + 3] / 255;
        if (opts.palette === 'bwr') {
          // only white, red and black: white = bright and colorless, red = clearly red, anything else = black (empty)
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
          if (a8 < 0.5) alpha[i] = 0;
          else if (r > 110 && r - Math.max(g, b) > 60) { col[i] = '#ff2a2a'; alpha[i] = 1; }
          else if (sat < 0.25 && lum > 0.45) { col[i] = '#ffffff'; alpha[i] = Math.min(1, 0.35 + lum * 0.7); }
          else alpha[i] = 0;
        } else {
          const m = Math.max(r, g, b) || 1, boost = 255 / m;         // full-brightness version of the color
          col[i] = `rgb(${Math.round(r * boost)},${Math.round(g * boost)},${Math.round(b * boost)})`;
          alpha[i] = lum < 0.06 ? 0 : Math.min(1, 0.08 + Math.pow(lum, 0.9) * 1.1);
        }
        bits[i] = pick();
      }
      ctx.font = `700 ${cell * 1.2}px "Courier New", monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const draw = () => {
        ctx.clearRect(0, 0, W, H);
        for (let i = 0; i < n; i++) {
          if (!alpha[i]) continue;
          ctx.globalAlpha = alpha[i]; ctx.fillStyle = col[i];
          ctx.fillText(chars[bits[i]], (i % cols) * cell + cell / 2, Math.floor(i / cols) * cell + cell / 2 + 1);
        }
        ctx.globalAlpha = 1;
      };
      draw();
      canvas.dataset.ready = '1';
      if (!reduce.matches) live.add({ canvas, bits, n, draw, pick });
    };
    img.onerror = () => canvas.remove();
    img.src = src;
  }

  // flicker: flip a few digits on every visible cover, ~8 times a second
  let last = 0;
  function tick(now) {
    if (now - last > 120 && !document.hidden) {
      last = now;
      for (const c of live) {
        if (!c.canvas.isConnected) { live.delete(c); continue; }
        const r = c.canvas.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        for (let j = 0; j < c.n / 40; j++) c.bits[(Math.random() * c.n) | 0] = c.pick();
        c.draw();
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  window.binaryImage = binaryImage;
})();
