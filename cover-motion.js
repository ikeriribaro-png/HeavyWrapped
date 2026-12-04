(() => {
  const card = document.querySelector('#landing .poster');
  const counter = card?.querySelector('[data-cover-count]');
  const bars = card ? [...card.querySelectorAll('.poster-bars i')] : [];
  if (!counter || !bars.length) return;

  // Decorative preview only. One clock drives the demo count and the chart.
  const baseline = Number(counter.textContent);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const period = 4600;
  let visible = false;
  let frame = null;
  let anchor = null;
  let elapsed = 0;

  function render(time) {
    const phase = time / period * 2 * Math.PI;
    const pulse = Math.sin(phase);
    const count = String(baseline + Math.round(20 * pulse));
    if (counter.textContent !== count) counter.textContent = count;
    bars.forEach((bar, i) => {
      // Small phase offsets add a wave without hiding the shared rise and fall.
      const offset = (i / (bars.length - 1 || 1) - .5) * 1.4;
      const scale = 1 + .21 * pulse + .12 * (Math.sin(phase + offset) - Math.sin(offset));
      bar.style.setProperty('--cover-scale', scale.toFixed(3));
    });
  }

  function tick(now) {
    if (anchor === null) anchor = now;
    elapsed = (now - anchor) % period;
    render(elapsed);
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    if (visible && !reduced.matches && !document.hidden) {
      if (frame === null) frame = requestAnimationFrame(now => {
        anchor = now - elapsed;
        tick(now);
      });
    } else {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      if (reduced.matches) {
        elapsed = 0;
        render(0);
      }
    }
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { threshold: 0 }).observe(card);
  } else {
    visible = true;
  }
  if (reduced.addEventListener) reduced.addEventListener('change', sync);
  else reduced.addListener?.(sync);
  document.addEventListener('visibilitychange', sync);
  sync();
})();
