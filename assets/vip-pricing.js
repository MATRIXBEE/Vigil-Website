/* Local preview pricing. Standard VIP price after Early Bird awaits confirmation. */
(function () {
  'use strict';
  const cutoff = Date.UTC(2027, 1, 1, 0, 0, 0);
  function resolve(now) {
    return now < cutoff
      ? { earlyBird: true, price: 147, label: 'Early Bird pricing ends 31 January 2027' }
      : { earlyBird: false, price: null, label: 'VIP price after Early Bird to be confirmed' };
  }
  const state = resolve(Date.now());
  document.querySelectorAll('[data-vip-price]').forEach(element => {
    element.textContent = state.earlyBird
      ? (document.body.dataset.page === 'vip' ? '$147' : 'Starts at $147')
      : 'Price to be confirmed';
  });
  document.querySelectorAll('[data-early-bird]').forEach(element => { element.textContent = state.label; });
  if (!state.earlyBird) {
    const event = document.querySelector('script[type="application/ld+json"]');
    if (event) {
      try {
        const data = JSON.parse(event.textContent);
        data.offers = data.offers.filter(offer => offer.name !== 'VIP Early Bird');
        event.textContent = JSON.stringify(data);
      } catch (_) { /* Leave unrelated event metadata intact. */ }
    }
  }
  window.VigilVipPricing = Object.freeze({ cutoff, resolve });
})();
