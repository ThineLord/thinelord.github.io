// One joint drives the shade, its beam and the reflections on the page.
(() => {
  const root = document.documentElement;
  const head = document.querySelector('.desk-lamp');
  const lighting = head.parentElement;
  const handle = document.querySelector('.lamp-handle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = { about: -.26, research: .28, projects: -.64, experience: .59, hobbies: .04 };
  const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
  const facing = () => sections[location.hash.slice(1)] ?? sections.about;
  const night = () => Number(root.dataset.theme === 'dark');
  const light = window.deskLight = { aim: facing(), power: night() };
  let surfaces = [], sourceX, sourceY, size, direction = 0, speed = 0, frame, last, drag;
  let startPower = light.power, switched = -1000;

  // Use the hinge projection of the actual lamp model. Cache the stationary
  // slots so a reflection never feeds its own displacement back into layout.
  function measure() {
    const box = head.getBoundingClientRect();
    size = box.width;
    sourceX = box.left + size * .566;
    sourceY = box.top + scrollY + size * .445;
    lastPose = null;
    surfaces = [];
    for (const el of document.querySelectorAll('.glass, .lens, .profile > *, #research article, #gallery, #gallery button, #preferences, .skis, .ace, .mahjong')) {
      const slot = el.closest('.project-slot, .project-link') || (el.matches('.lens') ? document.querySelector('nav [aria-current]') : el);
      const r = (slot || el).getBoundingClientRect();
      if (!r.width) continue;
      const dx = r.left + r.width / 2 - sourceX, dy = r.top + scrollY + r.height / 2 - sourceY;
      surfaces.push({
        el, angle: Math.atan2(dy, dx), distance: Math.hypot(dx, dy) / Math.max(600, innerWidth),
        pane: el.closest('.project-slot, .project-link') && { left: r.left, top: r.top + scrollY, width: r.width, height: r.height }
      });
    }
    wake();
  }

  let lastPose, lastPower;
  function paint() {
    const {aim, power} = light;
    const pose = Math.round((aim + 1) * 22);
    // The beam pans continuously. Only relight the etched watch and other
    // surfaces when the visible shade changes pose or the bulb changes power.
    lighting.style.setProperty('--lamp-aim', aim.toFixed(4));
    if (pose === lastPose && power === lastPower) return;
    lastPose = pose;
    lastPower = power;
    const joint = pose / 22 - 1;
    head.style.setProperty('--col', (pose % 9) * 12.5 + '%');
    head.style.setProperty('--row', Math.floor(pose / 9));
    root.style.setProperty('--lamp-aim', joint.toFixed(4));
    root.style.setProperty('--lamp-power', power.toFixed(4));
    const axis = (30 + 11 * joint) * Math.PI / 180;
    for (const {el, angle, distance} of surfaces) {
      const offset = axis - angle;
      // A wide diffuse spill plus the bright central cone of the reflector.
      const cone = Math.max(0, Math.cos(offset)) ** 9;
      const level = Math.min(1, power * (.2 + .89 * cone) / (1 + 1.65 * distance * distance));
      const x = clamp(29 - offset * 52, 2, 90);
      el.style.setProperty('--lit', level.toFixed(3));
      el.style.setProperty('--glint', x.toFixed(1) + '%');
    }
  }

  // Retarget the current pose instead of queuing animations. Integrate the
  // damped joint analytically, so releasing at a low frame rate feels the same.
  function tick(now) {
    frame = null;
    const dt = clamp((now - last) / 1000, 0, .1);
    last = now;
    const t = reduced.matches ? 1 : clamp((now - switched) / 370, 0, 1);
    light.power = startPower + (night() - startPower) * t * t * (3 - 2 * t);
    const target = reduced.matches ? facing() :
      drag?.aim ?? clamp(facing() + direction + .32 * Math.sin(Math.PI * t), -1, 1);
    const decay = drag ? 28 : 9.8;
    const omega = drag ? 16 : 9;
    const a = light.aim - target, b = (speed + decay * a) / omega;
    const fall = Math.exp(-dt * decay), s = Math.sin(omega * dt), c = Math.cos(omega * dt);
    const change = fall * (a * c + b * s);
    speed = fall * omega * (b * c - a * s) - decay * change;
    light.aim = clamp(target + change, -1, 1);
    const moving = !reduced.matches && (t < 1 || Math.abs(speed) > .007 || Math.abs(change) > .001);
    if (!moving) { light.aim = target; speed = 0; }
    paint();
    if (moving) frame = requestAnimationFrame(tick);
  }
  function wake() {
    if (frame || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  // Grabbing the shade gives direct control. A tap flicks the hinge, never
  // the appearance switch. Release returns it to tracking the work surface.
  handle.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || reduced.matches) return;
    drag = { id: e.pointerId, y: e.clientY, start: light.aim, aim: light.aim };
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const dy = e.clientY - drag.y;
    if (Math.abs(dy) > 4) drag.moved = true;
    drag.aim = clamp(drag.start + dy / Math.max(36, size * .45), -1, 1);
    wake();
  });
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    const flick = !drag.moved && e.type === 'pointerup';
    drag = null;
    direction = 0;
    if (flick) nudge();
    wake();
  }
  function nudge() {
    speed = light.aim > .15 ? -20 : 20;
    wake();
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) handle.addEventListener(type, release);
  handle.addEventListener('click', e => { if (!e.detail) nudge(); });

  window.addEventListener('pointermove', e => {
    if (drag || reduced.matches || e.pointerType === 'touch' || !e.isPrimary) return;
    const angle = Math.atan2(e.pageY - sourceY, Math.max(80, e.pageX - sourceX));
    direction = clamp((angle - .5) * .67, -.42, .42);
    wake();
  }, {passive:true});

  // Reflections move across the lip. The text and the hit areas stay still.
  for (const panel of document.querySelectorAll('#research .glass, #experience .glass, nav')) {
    const surface = panel.querySelector('.lens') || panel;
    function reflect(e) {
      if (!e.isPrimary || reduced.matches) return;
      const box = surface.getBoundingClientRect();
      const pct = value => clamp(value * 100, 0, 100).toFixed(1) + '%';
      surface.style.setProperty('--spot-x', pct((e.clientX - box.left) / box.width));
      surface.style.setProperty('--spot-y', pct((e.clientY - box.top) / box.height));
    }
    panel.addEventListener('pointermove', reflect);
    panel.addEventListener('pointerdown', reflect);
    panel.addEventListener('pointerleave', () => {
      surface.style.removeProperty('--spot-x');
      surface.style.removeProperty('--spot-y');
    });
  }
  function reset() { direction = 0; drag = null; wake(); }
  root.addEventListener('pointerleave', () => { if (!drag) reset(); });
  window.addEventListener('blur', reset);
  window.addEventListener('hashchange', () => { reset(); requestAnimationFrame(measure); });
  window.addEventListener('resize', measure);
  reduced.addEventListener('change', reset);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    frame = null;
    reset();
  });
  document.addEventListener('DOMContentLoaded', measure);
  document.fonts.ready.then(measure);
  document.addEventListener('toggle', measure, true);
  const resize = new ResizeObserver(measure);
  for (const el of document.querySelectorAll('main, header, #gallery, .desk-lamp')) resize.observe(el);
  new MutationObserver(records => {
    if (records.some(record => record.attributeName === 'lang')) measure();
    if (records.some(record => record.attributeName === 'data-theme')) {
      startPower = light.power;
      switched = performance.now();
      wake();
    }
  }).observe(root, {attributes:true, attributeFilter:['data-theme', 'lang']});
  const projects = document.querySelector('#projects');
  function catchLight(e) {
    if (!e.isPrimary || reduced.matches) return;
    for (const {el, pane} of surfaces) {
      if (!pane) continue;
      const x = e.clientX - pane.left, y = e.pageY - pane.top;
      const near = x > -146 && y > -146 && x < pane.width + 146 && y < pane.height + 146;
      if (near) {
        el.style.setProperty('--ray-x', x.toFixed(1) + 'px');
        el.style.setProperty('--ray-y', y.toFixed(1) + 'px');
      }
      if (near !== pane.lit) el.style.setProperty('--catch', near ? 1 : 0);
      pane.lit = near;
    }
  }
  function fadeLight() {
    for (const el of projects.querySelectorAll('.glass')) el.style.removeProperty('--catch');
    for (const {pane} of surfaces) if (pane) pane.lit = false;
  }
  projects.addEventListener('pointermove', catchLight);
  projects.addEventListener('pointerdown', catchLight);
  projects.addEventListener('pointerleave', fadeLight);
  projects.addEventListener('pointercancel', fadeLight);
  window.addEventListener('blur', fadeLight);
  window.addEventListener('hashchange', fadeLight);
  reduced.addEventListener('change', fadeLight);
  measure();
  paint();
})();
