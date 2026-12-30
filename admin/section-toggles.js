// Site editor (Sveltia CMS): while a section's "show" switch is off, tuck away that section's other fields.
// Sveltia's own `condition` option would hide them too, but it also deletes a hidden field's content on
// save, so switching a section off and on again would lose Ky's text and photos. This only hides them.
// Works for any boolean field named `show` inside an object field (see admin/config.yml).
(function () {
  var style = document.createElement('style');
  style.textContent = '[data-section-off] { display: none !important; }';
  document.head.appendChild(style);

  function apply() {
    var fields = document.querySelectorAll('section[data-key-path$=".show"]');
    for (var i = 0; i < fields.length; i++) {
      var field = fields[i];
      var sw = field.querySelector('button[role="switch"]');
      if (!sw || !field.parentElement) continue;
      var off = sw.getAttribute('aria-checked') === 'false';
      var siblings = field.parentElement.children;
      for (var j = 0; j < siblings.length; j++) {
        if (siblings[j] === field) continue;
        if (off) siblings[j].setAttribute('data-section-off', '');
        else siblings[j].removeAttribute('data-section-off');
      }
    }
  }

  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; apply(); });
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-checked'] });
})();
