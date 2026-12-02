(function () {
  'use strict';
  const button = document.querySelector('[data-copy-profile]');
  const status = document.querySelector('#copyStatus');
  if (button && status) {
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copyProfile);
        status.textContent = 'Link copied';
      } catch (_) {
        status.textContent = 'Unable to copy the link. Use the Share on LinkedIn button or copy the page address.';
      }
    });
  }
  document.querySelectorAll('[data-local-window]').forEach(output => {
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const format = new Intl.DateTimeFormat('en-GB', {timeZone:zone, weekday:'short', day:'numeric', month:'short', hour:'numeric', minute:'2-digit', hour12:true});
      output.textContent = 'Your local time: ' + format.format(new Date(output.dataset.start)) + ' – ' + format.format(new Date(output.dataset.end)) + ' (' + zone + ')';
    } catch (_) {
      output.textContent = 'Local time unavailable; the programme window is 14:00–17:00 GMT.';
    }
  });
})();
