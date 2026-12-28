(() => {
  const projects = document.querySelector('#projects');
  const dial = projects.querySelector('.dial');
  const date = dial.querySelector('.date');
  const hands = dial.querySelectorAll('.hand');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const periods = [43200000, 3600000, 60000];
  let timer, inView = false;

  // Each hand turns forwards through 12. Resample local time at minute
  // boundaries and when returning to this section. No off-screen clock.
  function syncWatch() {
    clearTimeout(timer);
    for (const hand of hands) for (const turn of hand.getAnimations()) turn.cancel();
    if (!inView || document.hidden) return;
    const now = new Date();
    const local = now.getTime() - now.getTimezoneOffset() * 60000;
    date.textContent = String(now.getDate()).padStart(2, '0');
    hands.forEach((hand, i) => {
      const duration = periods[i];
      const elapsed = local % duration;
      hand.style.setProperty('--angle', 360 * elapsed / duration + 'deg');
      if (!motion.matches) return;
      hand.animate([{ rotate: '0deg' }, { rotate: '360deg' }], {
        duration, delay: -elapsed, iterations: Infinity,
        // Eight beats per second, as on a mechanical movement.
        easing: i === 2 ? 'steps(480, end)' : 'linear'
      });
    });
    timer = setTimeout(syncWatch, 60000 - local % 60000 + 8);
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncWatch();
  }).observe(dial);
  document.addEventListener('visibilitychange', syncWatch);
  motion.addEventListener('change', syncWatch);

  // Hovering the card catches the light. Only a drag on the instrument
  // itself takes over from the link. Vertical touch gestures still scroll.
  const unit = n => Math.max(-1, Math.min(1, n)).toFixed(3);
  for (const link of projects.querySelectorAll('.project-link')) {
    const art = link.querySelector('.artifact');
    let grip, dragged = false;
    function aim(e) {
      if (!motion.matches || !e.isPrimary) return;
      const box = link.getBoundingClientRect();
      link.style.setProperty('--x', unit((e.clientX - box.left) / box.width * 2 - 1));
      link.style.setProperty('--y', unit((e.clientY - box.top) / box.height * 2 - 1));
    }
    link.addEventListener('pointerenter', aim);
    link.addEventListener('dragstart', e => { if (grip) e.preventDefault(); });
    link.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      dragged = false;
      if (!motion.matches || !art.contains(e.target)) return;
      grip = {id: e.pointerId, x: e.clientX, y: e.clientY, size: art.offsetWidth};
      link.setPointerCapture(e.pointerId);
    });
    link.addEventListener('pointermove', e => {
      aim(e);
      if (grip?.id !== e.pointerId) return;
      const dx = e.clientX - grip.x, dy = e.clientY - grip.y;
      const distance = e.pointerType === 'touch' ? Math.abs(dx) : Math.hypot(dx, dy);
      if (!dragged && distance < 7) return;
      dragged = true;
      link.classList.add('turning');
      link.style.setProperty('--turn-x', unit(2 * dx / grip.size));
      link.style.setProperty('--turn-y', unit(2 * dy / grip.size));
    });
    function release(e) {
      if (grip?.id !== e.pointerId) return;
      grip = null;
      link.classList.remove('turning');
    }
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) link.addEventListener(type, release);
    link.addEventListener('click', e => {
      if (dragged && e.detail) e.preventDefault();
    });
  }
})();
