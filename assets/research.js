<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Research</title>
<!-- This page displays the Markdown (.md) files in the research folder. Do not delete it. -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;700&family=Noto+Kufi+Arabic:wght@600;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../assets/research.css?v=4">
<script src="https://cdnjs.cloudflare.com/ajax/libs/marked/12.0.2/marked.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/languages/http.min.js"></script>
</head>
<body data-manual="1">
<canvas id="bin" aria-hidden="true"></canvas>
<main class="page">
  <nav class="topbar">
    <a class="btn" href="../#research">&larr; All research</a>
  </nav>
  <article>
    <header class="post-head">
      <h1 id="title">loading&hellip;</h1>
      <div class="meta"><span data-date></span><span data-read></span></div>
    </header>
    <div class="prose" id="body"><p class="loading">01001100 01001111 01000001 01000100</p></div>
  </article>
  <p class="foot">&gt; 0xmu _</p>
</main>
<script src="../assets/binary.js?v=4"></script>
<script src="../assets/research.js?v=4"></script>
<script>
(async () => {
  const file = new URLSearchParams(location.search).get('p') || '';
  const body = document.getElementById('body'), title = document.getElementById('title');
  // only plain file names inside this folder
  if (!/^[\w.\-]+\.md$/i.test(file)) { title.textContent = 'not found'; body.textContent = ''; return; }
  try {
    const res = await fetch(encodeURIComponent(file), { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    // tolerate a blank first line, a BOM and Windows line endings before the --- block
    let text = (await res.text()).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/^\s+(?=---)/, ''), meta = {};
    const m = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
    if (m) {
      text = text.slice(m[0].length);
      m[1].split('\n').forEach(line => {
        const i = line.indexOf(':'); if (i < 0) return;
        meta[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
      });
    }
    const name = file.replace(/\.md$/i, '');
    const t = meta.title || name.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/[-_]+/g, ' ');
    document.title = t; title.textContent = t;
    const date = meta.date || (name.match(/^\d{4}-\d{2}-\d{2}/) || [''])[0];
    const all = Object.assign({}, meta, { description: meta.description || '', date });
    for (const [n, v] of Object.entries(all)) {
      if (n === 'title') continue;
      const el = document.createElement('meta'); el.name = n; el.content = v; document.head.appendChild(el);
    }
    // language blocks:  :::en ... :::  and  :::ar ... :::  (anything outside them shows in both languages)
    const re = /^:::[ \t]*(en|ar)[ \t]*\n([\s\S]*?)\n:::[ \t]*$/gm;
    let html = '', last = 0, mm;
    while ((mm = re.exec(text))) {
      html += marked.parse(text.slice(last, mm.index));
      const rtl = mm[1] === 'ar';
      html += `<div data-lang="${mm[1]}" lang="${mm[1]}"${rtl ? ' dir="rtl"' : ''}>${marked.parse(mm[2])}</div>`;
      last = re.lastIndex;
    }
    html += marked.parse(text.slice(last));
    if (meta['title-ar']) { title.dataset.titleEn = t; title.dataset.titleAr = meta['title-ar']; }
    body.innerHTML = html;
    window.ResearchPage();
  } catch (e) {
    title.textContent = 'not found';
    body.innerHTML = '<p class="loading">404 &mdash; 00110100 00110000 00110100</p>';
  }
})();
</script>
</body>
</html>
