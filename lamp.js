// One direction drives the articulated lamp, the beam, and the reflected light.
(() => {
  const root = document.documentElement;
  const head = document.querySelector('.desk-lamp');
  const sections = { about: -.26, research: .28, projects: -.64, experience: .59, hobbies: .04 };
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const facing = () => sections[location.hash.slice(1)] ?? sections.about;
  const night = () => Number(root.dataset.theme === 'dark');
  const light = window.deskLight = { aim: facing(), power: night() };
  let surfaces, sourceX, sourceY, direction = 0, speed = 0, frame, last;
  let startPower = light.power, switched = -1000;
  const fixed = n => n.toFixed(4);

  // Cache the surfaces at layout changes. A moving project always gets its
  // lighting from its original slot, with the tilt added in the material.
  function measure() {
    const box = head.getBoundingClientRect();
    sourceX = box.width * .61;
    sourceY = box.top + box.width * .48;
    surfaces = [];
    for (const el of document.querySelectorAll('.glass, .lens, .profile > *, #research article, #gallery, #gallery button, #preferences, .hobbies span')) {
      const node = el.closest('.project-slot, .project-link') || (el.matches('.lens') ? document.querySelector('nav [aria-current]') : el);
      const r = (node || el).getBoundingClientRect();
      if (!r.width) continue;
      const dx = r.left + r.width / 2 - sourceX, dy = r.top + r.height / 2 - sourceY;
      surfaces.push({el, angle: Math.atan2(dy, dx), distance: Math.hypot(dx, dy) / innerWidth});
    }
    wake();
  }

  function paint() {
    const {aim, power} = light;
    const pose = Math.round((aim + 1) * 22);
    head.style.setProperty('--col', (pose % 9) * 12.5 + '%');
    head.style.setProperty('--row', Math.floor(pose / 9));
    root.style.setProperty('--lamp-aim', fixed(aim));
    root.style.setProperty('--lamp-power', fixed(power));
    const direction = (30 + 11 * aim) * Math.PI / 180;
    for (const {el, angle, distance} of surfaces) {
      const offset = direction - angle;
      const incidence = Math.exp(-2.9 * offset * offset);
      const level = power * (.32 + .77 * incidence) / (1 + .61 * distance);
      const x = clamp(28 - offset * 42, 3, 84);
      el.style.setProperty('--lit', fixed(level));
      el.style.setProperty('--glint', x.toFixed(2) + '%');
    }
  }

  // Sleep once the joints have settled. Retarget the current pose on fast
  // switches rather than starting another sequence of queued animations.
  function tick(now) {
    const dt = clamp((now - last) / 1000, 0, .04);
    last = now;
    const t = clamp((now - switched) / 330, 0, 1);
    light.power = startPower + (night() - startPower) * t * t * (3 - 2 * t);
    const target = clamp(facing() + direction + .31 * Math.sin(Math.PI * t), -1, 1);
    speed += (149 * (target - light.aim) - 19 * speed) * dt;
    light.aim = clamp(light.aim + speed * dt, -1, 1);
    const moving = t < 1 || Math.abs(speed) > .004 || Math.abs(target - light.aim) > .001;
    if (!moving) { light.aim = target; speed = 0; }
    paint();
    frame = moving ? requestAnimationFrame(tick) : null;
  }
  function wake() {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  window.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    direction = clamp((Math.atan2(event.clientY - sourceY, Math.max(80, event.clientX - sourceX)) - .5) * .48, -.31, .31);
    wake();
  }, {passive:true});
  function reset() { direction = 0; wake(); }
  root.addEventListener('pointerleave', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('hashchange', () => { reset(); requestAnimationFrame(measure); });
  window.addEventListener('resize', measure);
  document.addEventListener('DOMContentLoaded', measure);
  document.fonts.ready.then(measure);
  document.addEventListener('toggle', measure, true);
  const resize = new ResizeObserver(measure);
  for (const el of document.querySelectorAll('main, header, #gallery, .desk-lamp')) resize.observe(el);
  new MutationObserver(() => {
    startPower = light.power;
    switched = performance.now();
    wake();
  }).observe(root, {attributes:true, attributeFilter:['data-theme']});
  measure();
  paint();
})();
