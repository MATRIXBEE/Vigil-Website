(function () {
  'use strict';
  const video = document.querySelector('#heroTeaser');
  const toggle = document.querySelector('#heroTeaserToggle');
  if (!video || !toggle) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function updateToggle() {
    const playing = !video.paused && !video.ended;
    toggle.textContent = playing ? 'Pause video' : 'Play video';
    toggle.setAttribute('aria-pressed', String(playing));
  }

  video.addEventListener('play', updateToggle);
  video.addEventListener('pause', updateToggle);
  video.addEventListener('ended', updateToggle);
  toggle.addEventListener('click', () => {
    if (video.paused) video.play().catch(updateToggle);
    else video.pause();
  });
  if (motion.addEventListener) motion.addEventListener('change', event => {
    if (event.matches) video.pause();
  });

  if (!motion.matches) video.play().catch(updateToggle);
  updateToggle();
})();
