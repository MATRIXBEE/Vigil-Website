(function () {
  'use strict';
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const faces = document.querySelector('#vipFaces');
  if (faces) {
    const previous = document.querySelector('#vipFacesPrev');
    const next = document.querySelector('#vipFacesNext');
    const pause = document.querySelector('#vipFacesPause');
    const step = () => faces.querySelector('.vip-portrait').getBoundingClientRect().width + 12;
    const scrollBehavior = () => prefersReducedMotion.matches ? 'instant' : 'smooth';
    let paused = prefersReducedMotion.matches;
    let rotationTimer = null;
    const update = () => {
      previous.disabled = faces.scrollLeft <= 2;
      next.disabled = faces.scrollLeft >= faces.scrollWidth - faces.clientWidth - 2;
    };
    const setPaused = value => {
      paused = value;
      pause.textContent = paused ? 'Play' : 'Pause';
      pause.setAttribute('aria-label', paused ? 'Play speaker rotation' : 'Pause speaker rotation');
      pause.setAttribute('aria-pressed', String(paused));
      clearInterval(rotationTimer);
      rotationTimer = null;
      if (!paused) rotationTimer = setInterval(() => {
        const max = faces.scrollWidth - faces.clientWidth;
        const cardStep = step();
        const nextLeft = faces.scrollLeft >= max - 2 ? 0 : Math.min(max, (Math.round(faces.scrollLeft / cardStep) + 1) * cardStep);
        faces.scrollTo({ left: nextLeft, behavior: scrollBehavior() });
      }, 4000);
    };
    previous.addEventListener('click', () => { setPaused(true); faces.scrollBy({ left: -step(), behavior: scrollBehavior() }); });
    next.addEventListener('click', () => { setPaused(true); faces.scrollBy({ left: step(), behavior: scrollBehavior() }); });
    pause.addEventListener('click', () => setPaused(!paused));
    faces.addEventListener('pointerdown', () => setPaused(true));
    faces.addEventListener('keydown', () => setPaused(true));
    prefersReducedMotion.addEventListener('change', event => { if (event.matches) setPaused(true); });
    window.addEventListener('pagehide', () => clearInterval(rotationTimer));
    faces.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    setPaused(paused);
  }
  const countdown = document.querySelector('#vipCountdown');
  if (!countdown) return;

  // Match the homepage start time and split-flap digit behaviour.
  const start = Date.UTC(2027, 2, 1, 14, 0, 0);
  const day = 864e5;
  const units = {
    d: document.querySelector('#vipDays'),
    h: document.querySelector('#vipHours'),
    m: document.querySelector('#vipMins'),
    s: document.querySelector('#vipSecs')
  };
  const sr = document.querySelector('#vipCountdownSr');
  const reducedMotion = prefersReducedMotion;
  const pad = value => String(value).padStart(2, '0');
  let timer = null;
  let lastSr = '';

  function flapHTML(value) {
    return '<span class="vip-flap" data-v="' + value + '"><span class="h t"><span>' + value + '</span></span><span class="h b"><span>' + value + '</span></span>' +
      '<span class="h t f1"><span>' + value + '</span></span><span class="h b f2"><span>' + value + '</span></span></span>';
  }

  function flip(flap, next) {
    const old = flap.getAttribute('data-v');
    const spans = flap.querySelectorAll('.h > span');
    flap.setAttribute('data-v', next);
    clearTimeout(flap._t);
    if (reducedMotion.matches) {
      for (const span of spans) span.textContent = next;
      flap.classList.remove('go');
      return;
    }
    spans[0].textContent = next;
    spans[1].textContent = old;
    spans[2].textContent = old;
    spans[3].textContent = next;
    flap.classList.remove('go');
    void flap.offsetWidth;
    flap.classList.add('go');
    flap._t = setTimeout(() => { spans[1].textContent = next; flap.classList.remove('go'); }, 620);
  }

  function setUnit(element, value) {
    if (element.getAttribute('data-value') === value) return;
    const flaps = element.children;
    if (flaps.length !== value.length) element.innerHTML = value.split('').map(flapHTML).join('');
    else for (let i = 0; i < value.length; i++) {
      if (flaps[i].getAttribute('data-v') !== value[i]) flip(flaps[i], value[i]);
    }
    element.setAttribute('data-value', value);
  }

  function tick() {
    const ms = Math.max(0, start - Date.now());
    const days = Math.floor(ms / day);
    const hours = Math.floor(ms % day / 36e5);
    const minutes = Math.floor(ms % 36e5 / 6e4);
    const seconds = Math.floor(ms % 6e4 / 1e3);
    setUnit(units.d, String(days).padStart(3, '0'));
    setUnit(units.h, pad(hours));
    setUnit(units.m, pad(minutes));
    setUnit(units.s, pad(seconds));

    const message = ms > 0
      ? `${days} days, ${hours} hours and ${minutes} minutes until VIGIL Summit 2027 begins.`
      : 'The countdown has finished.';
    if (message !== lastSr) { sr.textContent = message; lastSr = message; }
    if (ms === 0) {
      countdown.setAttribute('aria-label', 'VIGIL Summit 2027 has started');
      clearInterval(timer);
      timer = null;
    }
  }

  function startCountdown() {
    clearInterval(timer);
    timer = null;
    tick();
    if (Date.now() < start) timer = setInterval(tick, 1000);
  }

  startCountdown();
  window.addEventListener('pagehide', () => {
    clearInterval(timer);
    timer = null;
    countdown.querySelectorAll('.vip-flap').forEach(flap => {
      clearTimeout(flap._t);
      flap.classList.remove('go');
      const value = flap.getAttribute('data-v');
      flap.querySelectorAll('.h > span').forEach(span => { span.textContent = value; });
    });
  });
  window.addEventListener('pageshow', event => { if (event.persisted) startCountdown(); });
})();
