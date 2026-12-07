// Share pages: one small page per entry, so a link sent by WhatsApp (or anywhere else) shows the
// entry's own title, summary and illustration instead of the Atlas cover. The page sends the reader
// on to index.html#entry/<id> at once.
//
//   e/<id>.html   English     https://dmkafeii-art.github.io/kalvatar-atlas/e/<id>
//   es/<id>.html  Spanish     https://dmkafeii-art.github.io/kalvatar-atlas/es/<id>
//
// Run from the repository root after adding or renaming entries, or changing a title, summary or
// illustration:   node tools/share-pages.mjs
// tests/data-check.mjs fails while the pages are out of date. No dependencies; the site itself
// needs no build step (these pages are plain files, committed like any other).
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, readdirSync, unlinkSync } from 'node:fs';
import vm from 'node:vm';

const SITE = 'https://dmkafeii-art.github.io/kalvatar-atlas/';
const root = new URL('../', import.meta.url).pathname;
const read = f => readFileSync(root + f, 'utf8');
const en = JSON.parse(read('entries.json'));
const es = JSON.parse(read('entries_es.json'));

// The illustration tables in app.js are plain data: read them without running the app.
function table(name) {
  const src = read('app.js'), at = src.search(new RegExp(`const ${name}\\s*=\\s*\\{`));
  if (at < 0) throw Error(`app.js: ${name} not found`);
  // find the closing brace, skipping braces inside strings
  let i = src.indexOf('{', at), depth = 0, quote = null;
  for (; i < src.length; i++) {
    const c = src[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = null; continue; }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) break;
  }
  return vm.runInNewContext('(' + src.slice(src.indexOf('{', at), i + 1) + ')');
}
const illustrations = table('entryIllustrations'), scenes = table('galleryScenes'), houseArt = table('houseRelatedArt');
const byId = Object.fromEntries(en.map(e => [e.id, e]));

const plain = s => String(s ?? '').replace(/\[\[([^|\]]+)\|[^\]]+\]\]/g, '$1').replace(/\s+/g, ' ').trim();
const esc = s => plain(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clip = (s, n) => { s = plain(s); return s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)) + '…'; };

// The picture a reader sees first: the entry's illustration, else its first gallery scene, else the Atlas cover.
export function pictureFor(e, cover = true) {
  const pick = (base, w = 1536, h = 1024, alt = ['', '']) => {
    // WhatsApp drops previews over about 300 KB: use the 960 size, or the 480 one if the 960 is heavier
    const big = base + '-960.webp', small = base + '-480.webp';
    const file = existsSync(root + big) && statSync(root + big).size <= 300 * 1024 ? big : existsSync(root + small) ? small : null;
    if (!file) return null;
    const width = file === big ? 960 : 480;
    return { file, width, height: Math.round(width * h / w), alt };
  };
  // entries.json can carry the illustration itself; app.js's table, when it has one, replaces it
  const own = e.illustration && !illustrations[e.id] ? pick(String(e.illustration.src || '').replace(/-960\.webp$/, ''), e.illustration.width, e.illustration.height, [e.illustration.alt, es[e.id]?.illustration?.alt || e.illustration.alt]) : null;
  if (own) return own;
  const ill = illustrations[e.id];
  if (ill) { const [dir, cap, capEs, filename = e.id, o = {}] = ill; const p = pick(`assets/${dir}/${filename}`, o.width, o.height, [cap, capEs]); if (p) return p; }
  for (const [filename, , , cap, capEs, o = {}] of scenes[e.id] || []) { const p = pick(`assets/${o.directory || 'scenes'}/${filename}`, o.width, o.height, [cap, capEs]); if (p) return p; }
  for (const g of e.gallery || []) { const p = pick(String(g.src || '').replace(/-960\.webp$/, ''), g.width, g.height, [g.alt, g.alt]); if (p) return p; }
  // a noble house without art of its own shows related art (a member's portrait, its seat), as the article does
  if (e.category === 'houses') for (const id of houseArt[e.id] || []) { const p = byId[id] && pictureFor(byId[id], false); if (p) return p; }
  if (!cover) return null;
  return { file: 'assets/og/kalvatar.jpg', width: 1200, height: 630, alt: ['Kalvatar: The Living Atlas', 'Kalvatar: El Atlas Viviente'] };
}

export function page(e, lang) {
  const s = lang === 'es' ? { ...e, ...Object.fromEntries(Object.entries(es[e.id] || {}).filter(([, v]) => v)) } : e;
  const pic = pictureFor(e), dir = lang === 'es' ? 'es' : 'e';
  const title = plain(s.title), summary = clip(s.summary || s.subtitle || '', 200);
  const site = lang === 'es' ? 'Kalvatar: El Atlas Viviente' : 'Kalvatar: The Living Atlas';
  const open = lang === 'es' ? `Abrir ${esc(title)} en el Atlas` : `Open ${esc(title)} in the Atlas`;
  // a Spanish link opens the Atlas in Spanish, unless the reader already chose a language
  const setLang = lang === 'es' ? `try{if(!localStorage.getItem('kalvatar-language-v1'))localStorage.setItem('kalvatar-language-v1','"es"')}catch(e){}` : '';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · ${site}</title>
<meta name="description" content="${esc(summary)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${site}">
<meta property="og:locale" content="${lang === 'es' ? 'es_419' : 'en_US'}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(summary)}">
<meta property="og:url" content="${SITE}${dir}/${e.id}">
<meta property="og:image" content="${SITE}${pic.file}">
<meta property="og:image:width" content="${pic.width}">
<meta property="og:image:height" content="${pic.height}">
<meta property="og:image:alt" content="${esc(pic.alt[lang === 'es' ? 1 : 0] || title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#142b30">
<link rel="canonical" href="${SITE}${dir}/${e.id}">
<link rel="icon" href="../assets/mark.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../assets/icons/apple-touch-icon-180.png">
<script>${setLang}location.replace('../index.html#entry/${e.id}')</script>
<style>body{font:17px/1.6 Georgia,serif;background:#f4efe2;color:#244547;max-width:34rem;margin:12vh auto;padding:0 1.5rem}a{color:#7a5d2f}</style>
</head>
<body>
<h1>${esc(title)}</h1>
<p>${esc(summary)}</p>
<p><a href="../index.html#entry/${e.id}">${open}</a></p>
</body>
</html>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let written = 0, removed = 0;
  for (const [dir, lang] of [['e', 'en'], ['es', 'es']]) {
    mkdirSync(root + dir, { recursive: true });
    const keep = new Set(en.map(e => e.id + '.html'));
    for (const f of readdirSync(root + dir)) if (f.endsWith('.html') && !keep.has(f)) { unlinkSync(root + dir + '/' + f); removed++; }
    for (const e of en) {
      const html = page(e, lang), path = `${root}${dir}/${e.id}.html`;
      if (!existsSync(path) || readFileSync(path, 'utf8') !== html) { writeFileSync(path, html); written++; }
    }
  }
  console.log(`Share pages: ${written} written, ${removed} removed, ${en.length * 2} in all.`);
}
