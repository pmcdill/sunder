# Sunder Construction website

Marketing site for Sunder Construction LLC, a general contractor in Bend, Oregon, specializing in well-crafted, high-quality home remodels and custom carpentry. Three pages: About (`index.html`, served at `/`), Projects (`projects.html`, `/projects`) and Contact (`contact.html`, `/contact`), plus `404.html`.

Built from "version G" of the Sunder design canvas in Claude. Keep changes faithful to that design.

## Stack

- Plain static HTML, CSS and JavaScript. No framework. One small build step (below) fills in the editable content and resizes photos; its only dependency is `sharp` (package.json), and the pages themselves have none.
- Hosted on Vercel. `vercel.json` runs the build, turns on clean URLs (`/projects` serves `projects.html`), sets cache headers and adds basic security headers.

## Site editor (Ky's admin)

- Ky edits at `sundersunder.com/admin` (Sveltia CMS, a Decap-compatible editor, pinned and loaded from unpkg in `admin/index.html`, configured in `admin/config.yml`). It replaced Decap CMS because Decap can only upload one file at a time. He signs in with GitHub as `SunderSunder`, a Write collaborator on `pmcdill/sunder`. What he can edit:
  - `content/home.json`: homepage top (line above the headline, the line under the wordmark, intro, button labels), and the "What we do" services.
  - `content/about.json`: the "Meet Ky" section.
  - `content/projects.json`: the whole Projects page (title, intro, featured project, client quote, project list, image gallery with its label). The image gallery (`gallery.photos`) is a multi-select image field with Sveltia's `fields` option: Ky can pick or drop in many photos at once, each saved as `{ src, description }` (an older plain path string is still read). A description isn't shown in the grid; it shows under the photo in the full-size viewer (`.lb-caption` in projects.html) and is the photo's alt text.
  - `content/contact.json`: the Contact page title, intro and "What happens next" steps. Not the form: its fields map to JobTread.
  - `content/business.json` ("Business details"): phone, email, Facebook page, service area, the "Licensed, bonded & insured" line and license number. These fill every footer (the phone is a tap-to-call link there), the Contact page details, the homepage trust line and the JSON-LD.
- Each save is a commit to `main` (photos go to `assets/uploads/`). Vercel then runs `node scripts/build.mjs`, which writes the content into the pages between `<!-- cms:NAME:start -->` / `<!-- cms:NAME:end -->` markers: `footer` on all four pages; `ldjson`, `hero`, `services`, `about` in index.html; `hero`, `featured` (the whole green section, including the client quote), `projects`, `gallery` in projects.html; `contactinfo` and `steps` in contact.html. The footer year comes from the build date.
- **Photos**: uploads are first shrunk in the browser by the editor (WebP, max 3000px, metadata removed; `media_libraries` in config.yml), so the repo stays small. Then the build turns every file in `assets/uploads/` into upright WebP copies at 800, 1600 and 2400px wide in `assets/uploads/web/` (git-ignored; name includes a hash of the original), with all metadata stripped, including GPS. Pages use them via `srcset`, with `width`/`height` set and the 2400px copy as `data-full` for the viewer. On Vercel (`VERCEL` set) the originals and `node_modules` are deleted from the deployment after the build, so originals live only in the GitHub repo. A local run without `npm install` falls back to the originals.
- Edit the markup inside those markers in `scripts/build.mjs`, not in the HTML: the build overwrites it. Don't remove or rename the markers (the build fails loudly if one is missing). Everything outside them is edited in the HTML as usual. Run `node scripts/build.mjs` locally to preview content changes. To change the phone, email or license yourself, edit `content/business.json` (or use /admin), not the HTML.
- `admin/section-toggles.js` hides a section's other fields while its `show` switch is off. It keys off Sveltia's `data-key-path` (any boolean field named `show` inside an object), so name any new section switch `show`. Don't use Sveltia's built-in `condition` option for this: it deletes a hidden field's content on save.
- Adding an editable field means changing three places: the JSON in `content/`, the field list in `admin/config.yml`, and the rendering in `scripts/build.mjs`.
- GitHub sign-in goes through Paul's shared helper at `https://pmcdill-site-auth.vercel.app` (a separate Vercel project, `pmcdill-site-auth`, shared by all his client sites). Its `ALLOWED_ORIGINS` env var must include `https://sundersunder.com`. If the domain changes, update that variable and `base_url` in `admin/config.yml`.
- All links and asset paths are root-relative (`/css/site.css`, `/projects`), so preview with a server that supports clean URLs: `npx serve .`, or `vercel dev`. A plain `python3 -m http.server` won't resolve `/projects`.

## Files

- `css/tokens.css`: brand design tokens (colours, fonts, spacing, radii). Use these variables; don't hard-code hex values.
- `css/site.css`: all page and component styles, grouped by section.
- `js/site.js`: shared behaviour (sticky nav that compacts on scroll, sliding nav underline, scroll reveals, fixed background spiral, project galleries and lightbox, inline validation messages for the JobTread contact form).
- `assets/`:
  - `sunder-wordmark.svg` is the textured "SUNDER" lettering, used in the nav and as the first line of the About headline.
  - `sunder-mark.png` is a small spiral for the nav, 3x the 35px display height (same crop as `sunder-spiral.svg`'s viewBox, 150 63 718 673). Use it there instead of the 680KB SVG. In the nav it sits inside an inline SVG (`.nav-mark`) that masks it with a thinned copy of the hero's drawing path.
  - `sunder-spiral.svg` is the full spiral artwork, used for the hero reveal and the faint background mark.
  - `sunder-construction-llc.svg` is the footer lockup.
  - `og-image.png` (1200×630) is the social share image. `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png` and `/favicon.ico` are the icons.
  - `sunder-spiral-animated.svg` is a standalone animated version for use elsewhere. The pages don't use it.
- Domain: **sundersunder.com** (DNS at Cloudflare, records set to DNS only; `www` redirects to the bare domain in Vercel). `robots.txt` points to `sitemap.xml`; each page has a canonical URL and absolute `og:` URLs. Add new pages to the sitemap.

The header, nav and footer markup is repeated in each HTML file. If you change one, change all four (including `404.html`).

## Brand

- Colours: orange-light `#bb5727`, orange-dark `#b04325`, orange-mark `#cd6328`, tan-light `#ebddc9` (page background), tan-dark `#dac6a9`, green-light `#a1a281` (accent sections), green-dark `#8d8954`, ink `#2e2119`, ink-muted `#5c4838`.
- Type: display headings are **BD Plakatbau**, always uppercase. Body copy and buttons are **Stymie**; buttons use semibold (600) with letter-spacing .08em. Both are licensed fonts that aren't loaded yet; the site falls back to Bowlby One and Rokkitt (400/600/700) from Google Fonts. To use the real fonts, self-host woff2 files with `@font-face` rules in `css/tokens.css`; the font stacks already list them first. Include a semibold or medium Stymie for the buttons.
- Heading sizes: page titles 64px (44px on phones; the homepage line under the wordmark, "Construction", scales down further with the screen width so it never runs off the edge, see `.hero-title .line-2`), section and project titles 40px, step titles 28px, "Meet Ky" 26px.
- Two-colour headlines: first word orange-dark (`.accent`), the rest ink.
- Buttons: large is 48px tall with 15px text.

## Accessibility rules (WCAG 2.1 AA)

- White text only on the orange colours. Only ink-coloured text on green-light (ink-muted fails there).
- Orange-dark text only at 24px and larger.
- Carousel dots stay at opacity .65 or higher (3:1 against tan).
- Every animation must be disabled under `prefers-reduced-motion: reduce` (see the end of `site.css` and the `reduce` flag in `site.js`).
- Keep visible focus outlines, 44px minimum touch targets and the skip link.

## Design details to preserve

- **Nav**: the spiral mark and wordmark sit side by side at 35px, shrinking together to 26px once you scroll past 64px, and growing back only under 8px. Keep those two thresholds apart (more than the ~30px the nav shrinks by): a single cut-off makes the nav flicker between sizes, because the browser nudges the scroll position when the nav changes height. The nav is 82% tan with blur. No phone number in the nav (removed; it's a tap-to-call link in the footer) and no estimate button (redundant with the Contact link). At 760px and below the links collapse behind a "Menu" button (`.nav-toggle`, in all four pages' header): it opens them as a panel that drops down over the page from the nav (`.nav.is-open`), 18px type, current page underlined in orange; it closes on the button, Escape (focus back to the button), a tap outside, or a link. Without JavaScript the links show as a row instead.
- **Nav logo draw**: on the first page of a visit, the nav's spiral mark draws itself (centre-out stroke, dots pop, then the full texture, about 2.3s). A tiny inline script in each page's `<head>` adds `html.draw-mark` once per browser-tab session (`sessionStorage` key `sunder-mark-drawn`) and never with reduced motion; otherwise the mark shows fully drawn. It was added because the big hero spirals are mostly off-screen on phones. If you change the header, keep the script and the inline SVG in all four pages.
- **Animated hero spiral** (About and Projects; on phones, 760px and below or a screen under 500px tall, i.e. sideways, the homepage one is hidden, Paul's call): an inline SVG that masks the static artwork with a stroked centerline path. The `.sp-*` CSS animations draw it from the center outward, pop in the five dots, then a fill rect completes the edges. It's inline on purpose: an animated SVG loaded via `<img>` only plays once per page, because browsers share one animation clock per image URL.
- **Fixed background spiral** (`.bg-mark`): 7% opacity behind content. On About and Projects it fades in once the first green section has scrolled past (`data-after`; on Projects it falls back to the image gallery band if the featured section is switched off). Contact has none.
- **Green sections** (`.slant`, the name is historical): flat, full width. The angled and scroll-driven angle treatments were tried and removed.
- **Testimonial** (Projects, under the featured project): centred quote on the green with large, soft Georgia quotation marks behind it, opening top-left and closing bottom-right.
- **Image gallery** (Projects, under the project list): a full-width tan-dark band (the Contact form card colour) with only the small label, no heading; uncropped photos in a CSS-columns masonry grid (3 columns, 2 on phones); tapping one opens the full-size viewer, which pages through the whole gallery. The first 12 show, the rest behind a "Show all N photos" button (all show without JavaScript).
- **Full-size photo viewer** (`#lightbox`, a `<dialog>` in projects.html): while open the page behind is locked (`html.lb-lock`) and the viewer takes no browser panning (`touch-action: none`); swipe left/right pages through photos (pointer events in site.js, photo follows the finger); two fingers pinch-zoom up to 5x (the zoomed photo spreads over the whole viewer, `.is-zoomed`), one finger then moves it around, double-tap zooms in or back out; zoom resets on every photo change. No zoom buttons, by request. On phones (760px and below, or under 500px tall = held sideways): title, counter and Close pinned to the top, no arrow buttons (swipe only), solid ink backdrop, description right under the photo; sideways, the bar and description slim down so the photo gets the height. Keep `.site > .lightbox { position: fixed }`: the general `.site > :not(.bg-mark)` rule otherwise makes it scroll with the page.
- **Project photos are never cropped**: galleries and the full-size viewer show each photo at its own shape (tall ones capped at the screen height). Only the striped placeholders use the fixed 3:2 / 21:9 frames. Ky asked for this after uploads were cut off.
- **Motion kept deliberately light**: headline rise-in, section fade-ins, the spiral reveal, the once-per-visit nav logo draw, the nav underline and button press. Photo drift (parallax) was removed for a calmer page; don't add it back.
- **No closing call-to-action box**: the green "Let's talk" / "Start yours" boxes at the bottom of About and Projects were removed (Paul's call); pages end in the footer, and the Contact link in the nav does that job.
- The `.site` root uses `overflow-x: clip` (not `hidden`), which keeps `position: sticky` working.

## Content still to fill in before launch

Phone (541-647-0077), email (build@sundersunder.com), license number (245070) and service area ("Central Oregon") are filled in, in `content/business.json`. Placeholders still in square brackets: "two business days" on Contact, founding year, Ky's quote and portrait, project names, neighborhoods, timelines and descriptions, the client testimonial, and photos.

- **Ky's section, projects, testimonial and photos**: all filled in through `/admin` (see "Site editor"), not by hand in the HTML. A project with no photos shows five striped placeholders. Galleries, dots and the lightbox pick up uploaded photos automatically. Ky can upload photos straight from his phone; the build resizes them.
- **Contact form**: a restyled JobTread web form. Submissions go into Sunder's JobTread account as leads. JobTread's `web-form.js` (loaded at the end of the form) finds the form by `data-jobtread-web-form` and handles submission and the thank-you message (`data-success-message`). Never change the form's `data-*` attributes, the submit button's `data-submit-button`, any field `name`, or the Project type option text: they map to JobTread fields. `site.js` only swaps the browser's validation bubbles for inline messages. If fields change in JobTread, re-copy the embed code and carry the new names and keys over. Send one real test submission after each deploy that touches the form.
- **Email**: build@sundersunder.com is on the domain, so it only receives mail once MX records for sundersunder.com are set up at Cloudflare (Cloudflare Email Routing or Ky's mail provider).
