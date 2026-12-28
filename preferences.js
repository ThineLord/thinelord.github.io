// Self-contained public-site controls. The host owns persistence and language.
const markup = `
<style>
  :host { display: inline-flex; flex: none; align-items: center; }
  *, ::before, ::after { box-sizing: border-box; }
  .controls {
    --side: var(--control-size, 46px);
    --spring: cubic-bezier(.24,1.4,.38,1);
    --accent: #154dba; --power: 0;
    display: flex; align-items: center; gap: 6px;
    -webkit-tap-highlight-color: transparent;
    -webkit-touch-callout: none;
    user-select: none; -webkit-user-select: none;
  }
  .dark { --accent: #b5d9ff; --power: 1; }
  button {
    position: relative;
    width: var(--side); height: var(--side);
    border: none; padding: 0; margin: 0;
    background: transparent; cursor: pointer;
    border-radius: 50%; touch-action: manipulation;
  }
  button:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
  .globe-toggle { touch-action: pan-y pinch-zoom; }
  .earth, .next, .rocker, .rocker::before, .rocker::after, .earth::after {
    position: absolute; content: ""; inset: 0; pointer-events: none;
  }
  .earth, .next {
    background: var(--earth) 0 0 / 900% 800% no-repeat;
    border-radius: 50%;
  }
  .next { opacity: 0; }
  .earth {
    inset: 4%;
    filter: drop-shadow(0 2px 2px #193e7f52);
    transition: transform .4s var(--spring), filter .32s;
  }
  .dark .earth {
    filter: drop-shadow(0 2px 2px #000a) drop-shadow(0 0 5px #62adff47);
  }
  .earth::after {
    inset: 4%; border-radius: 50%;
    background: radial-gradient(ellipse 37% 63% at var(--glint, 14%) 9%, #ffdda4aa, transparent);
    opacity: var(--lamp-power, var(--power));
  }
  .globe-toggle.spinning { cursor: grabbing; z-index: 1; }
  .theme-switch { border-radius: 27%; }
  .rocker {
    --hy-rock: 1;
    transition: --hy-rock .34s cubic-bezier(.25,.05,.2,1.24), filter .24s;
    filter: drop-shadow(0 2px 2px #1d365745);
  }
  .dark .rocker { --hy-rock: 15; }
  .rocker::before, .rocker::after {
    background: var(--switch) 6.25% 0 / 1700% 200% no-repeat;
    background-position-x: calc(round(nearest, clamp(0, var(--hy-rock), 16), 1) * 6.25%);
  }
  .rocker::after {
    background-position-y: 100%;
    opacity: var(--lamp-power, var(--power));
    transition: opacity .24s;
    filter: drop-shadow(-1px -1px 2.4px rgb(255 180 86 / calc(.6 * var(--lit, .55))));
  }
  @media (hover: hover) and (pointer: fine) {
    .theme-switch:hover .rocker { --hy-rock: 3; filter: drop-shadow(0 3px 3px #23395652) brightness(1.065); }
    .dark .theme-switch:hover .rocker { --hy-rock: 13; }
  }
  .controls .theme-switch:active .rocker { --hy-rock: 8; transition-duration: .095s; }
  @media (prefers-reduced-motion: no-preference) {
    @media (hover: hover) and (pointer: fine) {
      .globe-toggle:hover .earth { transform: translateY(-1px) scale(1.23); }
    }
    .globe-toggle:active .earth { transform: scale(.97); transition-duration: .09s; }
    .controls .globe-toggle.spinning .earth { transform: scale(1.32); }
  }
  @media (prefers-reduced-motion: reduce) {
    .earth, .rocker, .rocker::after { transition: none; }
  }
  @media (forced-colors: active) { button { outline: 1px solid ButtonText; } }
</style>
<div class="controls">
  <button type="button" class="globe-toggle"><span class="earth"><span class="next"></span></span></button>
  <button type="button" class="theme-switch"><span class="rocker"></span></button>
</div>`;

// The atlas has 72 longitudes. Blend neighbours to move by fractions of a
// frame at idle speed, including across the seam between frames 71 and 0.
function spinGlobe(button, signal, toggleLanguage) {
  const frames = Array.from({length: 72}, (_, i) =>
    (i % 9 * 12.5) + '% ' + (Math.floor(i / 9) * 100 / 7) + '%');
  const idleSpeed = frames.length / 24000; // atlas frames per millisecond
  const decay = 420; // time constant in milliseconds
  const earth = button.querySelector('.earth');
  const next = button.querySelector('.next');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let angle = document.documentElement.lang.startsWith('zh') ? 0 : 19;
  let frame, animation, last, drag, moved = false, visible = false;
  let speed = idleSpeed;

  function draw(position) {
    angle = ((position % frames.length) + frames.length) % frames.length;
    const index = Math.floor(angle);
    if (frame !== index) {
      frame = index;
      earth.style.backgroundPosition = frames[frame];
      next.style.backgroundPosition = frames[(frame + 1) % frames.length];
    }
    next.style.opacity = (angle - frame).toFixed(3);
  }

  // Integrate the decaying velocity relative to the normal rotation rate.
  // A backwards flick coasts through zero before returning to forward motion.
  function tick(now) {
    const dt = Math.max(0, now - last);
    last = now;
    const excess = speed - idleSpeed;
    const factor = Math.exp(-dt / decay);
    speed = idleSpeed + excess * factor;
    draw(angle + idleSpeed * dt + excess * decay * (1 - factor));
    animation = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(animation);
    if (!visible || document.hidden || reduced.matches || drag || signal.aborted) return;
    last = performance.now();
    animation = requestAnimationFrame(tick);
  }
  draw(angle);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(button);
  signal.addEventListener('abort', () => {
    observer.disconnect();
    cancelAnimationFrame(animation);
  });
  reduced.addEventListener('change', () => { speed = idleSpeed; sync(); }, {signal});
  document.addEventListener('visibilitychange', sync, {signal});

  button.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    moved = false;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: angle, offset: 0, last: e.timeStamp, velocity: 0 };
    button.setPointerCapture(e.pointerId);
    sync();
  });
  button.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (!moved && Math.hypot(dx, e.clientY - drag.y) < 6) return;
    moved = true;
    button.classList.add('spinning');
    const offset = dx * .45;
    const dt = Math.max(8, e.timeStamp - drag.last);
    drag.velocity = .4 * drag.velocity + .6 * (offset - drag.offset) / dt;
    drag.offset = offset;
    drag.last = e.timeStamp;
    draw(drag.start + offset);
  });
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    if (moved && !reduced.matches && e.type === 'pointerup') {
      const velocity = drag.velocity * Math.exp(-(e.timeStamp - drag.last) / 70);
      speed = Math.max(-.13, Math.min(.13, velocity));
    } else {
      speed = idleSpeed;
    }
    drag = null;
    button.classList.remove('spinning');
    sync();
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, release);
  button.addEventListener('click', e => {
    if (e.detail && moved) return;
    toggleLanguage();
  });
}

// A normal press toggles light/dark. Shift activation or a long press
// restores the system preference without cycling through a third state.
function wireSwitch(button, signal, onTheme) {
  let hold, pressed, consumed = false;
  function cancel() {
    clearTimeout(hold);
    pressed = null;
  }
  button.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    consumed = false;
    pressed = {id: e.pointerId, x: e.clientX, y: e.clientY};
    hold = setTimeout(() => {
      consumed = true;
      onTheme('system');
    }, 650);
  });
  button.addEventListener('pointermove', e => {
    if (pressed?.id !== e.pointerId || Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) < 8) return;
    consumed = true;
    cancel();
  });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(type, cancel);
  window.addEventListener('blur', cancel, {signal});
  signal.addEventListener('abort', cancel);
  button.addEventListener('click', e => {
    if (e.detail && consumed) return;
    const dark = button.getAttribute('aria-pressed') === 'true';
    onTheme(e.shiftKey ? 'system' : dark ? 'light' : 'dark');
  });
}

export function mountPreferences(host, {globeURL, switchURL, onLanguage, onTheme}) {
  const shadow = host.shadowRoot || host.attachShadow({mode: 'open'});
  shadow.innerHTML = markup;
  try {
    CSS.registerProperty({name: '--hy-rock', syntax: '<number>', inherits: true, initialValue: '1'});
  } catch { /* Already registered or unsupported. */ }
  const controls = shadow.querySelector('.controls');
  const globe = shadow.querySelector('.globe-toggle');
  const rocker = shadow.querySelector('.theme-switch');
  const lifetime = new AbortController();
  controls.style.setProperty('--earth', 'url("' + globeURL + '")');
  controls.style.setProperty('--switch', 'url("' + switchURL + '")');
  let currentLanguage;
  spinGlobe(globe, lifetime.signal, () => onLanguage(currentLanguage === 'zh' ? 'en' : 'zh'));
  wireSwitch(rocker, lifetime.signal, onTheme);
  return {
    update(language, theme, dark) {
      const zh = language === 'zh';
      currentLanguage = language;
      controls.classList.toggle('dark', dark);
      globe.setAttribute('aria-label', zh ? '切换到英文' : 'Switch to Chinese');
      globe.setAttribute('aria-description', zh ? '左右拖动旋转地球' : 'Drag horizontally to spin the globe');
      rocker.setAttribute('aria-pressed', String(dark));
      rocker.setAttribute('aria-label', zh ? '深色模式' : 'Dark mode');
      const mode = theme === 'system' ? (zh ? '跟随系统' : 'System') :
        dark ? (zh ? '深色' : 'Dark') : (zh ? '浅色' : 'Light');
      rocker.title = mode + (zh ? ' · 长按或按住 Shift 点击跟随系统' : ' · Hold or Shift-click to follow system');
      rocker.setAttribute('aria-description', rocker.title);
    },
    destroy() {
      lifetime.abort();
      shadow.replaceChildren();
    }
  };
}
