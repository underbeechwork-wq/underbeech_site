// GA4: count the action only. Never forward the link, message or estimate.
(() => {
  'use strict';
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href^="mailto:"], a[href^="tel:"]');
    if (!link || event.defaultPrevented || typeof window.gtag !== 'function') return;
    const method = link.protocol === 'tel:' ? 'phone' : 'email';
    window.gtag('event', 'contact_' + method + '_click', {contact_method: method});
  });
})();
