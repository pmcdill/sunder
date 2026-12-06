// Site editor: while a section's "Show the …" switch is off, hide that section's other fields.
// Decap CMS has no built-in conditional fields, so this watches the editor and toggles them.
// Works for any on/off field whose label starts with "Show the" (see admin/config.yml).
(function () {
  var style = document.createElement('style');
  style.textContent = '[data-section-off] { display: none !important; }';
  document.head.appendChild(style);

  function apply() {
    var switches = document.querySelectorAll('button[role="switch"][id]');
    for (var i = 0; i < switches.length; i++) {
      var sw = switches[i];
      var label = document.querySelector('label[for="' + CSS.escape(sw.id) + '"]');
      if (!label || !/^Show the /.test(label.textContent.trim())) continue;
      var field = label.closest('[class*="ControlContainer"]');
      if (!field || !field.parentElement) continue;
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
