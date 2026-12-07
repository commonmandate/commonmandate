#!/usr/bin/env node
// Common Mandate static site builder.
// Reads Markdown from content/<lang>/, writes a static multilingual site to dist/.
// Languages listed in config.json but without a content folder are skipped;
// pages missing in a language fall back to English with a "not yet translated" notice.

'use strict';
const fs = require('fs');
const path = require('path');
const { Marked } = require('marked');

const ROOT = __dirname;
const CONTENT = path.join(ROOT, 'content');
const DIST = path.join(ROOT, 'dist');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const DEFAULT = config.defaultLang;

// ---------- helpers ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z]+;/g, '')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-') || 'section';
}

function parseFrontMatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { data: {}, body: src };
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) data[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
  }
  return { data, body: src.slice(m[0].length) };
}

function makeRenderer(toc, anchors = true) {
  const used = new Map();
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading(text, level, raw) {
        // Optional explicit id: "## Heading {#my-id}"
        const custom = raw.match(/\s*\{#([\w-]+)\}\s*$/);
        if (custom) text = text.replace(/\s*\{#[\w-]+\}\s*$/, '');
        let id = custom ? custom[1] : slugify(raw);
        const n = used.get(id) || 0;
        used.set(id, n + 1);
        if (n) id = `${id}-${n}`;
        if (toc && (level === 2 || level === 3)) toc.push({ id, level, text });
        const anchor = anchors && level >= 2 && level <= 3 ? `<a class="anchor" href="#${id}" aria-label="Link to this section">#</a>` : '';
        return `<h${level} id="${id}">${text}${anchor}</h${level}>\n`;
      },
      table(header, body) {
        return `<div class="table-wrap"><table><thead>${header}</thead><tbody>${body}</tbody></table></div>\n`;
      },
    },
  });
  return marked;
}

function readJSON(p, fallback) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return fallback; }
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
}

// ---------- layout ----------
const LOGO = `<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="16" cy="16" r="8.5" fill="none" stroke="currentColor" stroke-width="2.4" opacity=".7"/><circle cx="16" cy="16" r="3.4" fill="var(--accent)"/></svg>`;

function langSwitcher(lang, slug, available) {
  const opts = config.languages.map((l) => {
    const has = available.includes(l.code);
    const href = has ? `../${l.code}/${slug === 'index' ? '' : slug + '.html'}` : null;
    if (l.code === lang) return `<li><span aria-current="true">${esc(l.name)}</span></li>`;
    return has
      ? `<li><a href="${href}" hreflang="${l.code}" lang="${l.code}">${esc(l.name)}</a></li>`
      : `<li><span class="soon" lang="${l.code}">${esc(l.name)}</span></li>`;
  }).join('');
  return `<details class="lang"><summary aria-label="Language">${esc(config.languages.find((l) => l.code === lang).name)}</summary><ul>${opts}</ul></details>`;
}

// Keep the contact address out of the HTML source so simple spam harvesters
// can't collect it. site.js rebuilds a normal mailto link in the browser;
// without JavaScript, readers see "hello [at] example.org".
function protectEmail(html) {
  if (!config.contact) return html;
  const { user, domain } = config.contact;
  const email = `${user}@${domain}`;
  const rev = (x) => x.split('').reverse().join('');
  const span = `<span class="eml" data-u="${rev(user)}" data-d="${rev(domain)}">${user} [at] ${domain.replace(/\./g, ' [dot] ')}</span>`;
  const esc = email.replace(/[.]/g, '\\.');
  return html
    .replace(new RegExp(`<a href="mailto:${esc}">${esc}</a>`, 'g'), span)
    .replace(new RegExp(esc, 'g'), span)
    .replace(new RegExp(`${user} \\[at\\] ${domain.replace(/[.]/g, '\\.')}`, 'g'), span);
}

// Link-preview tags (Open Graph / Twitter) so shared links show a title, text and image.
function socialMeta({ lang, slug, title, description }) {
  const url = `${config.baseUrl}/${lang}/${slug === 'index' ? '' : slug + '.html'}`;
  const img = `${config.baseUrl}/assets/og.png`;
  return `<meta property="og:site_name" content="${esc(config.siteName)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="${lang}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Common Mandate · Open Governance: by all, for all">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}">`;
}

function page({ lang, dir, slug, data, html, toc, strings, available, fallback }) {
  const t = (k) => strings[k] || k;
  const title = slug === 'index' ? `${config.siteName} · ${t('tagline')}` : `${data.title} · ${config.siteName}`;
  const nav = config.nav.map((s) => {
    const href = s === 'index' ? './' : `${s}.html`;
    return `<a href="${href}"${s === slug ? ' aria-current="page"' : ''}>${esc(t('nav.' + s))}</a>`;
  }).join('');
  const alternates = available.map((l) => `<link rel="alternate" hreflang="${l}" href="${config.baseUrl}/${l}/${slug === 'index' ? '' : slug + '.html'}">`).join('');
  const fallbackNote = fallback
    ? `<div class="notice">${esc(t('notTranslated'))} <a href="${config.repoUrl}/blob/main/TRANSLATING.md">${esc(t('helpTranslate'))}</a></div>`
    : data.machine
      ? `<div class="notice">${esc(t('machineTranslated'))} <a href="${config.repoUrl}/blob/main/TRANSLATING.md">${esc(t('helpReview'))}</a></div>`
      : '';

  let main;
  if (data.layout === 'paper' && toc.length) {
    const tocHtml = toc.map((h) => `<li class="l${h.level}"><a href="#${h.id}">${h.text.replace(/<[^>]+>/g, '')}</a></li>`).join('');
    main = `<div class="paper"><nav class="toc" aria-label="${esc(t('contents'))}"><details open><summary>${esc(t('contents'))}</summary><ol>${tocHtml}</ol></details></nav><article class="prose">${fallbackNote}${html}</article></div>`;
  } else if (data.layout === 'home') {
    main = `<div class="home">${fallbackNote}${html}</div>`;
  } else {
    main = `<article class="prose">${fallbackNote}${html}</article>`;
  }

  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(data.description || t('tagline'))}">
${socialMeta({ lang, slug, title: slug === 'index' ? `${config.siteName} · ${t('tagline')}` : (data.title || config.siteName), description: data.description || t('tagline') })}
<meta name="theme-color" content="#0e5e63">
${alternates}
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../assets/style.css">
<script>try{var m=localStorage.getItem('theme');if(m)document.documentElement.dataset.theme=m}catch(e){}</script>
</head>
<body class="layout-${data.layout || 'page'}">
<a class="skip" href="#main">${esc(t('skip'))}</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="./">${LOGO}<span>${config.siteName}</span></a>
    <button class="menu-btn" aria-expanded="false" aria-controls="site-nav">${esc(t('menu'))}</button>
    <nav id="site-nav" class="site-nav">${nav}</nav>
    <div class="header-tools">
      ${langSwitcher(lang, slug, available)}
      <button class="theme-btn" type="button" aria-label="${esc(t('theme'))}" title="${esc(t('theme'))}"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 2a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button>
    </div>
  </div>
</header>
<main id="main" class="wrap">
${main}
</main>
<footer class="site-footer">
  <div class="wrap footer-inner">
    <p><strong>${config.siteName}</strong> · ${esc(t('tagline'))}</p>
    <p>${t('footer.license')}</p>
    <p><a href="${config.repoUrl}">${esc(t('footer.source'))}</a> · <a href="contribute.html">${esc(t('nav.contribute'))}</a> · <a href="about.html">${esc(t('nav.about'))}</a></p>
    <p class="muted">${esc(t('footer.privacy'))}</p>
  </div>
</footer>
<script src="../assets/site.js"></script>
</body>
</html>
`;
}

function deck({ lang, dir, data, body, strings }) {
  const t = (k) => strings[k] || k;
  const slides = body.split(/^---\s*$/m).map((s) => s.trim()).filter(Boolean);
  const sections = slides.map((src, i) => {
    let cls = '';
    src = src.replace(/^<!--\s*class:\s*([\w\s-]+?)\s*-->\s*/, (_, c) => { cls = c; return ''; });
    const html = makeRenderer(null, false).parse(src);
    return `<section class="slide ${cls}" data-n="${i + 1}"><div class="slide-inner">${html}</div></section>`;
  }).join('\n');
  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(data.title)} · ${config.siteName}</title>
<meta name="description" content="${esc(data.description || '')}">
${socialMeta({ lang, slug: 'presentation', title: data.title, description: data.description || '' })}
<link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../assets/deck.css">
</head>
<body>
<a class="deck-exit" href="./" title="${esc(t('deck.exit'))} (Esc)"><span aria-hidden="true">${dir === 'rtl' ? '→' : '←'}</span> ${esc(t('deck.exit'))}</a>
<div class="deck" aria-live="polite">
${sections}
</div>
<div class="deck-ui">
  <div class="deck-progress"><span></span></div>
  <div class="deck-controls">
    <button type="button" data-act="prev" aria-label="${esc(t('deck.prev'))}">‹</button>
    <span class="deck-count"></span>
    <button type="button" data-act="next" aria-label="${esc(t('deck.next'))}">›</button>
    <button type="button" data-act="full" aria-label="${esc(t('deck.fullscreen'))}" title="${esc(t('deck.fullscreen'))} (F)">⛶</button>
  </div>
</div>
<p class="deck-hint">${esc(t('deck.hint'))}</p>
<script src="../assets/deck.js"></script>
</body>
</html>
`;
}

// ---------- build ----------
function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  copyDir(path.join(ROOT, 'assets'), path.join(DIST, 'assets'));

  const available = config.languages.map((l) => l.code).filter((c) => fs.existsSync(path.join(CONTENT, c)));
  const baseStrings = readJSON(path.join(CONTENT, DEFAULT, 'strings.json'), {});
  const pages = fs.readdirSync(path.join(CONTENT, DEFAULT)).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''));
  const sitemap = [];

  for (const lang of available) {
    const meta = config.languages.find((l) => l.code === lang);
    const strings = { ...baseStrings, ...readJSON(path.join(CONTENT, lang, 'strings.json'), {}) };
    const outDir = path.join(DIST, lang);
    fs.mkdirSync(outDir, { recursive: true });

    for (const slug of pages) {
      const own = path.join(CONTENT, lang, slug + '.md');
      const fallback = !fs.existsSync(own);
      const src = fs.readFileSync(fallback ? path.join(CONTENT, DEFAULT, slug + '.md') : own, 'utf8');
      const { data, body } = parseFrontMatter(src);
      let out;
      if (data.layout === 'deck') {
        out = deck({ lang, dir: meta.dir, data, body, strings });
      } else {
        const toc = [];
        const html = makeRenderer(toc).parse(body);
        out = page({ lang, dir: meta.dir, slug, data, html, toc, strings, available, fallback });
      }
      fs.writeFileSync(path.join(outDir, slug === 'index' ? 'index.html' : slug + '.html'), protectEmail(out));
      sitemap.push(`${config.baseUrl}/${lang}/${slug === 'index' ? '' : slug + '.html'}`);
    }
  }

  // Root: send visitors to their language if available, else the default.
  const langList = JSON.stringify(available);
  fs.writeFileSync(path.join(DIST, 'index.html'), `<!doctype html>
<html lang="${DEFAULT}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${config.siteName} · Open Governance: by all, for all</title>
<meta name="description" content="An open-source, step-by-step blueprint for democracies where citizens decide what is needed and how, and every coin of public money is visible.">
${socialMeta({ lang: DEFAULT, slug: 'index', title: `${config.siteName} · Open Governance: by all, for all`, description: 'An open-source, step-by-step blueprint for democracies where citizens decide what is needed and how, and every coin of public money is visible.' }).split(`${config.baseUrl}/${DEFAULT}/"`).join(`${config.baseUrl}/"`)}
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="assets/style.css">
<script>(function(){var a=${langList},d="${DEFAULT}",p=(navigator.languages||[navigator.language||d]);for(var i=0;i<p.length;i++){var c=String(p[i]).slice(0,2).toLowerCase();if(a.indexOf(c)>-1){d=c;break}}location.replace(d+"/")})();</script>
<noscript><meta http-equiv="refresh" content="0; url=${DEFAULT}/"></noscript>
</head><body><main class="wrap prose"><p><a href="${DEFAULT}/">${config.siteName}</a></p></main></body></html>
`);

  fs.writeFileSync(path.join(DIST, '404.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Not found · ${config.siteName}</title><link rel="stylesheet" href="/assets/style.css"></head><body><main class="wrap prose" style="padding:4rem 0"><h1>Page not found</h1><p><a href="/">Go to the ${config.siteName} home page</a></p></main></body></html>\n`);
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${config.baseUrl}/sitemap.xml\n`);
  fs.writeFileSync(path.join(DIST, '.nojekyll'), '');

  console.log(`Built ${pages.length} pages × ${available.length} language(s): ${available.join(', ')} → dist/`);
}

build();
