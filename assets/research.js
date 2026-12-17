/* Runs on every research page: binary rain, title decodes from 0/1, code highlighting, copy buttons */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const rnd01 = () => (Math.random() < 0.5 ? '0' : '1');

  function decode(el, speed = 20) {
    const target = el.textContent.replace(/\s+/g, ' ').trim();
    if (!target || reduce.matches) return;
    const chars = Array.from(target); let f = 0;
    const tick = () => {
      el.textContent = chars.map((c, i) => c === ' ' ? ' ' : (i < f - 10 ? c : rnd01())).join('');
      if (++f <= chars.length + 10) setTimeout(tick, speed); else el.textContent = target;
    };
    tick();
  }

  // prepares the page (runs automatically; view.html calls it after loading the Markdown)
  window.ResearchPage = function prepare() {
    const h1 = document.querySelector('.post-head h1'); if (h1) decode(h1);
    // date from the <meta name="date"> tag
    const meta = n => document.querySelector(`meta[name="${n}"]`)?.content || '';
    const dateEl = document.querySelector('[data-date]'), readEl = document.querySelector('[data-read]');
    if (dateEl && !dateEl.textContent) dateEl.textContent = meta('date');
    const prose = document.querySelector('.prose');
    if (readEl && prose) readEl.textContent = Math.max(1, Math.round(prose.innerText.split(/\s+/).length / 200)) + ' min read';
    // code highlighting
    if (window.hljs) document.querySelectorAll('.prose pre code').forEach(c => { try { hljs.highlightElement(c); } catch {} });
    // copy button
    document.querySelectorAll('.prose pre').forEach(pre => {
      if (pre.parentElement.classList.contains('codebox')) return;
      const box = document.createElement('div'); box.className = 'codebox';
      pre.replaceWith(box); box.appendChild(pre);
      const b = document.createElement('button'); b.className = 'copy'; b.type = 'button'; b.textContent = 'copy';
      b.onclick = async () => {
        try { await navigator.clipboard.writeText(pre.innerText); b.textContent = 'copied'; } catch { b.textContent = 'error'; }
        setTimeout(() => (b.textContent = 'copy'), 1400);
      };
      box.appendChild(b);
    });
  };
  if (!document.body.dataset.manual) addEventListener('DOMContentLoaded', () => window.ResearchPage());

  // binary rain
  const c = document.getElementById('bin'); if (!c) return;
  const ctx = c.getContext('2d'); let cols, drops, fs = 16;
  function init() {
    c.width = innerWidth; c.height = innerHeight; cols = Math.floor(c.width / fs);
    drops = Array(cols).fill(0).map(() => Math.random() * c.height / fs);
    ctx.fillStyle = '#0a0a0a'; ctx.fillRect(0, 0, c.width, c.height);
  }
  function step() {
    if (!reduce.matches) {
      ctx.fillStyle = 'rgba(10,10,10,0.08)'; ctx.fillRect(0, 0, c.width, c.height); ctx.font = fs + 'px monospace';
      for (let i = 0; i < cols; i++) {
        const y = drops[i] * fs;
        ctx.fillStyle = Math.random() < 0.08 ? '#ffffff' : '#4a4a4a'; ctx.fillText(rnd01(), i * fs, y);
        if (y > c.height && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 0.5;
      }
    }
    requestAnimationFrame(step);
  }
  init(); addEventListener('resize', init); requestAnimationFrame(step);
})();
