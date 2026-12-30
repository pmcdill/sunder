// Renders the editable content (content/*.json, edited by Ky in /admin) into the pages.
// Runs on Vercel before each deploy (see vercel.json). No dependencies.
// Run locally with: node scripts/build.mjs
//
// Each page has <!-- cms:NAME:start --> / <!-- cms:NAME:end --> markers; everything between
// a pair is rewritten here on every build. Edit that markup in this file, not in the HTML.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, basename, extname } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const json = (p) => JSON.parse(read(p));

// ---------- Photos: web-size copies of everything Ky uploads ----------
// Each upload in assets/uploads/ becomes WebP copies at 800, 1600 and 2400px wide in assets/uploads/web/,
// turned upright and with all metadata (including GPS location) stripped. The pages use those copies
// (srcset, plus the 2400px one for the full-size viewer). The file name carries a hash of the original,
// so replacing a photo under the same name never shows a cached old one.
// On Vercel the originals are then left out of the deployment: they stay in the GitHub repo for the editor,
// but aren't served on the site. Without sharp installed (a plain local run), pages use the originals.
const UPLOADS = 'assets/uploads';
const WIDTHS = [800, 1600, 2400];
const photos = new Map(); // "/assets/uploads/x.jpg" -> { src, srcset, full, width, height }
let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.warn('sharp not installed: pages will use the original photos'); }
if (sharp && existsSync(join(root, UPLOADS))) {
  const out = join(root, UPLOADS, 'web');
  mkdirSync(out, { recursive: true });
  const converted = [];
  for (const file of readdirSync(join(root, UPLOADS))) {
    if (!/\.(jpe?g|png|webp|heic|heif|tiff?|avif)$/i.test(file)) continue;
    const srcPath = join(root, UPLOADS, file);
    try {
      const buf = readFileSync(srcPath);
      const hash = createHash('sha1').update(buf).digest('hex').slice(0, 8);
      const stem = basename(file, extname(file)).replace(/[^\w-]+/g, '-');
      const meta = await sharp(buf).rotate().metadata();
      const upright = (meta.orientation || 1) >= 5 ? { w: meta.height, h: meta.width } : { w: meta.width, h: meta.height };
      const widths = [...new Set(WIDTHS.map((w) => Math.min(w, upright.w)))];
      const made = [];
      for (const w of widths) {
        const name = `${stem}-${hash}-${w}.webp`;
        if (!existsSync(join(out, name))) await sharp(buf).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(join(out, name));
        made.push({ w, url: `/${UPLOADS}/web/${name}` });
      }
      const mid = made.find((m) => m.w >= Math.min(1600, upright.w)) || made[made.length - 1];
      photos.set(`/${UPLOADS}/${file}`, {
        src: mid.url,
        srcset: made.map((m) => `${m.url} ${m.w}w`).join(', '),
        full: made[made.length - 1].url,
        width: mid.w,
        height: Math.round((mid.w * upright.h) / upright.w),
      });
      converted.push(srcPath);
    } catch (e) {
      console.warn(`Could not resize ${file}: ${e.message}. The page will use the original.`);
    }
  }
  if (process.env.VERCEL) for (const p of converted) rmSync(p);
  console.log(`Photos: ${converted.length} resized to WebP${process.env.VERCEL ? '; originals left out of the deployment' : ''}`);
}
// An <img> for an uploaded photo: the web copies when there are some, else the original
function photoImg(path, alt, sizes, extra = '') {
  const p = photos.get(path);
  if (!p) return `<img src="${esc(path)}" alt="${esc(alt)}"${extra}>`;
  return `<img src="${p.src}" srcset="${p.srcset}" sizes="${sizes}" width="${p.width}" height="${p.height}" data-full="${p.full}" alt="${esc(alt)}"${extra}>`;
}

const str = (v) => String(v ?? '').trim();
const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Paragraphs: blank lines in the editor become separate <p> tags
const paras = (text) => String(text ?? '').split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join('\n');
const unquote = (t) => str(t).replace(/^["“]+|["”]+$/g, '').trim();
const curly = (t) => (unquote(t) ? `“${unquote(t)}”` : '');
// Two-colour page titles: the first word is orange, the rest ink ("The work." → <span class="accent">The</span> work.)
const twoTone = (t) => {
  const m = str(t).match(/^(\S+)(?:\s+([\s\S]*))?$/);
  return m ? `<span class="accent">${esc(m[1])}</span>${m[2] ? ' ' + esc(m[2]) : ''}` : '';
};
// Link text for the big green links; the arrow is added here, so drop one if it was typed
const linkText = (t) => esc(str(t).replace(/\s*(→|->)\s*$/, ''));

function replaceBlock(html, name, inner, file) {
  const re = new RegExp(`(<!-- cms:${name}:start -->)[\\s\\S]*?(<!-- cms:${name}:end -->)`, 'g');
  if (!re.test(html)) throw new Error(`Marker cms:${name} missing in ${file}`);
  // A function replacement, so a "$" in the content is never read as a pattern
  return html.replace(re, (_, start, end) => `${start}\n${inner}\n${end}`);
}

function gallery(title, photos, wide) {
  const list = (photos || []).filter((p) => p && p.image);
  const label = wide ? 'Wide project photo' : 'Project photo';
  const slides = list.length
    ? list.map((p) => `<div class="gallery-slide">${photoImg(p.image, p.alt || title, wide ? '(max-width: 1360px) calc(100vw - 48px), 1280px' : '(max-width: 1000px) calc(100vw - 48px), 740px', ' loading="lazy" decoding="async"')}</div>`).join('\n')
    : Array.from({ length: 5 }, (_, i) => `<div class="gallery-slide"><span class="photo-label">${label} ${i + 1} of 5</span></div>`).join('\n');
  return `<div class="gallery${wide ? ' gallery-wide' : ''}" data-title="${esc(title)}">
<div class="photo gallery-frame">
${slides}
</div>
</div>`;
}

function page(file, fill) {
  let html = read(file);
  for (const [name, inner] of Object.entries(fill)) html = replaceBlock(html, name, inner, file);
  writeFileSync(join(root, file), html);
}

// ---------- Business details (every page) ----------
const b = json('content/business.json');
const phone = str(b.phone);
const digits = phone.replace(/\D/g, '');
const tel = digits.length === 10 ? `+1${digits}` : digits.length === 11 && digits[0] === '1' ? `+${digits}` : digits ? `+${digits}` : '';
const email = str(b.email);
const area = str(b.service_area);
const creds = str(b.credentials);
const license = str(b.license).replace(/^#/, '');
const serving = area ? `Serving ${esc(area)}` : '';
const facebook = /^https?:\/\//i.test(str(b.facebook)) ? str(b.facebook) : '';
// "https://www.facebook.com/SunderBend/" → "facebook.com/SunderBend"
const facebookShort = facebook.replace(/^https?:\/\/(www\.|m\.)?/i, '').replace(/\/+$/, '');
const licenseLine = [esc(creds), license ? `License #${esc(license)}` : ''].filter(Boolean).join(' · ');

const shared = {
  navphone: phone ? `<a class="nav-phone" href="tel:${esc(tel)}">${esc(phone)}</a>` : '',
  footer: `<span>${[esc(phone), email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : '', facebook ? `<a href="${esc(facebook)}" rel="noopener">Facebook</a>` : '', serving].filter(Boolean).join(' · ')}</span>
<span>${[licenseLine, `© ${new Date().getFullYear()}`].filter(Boolean).join(' · ')}</span>`,
};

// ---------- Homepage (index.html) ----------
{
  const h = json('content/home.json');
  const hero = h.hero || {};
  const svc = h.services || {};
  const cta = h.cta || {};
  const a = json('content/about.json');

  const photo = a.portrait
    ? `<div class="photo owner-photo">${photoImg(a.portrait, a.portrait_alt || 'Ky, owner of Sunder Construction', '(max-width: 560px) calc(100vw - 48px), 426px', ' loading="lazy" decoding="async"')}</div>`
    : `<div class="photo owner-photo">\n<span class="photo-label">Portrait of Ky</span>\n</div>`;
  const quote = curly(a.quote);

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'GeneralContractor',
    name: 'Sunder Construction LLC',
    url: 'https://sundersunder.com',
    image: 'https://sundersunder.com/assets/og-image.png',
    description: str(hero.intro) || undefined,
    areaServed: area || undefined,
    telephone: tel || undefined,
    email: email || undefined,
    sameAs: facebook ? [facebook] : undefined,
    address: { '@type': 'PostalAddress', addressLocality: 'Bend', addressRegion: 'OR', addressCountry: 'US' },
  };

  page('index.html', {
    ...shared,
    // JSON inside <script>: escape "<" so nothing can close the tag early
    ldjson: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
    hero: `<p class="eyebrow">${esc(hero.eyebrow)}</p>
<h1 class="page-title hero-title"><span class="line"><img class="hero-wordmark" src="/assets/sunder-wordmark.svg" alt="Sunder" width="623" height="108"></span><span class="line line-2">${esc(hero.second_line)}</span></h1>
<p class="lead">${esc(hero.intro)}</p>
${[creds, serving].some(Boolean) ? `<p class="trust">${[esc(creds), serving].filter(Boolean).join(' · ')}</p>\n` : ''}<div class="actions">
<a class="btn btn-primary" href="/contact">${esc(hero.primary_button || 'Request an estimate')}</a>
<a class="btn btn-secondary" href="/projects">${esc(hero.secondary_button || 'See the work')}</a>
</div>`,
    services: `<p class="eyebrow" id="services-title">${esc(svc.eyebrow || 'What we do')}</p>
${(svc.items || []).map((s) => `<div class="svc">
<h2 class="h2">${esc(s.title)}</h2>
<p>${esc(s.text)}</p>
</div>`).join('\n')}`,
    cta: `${str(cta.eyebrow) ? `<p class="eyebrow">${esc(cta.eyebrow)}</p>\n` : ''}<a class="big-link" href="/contact">${linkText(cta.link || 'Let’s talk')} →</a>`,
    about: `<section class="owner">
<div class="wrap" data-reveal>
${photo}
<div class="owner-text">
<p class="eyebrow">${esc(a.eyebrow || 'About Sunder')}</p>
<h2 class="h2 owner-title">${esc(a.heading || 'Meet Ky')}</h2>
${quote ? `<p class="owner-quote">${esc(quote)}</p>\n` : ''}${paras(a.bio)}
</div>
</div>
</section>`,
  });
}

// ---------- Projects page (projects.html) ----------
{
  const p = json('content/projects.json');
  const f = p.featured || {};
  const t = p.testimonial || {};
  const showFeatured = f.show !== false;
  const showQuote = t.show !== false && unquote(t.quote);
  const caption = [t.name ? `<strong>${esc(t.name)}</strong>` : '', esc(t.detail || '')].filter(Boolean).join(' · ');
  const quote = showQuote ? `<figure class="quote">
<blockquote><p>${esc(unquote(t.quote))}</p></blockquote>
${caption ? `<figcaption>${caption}</figcaption>` : ''}
</figure>` : '';
  const project = showFeatured ? `<p class="eyebrow">Featured project</p>
${gallery(f.title || 'Featured project', f.photos, true)}
<div class="featured-meta">
${str(f.title) ? `<h2 class="h2" id="featured-title">${esc(f.title)}</h2>` : ''}
${paras(f.description) || '<p></p>'}
</div>` : '';

  page('projects.html', {
    ...shared,
    hero: `<h1 class="page-title line">${twoTone(p.title || 'The work.')}</h1>
<p class="lead">${esc(p.intro)}</p>`,
    // Green section: the featured project and/or the client quote; left out entirely when both are off
    featured: showFeatured || showQuote
      ? `<section class="slant featured${showFeatured ? '' : ' quote-only'}" ${showFeatured && str(f.title) ? 'aria-labelledby="featured-title"' : showFeatured ? 'aria-label="Featured project"' : 'aria-label="What clients say"'}>
<div class="wrap">
${[project, quote].filter(Boolean).join('\n')}
</div>
</section>`
      : '',
    projects: (p.projects || []).map((x) => {
      const meta = [x.category, x.neighborhood, x.timeline].map(str).filter(Boolean).map(esc).join(' · ');
      return `<article class="project">
${gallery(x.title || 'Project', x.photos, false)}
<div class="project-text">
${meta ? `<p class="project-meta">${meta}</p>\n` : ''}<h2 class="h2">${esc(x.title)}</h2>
${paras(x.description)}
</div>
</article>`;
    }).join('\n'),
    // Image gallery: every photo, uncropped, in a masonry grid; tap one for the full-size viewer.
    // The first GALLERY_FIRST show at once, the rest behind a "Show all" button (all show without JS).
    gallery: (() => {
      const gl = p.gallery || {};
      // Each photo is a path (older saves) or { src, description }
      const list = (gl.photos || [])
        .map((x) => (typeof x === 'string' ? { src: x, text: '' } : { src: x && (x.src || x.image), text: str(x && (x.description || x.caption)) }))
        .filter((x) => x.src);
      if (gl.show === false || !list.length) return '';
      const GALLERY_FIRST = 12;
      const name = str(gl.eyebrow) || 'Gallery';
      // Full-width band in tan-dark (the Contact form's colour); the small label is the section's only heading text
      return `<section class="photo-gallery" aria-label="${esc(name)}">
<div class="wrap">
${str(gl.eyebrow) ? `<p class="eyebrow">${esc(gl.eyebrow)}</p>\n` : ''}<ul class="photo-grid" data-title="${esc(name)}">
${list.map((x, i) => `<li class="grid-item"${i >= GALLERY_FIRST ? ' data-extra' : ''}${x.text ? ` data-caption="${esc(x.text)}"` : ''}><button type="button" class="grid-open" aria-label="View photo ${i + 1} of ${list.length} full size">${photoImg(x.src, x.text || `${name}, photo ${i + 1}`, '(max-width: 640px) calc(50vw - 30px), (max-width: 1000px) calc(33vw - 30px), 420px', ' loading="lazy" decoding="async"')}</button>${x.text ? `<p class="grid-caption" aria-hidden="true">${esc(x.text)}</p>` : ''}</li>`).join('\n')}
</ul>
${list.length > GALLERY_FIRST ? `<button type="button" class="btn btn-secondary grid-more" hidden>Show all ${list.length} photos</button>\n` : ''}</div>
</section>`;
    })(),
    cta: `<a class="big-link" href="/contact">${linkText(p.cta || 'Start yours')} →</a>`,
  });
}

// ---------- Contact page (contact.html) ----------
{
  const c = json('content/contact.json');
  const lines = [
    phone ? `<a href="tel:${esc(tel)}">${esc(phone)}</a>` : '',
    email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : '',
    facebook ? `<a href="${esc(facebook)}" rel="noopener">${esc(facebookShort)}</a>` : '',
    serving ? `<span>${serving}</span>` : '',
    licenseLine ? `<span>${licenseLine}</span>` : '',
  ].filter(Boolean);
  page('contact.html', {
    ...shared,
    contactinfo: `<h1 class="page-title line">${twoTone(c.title || 'Let’s talk.')}</h1>
<p class="lead">${esc(c.intro)}</p>
<div class="contact-lines">
${lines.join('\n')}
</div>`,
    steps: `<p class="eyebrow" id="next-title">${esc(c.steps_eyebrow || 'What happens next')}</p>
<ol class="steps">
${(c.steps || []).map((s, i) => `<li class="step"><span class="step-num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><h2 class="h2">${esc(s.title)}</h2><p>${esc(s.text)}</p></li>`).join('\n')}
</ol>`,
  });
}

// ---------- 404 page: nav phone and footer only ----------
page('404.html', shared);

console.log('Built index, projects, contact and 404 pages from content/');

// On Vercel the project folder is what gets served, so don't publish the build tooling (sharp) with the site
if (process.env.VERCEL) rmSync(join(root, 'node_modules'), { recursive: true, force: true });
