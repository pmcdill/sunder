// Renders the editable content (content/*.json, edited by Ky in /admin) into the pages.
// Runs on Vercel before each deploy (see vercel.json). No dependencies.
// Run locally with: node scripts/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Paragraphs: blank lines in the editor become separate <p> tags
const paras = (text) => String(text ?? '').split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join('\n');
const curly = (t) => {
  const s = String(t ?? '').trim().replace(/^["“]+|["”]+$/g, '');
  return s ? `“${s}”` : '';
};

function replaceBlock(html, name, inner, file) {
  const re = new RegExp(`(<!-- cms:${name}:start -->)[\\s\\S]*?(<!-- cms:${name}:end -->)`);
  if (!re.test(html)) throw new Error(`Marker cms:${name} missing in ${file}`);
  return html.replace(re, `$1\n${inner}\n$2`);
}

function gallery(title, photos, wide) {
  const list = (photos || []).filter((p) => p && p.image);
  const label = wide ? 'Wide project photo' : 'Project photo';
  const slides = list.length
    ? list.map((p) => `<div class="gallery-slide"><img src="${esc(p.image)}" alt="${esc(p.alt || title)}" loading="lazy" decoding="async"></div>`).join('\n')
    : Array.from({ length: 5 }, (_, i) => `<div class="gallery-slide"><span class="photo-label">${label} ${i + 1} of 5</span></div>`).join('\n');
  return `<div class="gallery${wide ? ' gallery-wide' : ''}" data-title="${esc(title)}">
<div class="photo gallery-frame">
${slides}
</div>
</div>`;
}

// ---------- About Sunder (index.html) ----------
{
  const a = json('content/about.json');
  const photo = a.portrait
    ? `<div class="photo owner-photo"><img src="${esc(a.portrait)}" alt="${esc(a.portrait_alt || 'Ky, owner of Sunder Construction')}" loading="lazy" decoding="async"></div>`
    : `<div class="photo owner-photo">\n<span class="photo-label">Portrait of Ky</span>\n</div>`;
  const quote = curly(a.quote);
  const inner = `<section class="owner">
<div class="wrap" data-reveal>
${photo}
<div class="owner-text">
<p class="eyebrow">${esc(a.eyebrow || 'About Sunder')}</p>
<h2 class="h2 owner-title">${esc(a.heading || 'Meet Ky')}</h2>
${quote ? `<p class="owner-quote">${esc(quote)}</p>\n` : ''}${paras(a.bio)}
</div>
</div>
</section>`;
  let html = read('index.html');
  html = replaceBlock(html, 'about', inner, 'index.html');
  writeFileSync(join(root, 'index.html'), html);
}

// ---------- Projects page (projects.html) ----------
{
  const p = json('content/projects.json');
  let html = read('projects.html');
  html = replaceBlock(html, 'intro', `<p class="lead">${esc(p.intro)}</p>`, 'projects.html');

  const f = p.featured || {};
  const t = p.testimonial || {};
  const showFeatured = f.show !== false;
  const showQuote = t.show !== false && t.quote;
  const caption = [t.name ? `<strong>${esc(t.name)}</strong>` : '', esc(t.detail || '')].filter(Boolean).join(' · ');
  const quote = showQuote ? `<figure class="quote">
<blockquote><p>${esc(String(t.quote).trim().replace(/^["“]+|["”]+$/g, ''))}</p></blockquote>
${caption ? `<figcaption>${caption}</figcaption>` : ''}
</figure>` : '';
  const project = showFeatured ? `<p class="eyebrow">Featured project</p>
${gallery(f.title || 'Featured project', f.photos, true)}
<div class="featured-meta">
<h2 class="h2" id="featured-title">${esc(f.title)}</h2>
${paras(f.description) || '<p></p>'}
</div>` : '';
  // Green section: the featured project and/or the client quote; left out entirely when both are off
  const featured = showFeatured || showQuote
    ? `<section class="slant featured${showFeatured ? '' : ' quote-only'}" ${showFeatured ? 'aria-labelledby="featured-title"' : 'aria-label="What clients say"'}>
<div class="wrap">
${[project, quote].filter(Boolean).join('\n')}
</div>
</section>`
    : '';
  html = replaceBlock(html, 'featured', featured, 'projects.html');

  const items = (p.projects || []).map((x) => {
    const meta = [x.category, x.neighborhood, x.timeline].map((v) => String(v ?? '').trim()).filter(Boolean).map(esc).join(' · ');
    return `<article class="project">
${gallery(x.title || 'Project', x.photos, false)}
<div class="project-text">
${meta ? `<p class="project-meta">${meta}</p>\n` : ''}<h2 class="h2">${esc(x.title)}</h2>
${paras(x.description)}
</div>
</article>`;
  }).join('\n');
  html = replaceBlock(html, 'projects', items, 'projects.html');
  writeFileSync(join(root, 'projects.html'), html);
}

console.log('Built index.html and projects.html from content/');
