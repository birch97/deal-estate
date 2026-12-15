/* Deal Estate — fills the support email into the privacy, terms and support pages
   from config.js (DE_CONFIG.contact), so they are set in one place. */
(function () {
  'use strict';
  const C = (window.DE_CONFIG && window.DE_CONFIG.contact) || {};
  const fill = (sel, val, fallback, link) => document.querySelectorAll(sel).forEach(el => {
    if (val && link) { const a = document.createElement('a'); a.href = 'mailto:' + val; a.textContent = val; el.replaceChildren(a); }
    else el.textContent = val || fallback;
  });
  const run = () => {
    fill('.dev-email', C.email, 'the contact address on our Support page', true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
