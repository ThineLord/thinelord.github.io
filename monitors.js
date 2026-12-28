(() => {
  const projects = document.querySelector('#projects');
  const dial = projects.querySelector('.dial');
  const [hour, minute, second] = dial.querySelectorAll('.hand');
  const date = dial.querySelector('.date');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let timer, rotation, inView = false;

  // Real local time, resampled after tab changes and aligned to the next tick.
  function tick() {
    clearTimeout(timer);
    if (!inView || document.hidden) return;
    const now = new Date();
    const minutes = now.getMinutes() + now.getSeconds() / 60;
    hour.style.setProperty('--angle', (now.getHours() * 30 + minutes / 2) + 'deg');
    minute.style.setProperty('--angle', minutes * 6 + 'deg');
    second.style.setProperty('--angle', now.getSeconds() * 6 + 'deg');
    const day = String(now.getDate()).padStart(2, '0');
    if (date.textContent !== day) date.textContent = day;
    const period = motion.matches ? 1000 : 60000;
    timer = setTimeout(tick, period - Date.now() % period + 8);
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    tick();
  }).observe(dial);
  document.addEventListener('visibilitychange', tick);
  motion.addEventListener('change', () => {
    if (!motion.matches) rotation?.cancel();
    tick();
  });

  for (const link of projects.querySelectorAll('.project-link')) {
    const art = link.querySelector('.knot');
    function aim(e) {
      if (!motion.matches || !e.isPrimary || e.pointerType === 'touch') return;
      const r = link.getBoundingClientRect();
      link.style.setProperty('--x', (e.clientX - r.left) / r.width * 2 - 1);
      link.style.setProperty('--y', (e.clientY - r.top) / r.height * 2 - 1);
    }
    function turn() {
      if (!art || !motion.matches) return;
      rotation?.cancel();
      rotation = art.animate([{ '--sweep': 0 }, { '--sweep': 1 }, { '--sweep': -.48 }, { '--sweep': 0 }],
        { duration: 1050, easing: 'ease-in-out' });
    }
    link.addEventListener('pointermove', aim);
    link.addEventListener('pointerenter', e => {
      aim(e);
      if (e.pointerType !== 'touch') turn();
    });
    link.addEventListener('focus', () => { if (link.matches(':focus-visible')) turn(); });
  }
})();
