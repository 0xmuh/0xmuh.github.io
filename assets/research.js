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
    setupLang();
    if (/^(on|true|yes)$/i.test(document.querySelector('meta[name="rain"]')?.content || '')) startRain(); else staticRain();
    const h1 = document.querySelector('.post-head h1'); if (h1) decode(h1);
    // date from the <meta name="date"> tag
    const meta = n => document.querySelector(`meta[name="${n}"]`)?.content || '';
    const dateEl = document.querySelector('[data-date]'), readEl = document.querySelector('[data-read]');
    if (dateEl && !dateEl.textContent) dateEl.textContent = meta('date');
    const prose = document.querySelector('.prose');
    if (readEl && prose) readEl.textContent = Math.max(1, Math.round(prose.innerText.split(/\s+/).length / 200)) + ' min read';
    // cover image — cover: img/name.png  (Markdown) or <meta name="cover" content="img/name.png"> (HTML)
    const cover = meta('cover');
    const art = document.querySelector('article');
    if (cover && art && !document.querySelector('.cover')) {
      const fig = document.createElement('figure'); fig.className = 'cover';
      if (/^photo$/i.test(meta('cover-style')) || !window.binaryImage) {
        const img = document.createElement('img'); img.src = cover; img.alt = ''; img.decoding = 'async';
        img.onerror = () => fig.remove(); fig.appendChild(img);
        if (/^full$/i.test(meta('cover-fit'))) fig.classList.add('full');   // show the whole picture, nothing cut off
      } else {
        const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
        fig.appendChild(cv); art.prepend(fig);
        window.binaryImage(cv, cover, { cell: 7, palette: /^(bwr|white-red)$/i.test(meta('cover-colors')) ? 'bwr' : '', position: meta('cover-position'), fit: meta('cover-fit'), chars: meta('cover-chars') });
      }
      if (!fig.isConnected) art.prepend(fig);
      buildOverlay(fig);
    }
    // side code columns — on when the post has  sides: on  (Markdown) or <meta name="sides" content="on"> (HTML)
    if (/^(on|true|yes)$/i.test(meta('sides'))) buildSides();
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
  // EN | AR switch — shows only when the post has both languages
  function setupLang() {
    const blocks = [...document.querySelectorAll('.prose [data-lang]')];
    const h1 = document.querySelector('.post-head h1');
    const metaAr = document.querySelector('meta[name="title-ar"]')?.content;
    if (h1 && metaAr && !h1.dataset.titleAr) { h1.dataset.titleAr = metaAr; h1.dataset.titleEn = h1.textContent.trim(); }
    const langs = new Set(blocks.map(b => b.dataset.lang));
    if (!(langs.has('en') && langs.has('ar'))) return;
    const KEY = 'research-lang';
    const saved = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
    const fromUrl = new URLSearchParams(location.search).get('lang');
    let lang = ['en', 'ar'].includes(fromUrl) ? fromUrl : (saved === 'ar' ? 'ar' : 'en');   // English by default
    const sw = document.createElement('div'); sw.className = 'lang-switch'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Language');
    const btns = ['en', 'ar'].map(l => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = l.toUpperCase(); b.lang = l;
      b.onclick = () => { apply(l, true); try { localStorage.setItem(KEY, l); } catch {} };
      sw.appendChild(b); return b;
    });
    const bar = document.querySelector('.topbar');
    if (bar) bar.insertBefore(sw, bar.lastElementChild);
    function apply(l, animate) {
      lang = l;
      blocks.forEach(b => (b.hidden = b.dataset.lang !== l));
      btns.forEach(b => b.setAttribute('aria-pressed', String(b.lang === l)));
      document.querySelector('.post-head')?.setAttribute('dir', l === 'ar' ? 'rtl' : 'ltr');
      if (h1 && h1.dataset.titleAr) {
        const tt = l === 'ar' ? h1.dataset.titleAr : h1.dataset.titleEn;
        h1.textContent = tt; document.title = tt;
        if (animate) decode(h1, 15);
      }
      const prose = document.querySelector('.prose'), readEl = document.querySelector('[data-read]');
      if (prose && readEl) readEl.textContent = Math.max(1, Math.round(prose.innerText.split(/\s+/).length / 200)) + ' min read';
    }
    apply(lang, false);
  }

  // words written over the cover:  cover-title, cover-left, cover-right  (lines split with |, lines starting with // are red)
  function buildOverlay(fig) {
    const meta = n => document.querySelector(`meta[name="${n}"]`)?.content || '';
    const title = meta('cover-title'), left = meta('cover-left'), right = meta('cover-right');
    if (!title && !left && !right) return;
    const ov = document.createElement('div'); ov.className = 'cover-ov'; ov.setAttribute('aria-hidden', 'true');
    const lines = [];
    const add = (box, text) => text.split('|').map(s => s.trim()).filter(Boolean).forEach(s => {
      const d = document.createElement('div'); d.textContent = s;
      if (s.startsWith('//')) d.className = 'h';
      box.appendChild(d); lines.push(d);
    });
    if (title) { const t = document.createElement('div'); t.className = 'cv-title'; add(t, title); ov.appendChild(t); }
    const l = document.createElement('div'); l.className = 'cv-left'; add(l, left); ov.appendChild(l);
    const r = document.createElement('div'); r.className = 'cv-right'; add(r, right); ov.appendChild(r);
    fig.appendChild(ov);
    // each line decodes from 0/1, then a random line re-scrambles every couple of seconds
    lines.forEach((d, i) => setTimeout(() => decode(d, 18), 300 + i * 120));
    if (!reduce.matches) setInterval(() => { if (!document.hidden) decode(lines[(Math.random() * lines.length) | 0], 22); }, 1800);
  }

  // text for the side columns: a ```side block if the post has one, otherwise the post's code blocks
  function buildSides() {
    if (document.querySelector('.side')) return;
    let src = '';
    const custom = document.querySelector('.prose pre code.language-side, #side-code');
    if (custom) { src = custom.textContent; (custom.closest('pre') || custom).remove(); }
    else src = [...document.querySelectorAll('.prose pre code')].map(c => c.textContent).join('\n\n');
    if (!src.trim()) src = document.querySelector('.prose')?.innerText || '';
    src = src.trim(); if (!src) return;
    while (src.length < 2500) src += '\n\n' + src;          // long enough to fill the screen
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    // red for links and for attribute values ( ="..."  or  =\"...\" ), white for the rest (JSON keys stay white)
    const html = esc(src)
      .replace(/https?:\/\/[^\s"'\\]+/g, m => `\u0000${m}\u0001`)
      .replace(/=(\\?")([^"\\\u0000]*)(\\?")/g, (m, a, v, b) => `=${a}\u0000${v}\u0001${b}`)
      .replace(/\u0000/g, '<span class="r">').replace(/\u0001/g, '</span>');
    document.body.classList.add('sides');
    ['side-left', 'side-right'].forEach((cls, i) => {
      const box = document.createElement('div'); box.className = 'side ' + cls; box.setAttribute('aria-hidden', 'true');
      const pre = document.createElement('pre');
      pre.innerHTML = html + '\n\n' + html;                   // doubled for a seamless loop
      pre.style.setProperty('--dur', Math.round(src.length / 25) + (i ? 15 : 0) + 's');
      box.appendChild(pre); document.body.appendChild(box);
    });
  }

  if (!document.body.dataset.manual) addEventListener('DOMContentLoaded', () => window.ResearchPage());

  // still 0/1 background (default on research pages): looks like the rain, frozen and faint, so the page isn't plain
  function staticRain() {
    const c = document.getElementById('bin');
    if (!c || c.dataset.on) return; c.dataset.on = 'static';
    const ctx = c.getContext('2d'), fs = 16;
    function draw() {
      c.width = innerWidth; c.height = innerHeight;
      ctx.clearRect(0, 0, c.width, c.height); ctx.font = fs + 'px monospace';
      const cols = Math.ceil(c.width / fs), rows = Math.ceil(c.height / fs);
      for (let i = 0; i < cols; i++) {
        let y = -Math.floor(Math.random() * rows);
        while (y < rows) {                                  // a few frozen trails per column, brighter at the head
          const len = 4 + Math.floor(Math.random() * 14);
          for (let k = 0; k < len; k++) {
            const a = 0.05 + 0.25 * (k / len);
            ctx.fillStyle = k === len - 1 && Math.random() < 0.3 ? 'rgba(255,255,255,0.45)' : `rgba(150,150,150,${a})`;
            ctx.fillText(rnd01(), i * fs, (y + k) * fs);
          }
          y += len + 4 + Math.floor(Math.random() * rows * 0.6);
        }
      }
    }
    draw(); addEventListener('resize', draw);
  }

  // binary rain: off on research pages, unless the post asks for it with  rain: on
  function startRain() {
    const c = document.getElementById('bin');
    if (!c || c.dataset.on) return; c.dataset.on = '1';
    const ctx = c.getContext('2d'); let cols, drops, fs = 16;
    function init() {
      c.width = innerWidth; c.height = innerHeight; cols = Math.floor(c.width / fs);
      drops = Array(cols).fill(0).map(() => Math.random() * c.height / fs);
      ctx.clearRect(0, 0, c.width, c.height);
    }
    function step() {
      if (!reduce.matches) {
        ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.globalCompositeOperation = 'source-over'; ctx.font = fs + 'px monospace';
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
  }
})();
