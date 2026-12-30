/* Sunder site behaviour: sticky nav, nav underline, scroll reveals,
   background spiral, project galleries + lightbox, contact form.
   No dependencies. Every effect is skipped when the visitor prefers reduced motion. */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.remove('no-js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- Nav: compact on scroll + sliding underline ---------- */
  var nav = $('.nav');
  var links = $('.nav-links');
  var ul = $('.nav-ul');
  function moveUnderline(a) {
    if (!ul || !a) return;
    ul.style.left = a.offsetLeft + 'px';
    ul.style.width = a.offsetWidth + 'px';
    ul.style.opacity = '1';
  }
  function underlineHome() { moveUnderline($('.nav-links a[aria-current="page"]')); }
  if (links) {
    $$('a', links).forEach(function (a) {
      a.addEventListener('mouseenter', function () { moveUnderline(a); });
      a.addEventListener('focus', function () { moveUnderline(a); });
    });
    links.addEventListener('mouseleave', underlineHome);
    links.addEventListener('focusout', function (e) { if (!links.contains(e.relatedTarget)) underlineHome(); });
    // Wait for web fonts so link widths are final
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(underlineHome);
    window.addEventListener('resize', underlineHome);
  }

  /* ---------- Background spiral: on from load, or after the first green section ---------- */
  var bg = $('.bg-mark');
  var trigger = bg && bg.dataset.after ? $(bg.dataset.after) : null;

  function onScroll() {
    var y = window.scrollY || doc.scrollTop || 0;
    // Two thresholds, not one: compacting shrinks the nav by ~30px, which moves the page under it and makes the
    // browser nudge the scroll position. With a single cut-off that nudge flips the nav back and forth every
    // frame (the "fuzzy logo" flicker). Compact past 64px, expand only near the very top; the gap is wider
    // than the size change, so the nudge can't cross back over.
    if (nav) {
      var compact = nav.classList.contains('is-compact');
      if (!compact && y > 64) nav.classList.add('is-compact');
      else if (compact && y < 8) nav.classList.remove('is-compact');
    }
    if (bg) bg.classList.toggle('is-on', trigger ? trigger.getBoundingClientRect().bottom < window.innerHeight : true);
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; onScroll(); });
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Scroll reveal ---------- */
  var revealEls = $$('[data-reveal] > *, .svc, .project');
  if (!reduce && 'IntersectionObserver' in window) {
    revealEls.forEach(function (el) { el.classList.add('reveal'); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var i = [].indexOf.call(en.target.parentNode.children, en.target);
        en.target.style.transitionDelay = (Math.min(i, 6) * 80) + 'ms';
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Galleries + lightbox ---------- */
  var ICON_PREV = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
  var ICON_NEXT = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>';
  var ICON_EXPAND = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>';

  var lb = $('#lightbox');
  var lbState = null; // { gallery, index }
  var zoom = { s: 1, x: 0, y: 0 }; // pinch zoom in the viewer (scale, offset in px); reset for each photo

  function setupGallery(g) {
    var title = g.dataset.title || 'Project';
    var frame = $('.gallery-frame', g);
    var slides = $$('.gallery-slide', g);
    var n = slides.length;
    if (!frame || !n) return;
    g._index = 0;

    var expand = document.createElement('button');
    expand.type = 'button';
    expand.className = 'expand';
    expand.title = 'View full size';
    expand.setAttribute('aria-label', 'View ' + title + ' photos full size');
    expand.innerHTML = ICON_EXPAND;
    frame.appendChild(expand);

    var controls = document.createElement('div');
    controls.className = 'gallery-controls';
    controls.innerHTML = '<button type="button" class="arrow" aria-label="Previous photo">' + ICON_PREV + '</button>' +
      '<div class="gallery-dots" role="group" aria-label="' + title + ' photos"></div>' +
      '<button type="button" class="arrow" aria-label="Next photo">' + ICON_NEXT + '</button>';
    g.appendChild(controls);
    var dotsWrap = $('.gallery-dots', controls);
    var dots = slides.map(function (_, k) {
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'dot';
      d.setAttribute('aria-label', 'Show photo ' + (k + 1) + ' of ' + n);
      d.addEventListener('click', function () { show(k); });
      dotsWrap.appendChild(d);
      return d;
    });

    function show(k) {
      g._index = (k + n) % n;
      slides.forEach(function (s, i) { s.hidden = i !== g._index; });
      dots.forEach(function (d, i) { d.setAttribute('aria-pressed', i === g._index ? 'true' : 'false'); });
    }
    g._show = show;
    var arrows = $$('.arrow', controls);
    arrows[0].addEventListener('click', function () { show(g._index - 1); });
    arrows[1].addEventListener('click', function () { show(g._index + 1); });
    expand.addEventListener('click', function () { openLightbox(g); });
    show(0);
  }

  // Photos the viewer pages through: carousel slides, or the image gallery's grid items
  function itemsOf(g) { return $$('.gallery-slide, .grid-item', g); }
  function renderLightbox() {
    var g = lbState.gallery, slides = itemsOf(g), n = slides.length, k = lbState.index;
    zoom = { s: 1, x: 0, y: 0 };
    lb.classList.remove('is-zoomed');
    $('.lb-title', lb).textContent = g.dataset.title || 'Project';
    $('.lb-counter', lb).textContent = 'Photo ' + (k + 1) + ' of ' + n;
    // Gallery photos can carry a description (data-caption): shown under the photo
    var caption = slides[k] && slides[k].getAttribute('data-caption'), capEl = $('.lb-caption', lb);
    if (capEl) { capEl.textContent = caption || ''; capEl.hidden = !caption; }
    var photo = $('.lb-photo', lb);
    var slide = slides[k];
    var img = $('img', slide);
    // Photos keep their own shape; placeholders use the gallery's frame shape
    // (a slide not viewed yet hasn't loaded, so fall back to the width/height the build wrote)
    var w = img && (img.naturalWidth || +img.getAttribute('width')), h = img && (img.naturalHeight || +img.getAttribute('height'));
    photo.style.aspectRatio = w && h ? w + ' / ' + h : g.classList.contains('gallery-wide') ? '21 / 9' : '3 / 2';
    if (img) {
      photo.innerHTML = '';
      // A fresh image at full size (the 2400px web copy when the build made one)
      var big = new Image();
      big.alt = img.alt;
      big.decoding = 'async';
      big.src = img.dataset.full || img.currentSrc || img.src;
      big.style.objectFit = 'contain';
      photo.appendChild(big);
    } else {
      var label = $('.photo-label', slide);
      photo.innerHTML = '<span class="photo-label">Full-size ' + (label ? label.textContent.toLowerCase() : 'photo') + '</span>';
    }
  }
  function openLightbox(g) {
    if (!lb) return;
    lbState = { gallery: g, index: g._index, opener: document.activeElement };
    renderLightbox();
    // Lock the page behind the viewer so a vertical drag doesn't scroll it
    // (and make sure opening it never moves the page behind)
    var y = window.scrollY;
    lbState.scrollY = y;
    document.documentElement.classList.add('lb-lock');
    if (lb.showModal) lb.showModal(); else lb.setAttribute('open', '');
    $('.lb-close', lb).focus({ preventScroll: true });
    if (window.scrollY !== y) window.scrollTo(0, y);
  }
  function stepLightbox(d) {
    var n = itemsOf(lbState.gallery).length;
    lbState.index = (lbState.index + d + n) % n;
    if (lbState.gallery._show) lbState.gallery._show(lbState.index);
    renderLightbox();
  }
  function closeLightbox() {
    if (lb.close) lb.close(); else lb.removeAttribute('open');
  }
  if (lb) {
    $('.lb-close', lb).addEventListener('click', closeLightbox);
    $('.lb-prev', lb).addEventListener('click', function () { stepLightbox(-1); });
    $('.lb-next', lb).addEventListener('click', function () { stepLightbox(1); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    });
    // Touch gestures in the viewer (touch and pen; there are no arrows on phones):
    // - one finger left/right: next/previous photo (the photo follows the finger, then slides off or springs back)
    // - two fingers: pinch to zoom, up to 5x, around the point between the fingers
    // - one finger while zoomed: move around the photo; double-tap: zoom in there, or back out
    var lbPhoto = $('.lb-photo', lb);
    var pts = {}, gesture = null, lastTap = null;
    function setShift(x, animate) {
      lbPhoto.style.transition = animate && !reduce ? 'transform .18s ease-out' : 'none';
      lbPhoto.style.transform = x ? 'translateX(' + x + 'px)' : '';
    }
    function zoomImg() { return $('img', lbPhoto); }
    function boxCenter() { var r = lbPhoto.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r }; }
    function applyZoom(animate) {
      var img = zoomImg(); if (!img) return;
      img.style.transition = animate && !reduce ? 'transform .2s ease-out' : 'none';
      img.style.transform = zoom.s > 1 ? 'translate(' + zoom.x + 'px,' + zoom.y + 'px) scale(' + zoom.s + ')' : '';
      lb.classList.toggle('is-zoomed', zoom.s > 1);
    }
    function resetZoom(animate) { zoom = { s: 1, x: 0, y: 0 }; applyZoom(animate); }
    // Keep the zoomed photo covering the screen edge to edge (never dragged off into empty space)
    function clampZoom() {
      var img = zoomImg(); if (!img) return;
      zoom.s = Math.min(5, Math.max(1, zoom.s));
      var c = boxCenter(), nw = img.naturalWidth || c.r.width, nh = img.naturalHeight || c.r.height;
      var fit = Math.min(c.r.width / nw, c.r.height / nh), cw = nw * fit * zoom.s, ch = nh * fit * zoom.s;
      var vw = lb.clientWidth, vh = lb.clientHeight;
      zoom.x = cw <= vw ? 0 : Math.min(cw / 2 - c.x, Math.max(vw - c.x - cw / 2, zoom.x));
      zoom.y = ch <= vh ? 0 : Math.min(ch / 2 - c.y, Math.max(vh - c.y - ch / 2, zoom.y));
    }
    function startPinch() {
      var ids = Object.keys(pts), a = pts[ids[0]], b = pts[ids[1]], c = boxCenter();
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      // the spot on the photo under the fingers stays under them as they spread or move
      gesture = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, s0: zoom.s,
        ux: (mx - c.x - zoom.x) / zoom.s, uy: (my - c.y - zoom.y) / zoom.s };
    }
    function startOne(id, x, y) {
      gesture = zoom.s > 1 ? { type: 'pan', id: id, x: x, y: y, x0: zoom.x, y0: zoom.y, moved: false }
        : { type: 'swipe', id: id, x: x, y: y, dx: 0, horiz: null, moved: false };
    }
    function tap(x, y) {
      var now = Date.now();
      if (lastTap && now - lastTap.t < 320 && Math.hypot(x - lastTap.x, y - lastTap.y) < 40) {
        lastTap = null;
        if (zoom.s > 1) { resetZoom(true); return; }
        var c = boxCenter();
        zoom = { s: 2.5, x: (x - c.x) * -1.5, y: (y - c.y) * -1.5 };
        clampZoom(); applyZoom(true);
      } else lastTap = { t: now, x: x, y: y };
    }
    lb.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' || e.target.closest('.lb-bar, .lb-btn') || !zoomImg()) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var n = Object.keys(pts).length;
      if (n === 2) {
        if (gesture && gesture.type === 'swipe') setShift(0, true);
        lastTap = null;
        startPinch();
      } else if (n === 1) startOne(e.pointerId, e.clientX, e.clientY);
    });
    lb.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !gesture) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (gesture.type === 'pinch') {
        var ids = Object.keys(pts); if (ids.length < 2) return;
        var a = pts[ids[0]], b = pts[ids[1]], c = boxCenter();
        zoom.s = Math.min(5, Math.max(.8, gesture.s0 * Math.hypot(a.x - b.x, a.y - b.y) / gesture.d0));
        zoom.x = (a.x + b.x) / 2 - c.x - gesture.ux * zoom.s;
        zoom.y = (a.y + b.y) / 2 - c.y - gesture.uy * zoom.s;
        if (zoom.s >= 1) clampZoom();
        var img = zoomImg(); img.style.transition = 'none';
        img.style.transform = 'translate(' + zoom.x + 'px,' + zoom.y + 'px) scale(' + zoom.s + ')';
        lb.classList.add('is-zoomed');
        return;
      }
      if (e.pointerId !== gesture.id) return;
      var dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) gesture.moved = true;
      if (gesture.type === 'pan') {
        zoom.x = gesture.x0 + dx; zoom.y = gesture.y0 + dy;
        clampZoom(); applyZoom(false);
        return;
      }
      if (gesture.horiz === null && gesture.moved) gesture.horiz = Math.abs(dx) > Math.abs(dy);
      if (!gesture.horiz) return;
      gesture.dx = dx;
      setShift(dx, false);
    });
    function endPointer(e) {
      if (!pts[e.pointerId]) return;
      delete pts[e.pointerId];
      var g = gesture, left = Object.keys(pts);
      if (!g) return;
      if (g.type === 'pinch') {
        if (zoom.s < 1.05) resetZoom(true); else { clampZoom(); applyZoom(true); }
        // a finger still down carries on as a pan (or nothing, if the photo is back at full view)
        if (left.length === 1 && zoom.s > 1) startOne(+left[0], pts[left[0]].x, pts[left[0]].y);
        else gesture = null;
        return;
      }
      if (e.pointerId !== g.id) return;
      gesture = null;
      if (!g.moved && e.type === 'pointerup') { if (g.type === 'swipe') setShift(0, false); tap(e.clientX, e.clientY); return; }
      if (g.type === 'pan') return;
      var dx = g.dx;
      if (Math.abs(dx) < 50 || e.type === 'pointercancel') { setShift(0, true); return; }
      var dir = dx < 0 ? 1 : -1;
      if (reduce) { setShift(0, false); stepLightbox(dir); return; }
      setShift(-dir * window.innerWidth, true);
      setTimeout(function () {
        if (!lbState) return;
        stepLightbox(dir);
        setShift(dir * window.innerWidth * .35, false); // the next photo slides in from the side it came from
        lbPhoto.getBoundingClientRect();
        setShift(0, true);
      }, 180);
    }
    lb.addEventListener('pointerup', endPointer);
    lb.addEventListener('pointercancel', endPointer);
    lb.addEventListener('close', function () {
      document.documentElement.classList.remove('lb-lock');
      pts = {}; gesture = null; lastTap = null; setShift(0, false); resetZoom(false);
      if (lbState && lbState.opener) lbState.opener.focus({ preventScroll: true });
      if (lbState && window.scrollY !== lbState.scrollY) window.scrollTo(0, lbState.scrollY);
      lbState = null;
    });
  }
  $$('.gallery').forEach(setupGallery);

  /* ---------- Phone menu: the Menu button opens the links as a drop-down panel ---------- */
  var toggle = $('.nav-toggle');
  if (nav && toggle) {
    var setMenu = function (open, returnFocus) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      $('.nav-toggle-label', toggle).textContent = open ? 'Close' : 'Menu';
      if (!open && returnFocus) toggle.focus();
    };
    toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) setMenu(false, true); });
    document.addEventListener('click', function (e) { if (nav.classList.contains('is-open') && !nav.contains(e.target)) setMenu(false); });
    $$('.nav-links a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    window.addEventListener('resize', function () { if (window.innerWidth > 760 && nav.classList.contains('is-open')) setMenu(false); });
  }

  /* ---------- Image gallery grid: tap a photo for the full-size viewer ---------- */
  $$('.photo-grid').forEach(function (grid) {
    $$('.grid-open', grid).forEach(function (btn, i) {
      btn.addEventListener('click', function () { grid._index = i; openLightbox(grid); });
    });
    var more = $('.grid-more', grid.parentNode);
    if (more) {
      more.hidden = false;
      more.addEventListener('click', function () {
        grid.classList.add('is-all');
        more.hidden = true;
        var first = $('.grid-item[data-extra] .grid-open', grid);
        if (first) first.focus();
      });
    }
  });

  /* ---------- Contact form (JobTread) ----------
     JobTread's web-form.js handles submission. This only replaces the browser's
     validation bubbles with inline, on-brand messages; it never touches submit. */
  var form = $('#estimate-form');
  if (form) {
    var messages = {
      valueMissing: function (el) { return el.type === 'tel' ? 'Enter a phone number.' : (el.name === 'contact.name' ? 'Enter your name.' : (el.name === 'location.address' ? 'Enter the project address.' : 'Tell us a little about the project.')); },
      typeMismatch: function () { return 'Enter an email address like name@example.com.'; }
    };
    function errFor(el) { return document.getElementById(el.id + '-err'); }
    function showError(el, msg) {
      var field = el.closest('.field'), err = errFor(el);
      if (!field || !err) return;
      field.classList.toggle('has-error', !!msg);
      err.hidden = !msg;
      err.textContent = msg || '';
      if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    }
    var firstInvalidHandled = false;
    form.addEventListener('invalid', function (e) {
      var el = e.target;
      e.preventDefault(); // hide the browser bubble; show ours instead
      var v = el.validity, msg = '';
      if (v.valueMissing) msg = messages.valueMissing(el);
      else if (v.typeMismatch) msg = messages.typeMismatch(el);
      else msg = el.validationMessage;
      showError(el, msg);
      if (!firstInvalidHandled) { firstInvalidHandled = true; el.focus(); setTimeout(function () { firstInvalidHandled = false; }, 0); }
    }, true);
    form.addEventListener('input', function (e) {
      var el = e.target;
      if (el.getAttribute('aria-invalid') === 'true' && el.checkValidity()) showError(el, '');
    });
  }
})();
