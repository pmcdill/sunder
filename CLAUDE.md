# Sunder Construction website

Marketing site for Sunder Construction LLC, a general contractor in Bend, Oregon, specializing in well-crafted, high-quality home remodels and custom carpentry. Three pages: About (`index.html`, served at `/`), Projects (`projects.html`, `/projects`) and Contact (`contact.html`, `/contact`), plus `404.html`.

Built from "version G" of the Sunder design canvas in Claude. Keep changes faithful to that design.

## Stack

- Plain static HTML, CSS and JavaScript. No build step, no framework, no dependencies.
- Hosted on Vercel. `vercel.json` turns on clean URLs (`/projects` serves `projects.html`), sets cache headers and adds basic security headers.
- All links and asset paths are root-relative (`/css/site.css`, `/projects`), so preview with a server that supports clean URLs: `npx serve .`, or `vercel dev`. A plain `python3 -m http.server` won't resolve `/projects`.

## Files

- `css/tokens.css`: brand design tokens (colours, fonts, spacing, radii). Use these variables; don't hard-code hex values.
- `css/site.css`: all page and component styles, grouped by section.
- `js/site.js`: shared behaviour (sticky nav that compacts on scroll, sliding nav underline, scroll reveals, fixed background spiral, project galleries and lightbox, inline validation messages for the JobTread contact form).
- `assets/`:
  - `sunder-wordmark.svg` is the textured "SUNDER" lettering, used in the nav and as the first line of the About headline.
  - `sunder-mark.png` is a small spiral for the nav, 3x the 35px display height. Use it there instead of the 680KB SVG.
  - `sunder-spiral.svg` is the full spiral artwork, used for the hero reveal and the faint background mark.
  - `sunder-construction-llc.svg` is the footer lockup.
  - `og-image.png` (1200×630) is the social share image. `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png` and `/favicon.ico` are the icons.
  - `sunder-spiral-animated.svg` is a standalone animated version for use elsewhere. The pages don't use it.
- Domain: **sundersunder.com** (DNS at Cloudflare, records set to DNS only; `www` redirects to the bare domain in Vercel). `robots.txt` points to `sitemap.xml`; each page has a canonical URL and absolute `og:` URLs. Add new pages to the sitemap.

The header, nav and footer markup is repeated in each HTML file. If you change one, change all four (including `404.html`).

## Brand

- Colours: orange-light `#bb5727`, orange-dark `#b04325`, orange-mark `#cd6328`, tan-light `#ebddc9` (page background), tan-dark `#dac6a9`, green-light `#a1a281` (accent sections), green-dark `#8d8954`, ink `#2e2119`, ink-muted `#5c4838`.
- Type: display headings are **BD Plakatbau**, always uppercase. Body copy and buttons are **Stymie**; buttons use semibold (600) with letter-spacing .08em. Both are licensed fonts that aren't loaded yet; the site falls back to Bowlby One and Rokkitt (400/600/700) from Google Fonts. To use the real fonts, self-host woff2 files with `@font-face` rules in `css/tokens.css`; the font stacks already list them first. Include a semibold or medium Stymie for the buttons.
- Heading sizes: page titles 64px (44px on phones), section and project titles 40px, step titles 28px, "Meet Ky" 26px.
- Two-colour headlines: first word orange-dark (`.accent`), the rest ink.
- Buttons: large is 48px tall with 15px text; the nav button (`.btn-md`) is 40px with 14px text and shrinks to 36px/13px when the nav compacts.

## Accessibility rules (WCAG 2.1 AA)

- White text only on the orange colours. Only ink-coloured text on green-light (ink-muted fails there).
- Orange-dark text only at 24px and larger.
- Carousel dots stay at opacity .65 or higher (3:1 against tan).
- Every animation must be disabled under `prefers-reduced-motion: reduce` (see the end of `site.css` and the `reduce` flag in `site.js`).
- Keep visible focus outlines, 44px minimum touch targets and the skip link.

## Design details to preserve

- **Nav**: the spiral mark and wordmark sit side by side at 35px, shrinking together to 26px after 16px of scroll. The nav is 82% tan with blur. On phones a tap-to-call number appears and the estimate button hides. Contact has no nav button.
- **Animated hero spiral** (About and Projects): an inline SVG that masks the static artwork with a stroked centerline path. The `.sp-*` CSS animations draw it from the center outward, pop in the five dots, then a fill rect completes the edges. It's inline on purpose: an animated SVG loaded via `<img>` only plays once per page, because browsers share one animation clock per image URL.
- **Fixed background spiral** (`.bg-mark`): 7% opacity behind content. On About and Projects it fades in once the first green section (`data-after=".slant"`) has scrolled past. Contact has none.
- **Green sections** (`.slant`, the name is historical): flat, full width. The angled and scroll-driven angle treatments were tried and removed.
- **Testimonial** (Projects, under the featured project): centred quote on the green with large, soft Georgia quotation marks behind it, opening top-left and closing bottom-right.
- **Motion kept deliberately light**: headline rise-in, section fade-ins, the spiral reveal, the nav underline and button press. Photo drift (parallax) was removed for a calmer page; don't add it back.
- The `.site` root uses `overflow-x: clip` (not `hidden`), which keeps `position: sticky` working.

## Content still to fill in before launch

Placeholders are in square brackets: phone, email, service area, license number (if Sunder is licensed in Oregon, the CCB requires it on advertising, websites included, so write it as "CCB #"), founding year, state, Ky's quote and portrait, project names, neighborhoods, timelines and descriptions, the client testimonial, and photos.

- **Photos**: in `projects.html`, replace each placeholder `.gallery-slide` with `<div class="gallery-slide"><img src="..." alt="..." data-full="large.jpg"></div>`. Dots and the lightbox pick them up automatically. Export photos as WebP or JPEG at about 1600px wide (2400px for the `data-full` versions). For Ky's portrait, put an `<img>` inside the `.owner-photo` box with `width:100%;height:100%;object-fit:cover`.
- **Contact form**: a restyled JobTread web form. Submissions go into Sunder's JobTread account as leads. JobTread's `web-form.js` (loaded at the end of the form) finds the form by `data-jobtread-web-form` and handles submission and the thank-you message (`data-success-message`). Never change the form's `data-*` attributes, the submit button's `data-submit-button`, any field `name`, or the Project type option text: they map to JobTread fields. `site.js` only swaps the browser's validation bubbles for inline messages. If fields change in JobTread, re-copy the embed code and carry the new names and keys over. Send one real test submission after each deploy that touches the form.
- **Phone links**: the `tel:` and `mailto:` links on every page use dummy values.
