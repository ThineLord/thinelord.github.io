// Self-contained public-site controls. The host owns persistence and language.
const markup = `
<style>
  :host { display: inline-flex; flex: none; align-items: center; }
  *, ::before, ::after { box-sizing: border-box; }
  .controls {
    --side: var(--control-size, 46px);
    --ease: cubic-bezier(.22,1,.32,1);
    --spring: cubic-bezier(.24,1.4,.38,1);
    --ink: #182538; --muted: #425774; --accent: #154dba;
    --body: #f6faffeb; --rim: #fff; --shade: #314b7a1b;
    --tint: #a6ceff69; --well: #597aab14; --power: 0;
    display: flex; align-items: center; gap: 6px;
    color-scheme: light;
    -webkit-tap-highlight-color: transparent;
    user-select: none; -webkit-user-select: none;
  }
  .dark {
    --ink: #f5f9ff; --muted: #c0d1e6; --accent: #b5d9ff;
    --body: #162236ee; --rim: #d9eaff80; --shade: #01071352;
    --tint: #709fdf4d; --well: #05112166; --power: 1;
    color-scheme: dark;
  }
  button {
    position: relative;
    width: var(--side); height: var(--side);
    border: none; padding: 0; margin: 0;
    color: var(--ink); background: transparent; cursor: pointer;
    border-radius: 50%; touch-action: manipulation;
  }
  button:focus-visible, label:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .globe-toggle { touch-action: pan-y pinch-zoom; }
  .earth, .rocker, .rocker::before, .rocker::after, .earth::after {
    position: absolute; content: ""; inset: 0; pointer-events: none;
  }
  .earth {
    inset: 4%;
    background: var(--earth) 0 0 / 900% 800% no-repeat;
    border-radius: 50%;
    filter: drop-shadow(0 2px 2px #193e7f52);
    transition: transform .45s var(--spring), filter .32s;
  }
  .dark .earth {
    filter: drop-shadow(0 2px 2px #000a) drop-shadow(0 0 5px #62adff47);
  }
  .earth::after {
    inset: 4%; border-radius: 50%;
    background: radial-gradient(ellipse 37% 63% at var(--glint, 14%) 9%, #ffdda4aa, transparent);
    opacity: var(--lamp-power, var(--power));
  }
  .globe-toggle[aria-expanded=true] .earth, .globe-toggle:focus-visible .earth {
    transform: scale(1.12) rotate(-7deg);
  }
  .globe-toggle.spinning { cursor: grabbing; z-index: 1; }
  .globe-toggle.spinning .earth { transform: scale(1.34) rotate(5deg); }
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
    .globe-toggle:hover:not(.spinning) .earth { transform: translateY(-2px) scale(1.16) rotate(-7deg); }
    .theme-switch:hover .rocker { --hy-rock: 3; filter: drop-shadow(0 3px 3px #23395652) brightness(1.065); }
    .dark .theme-switch:hover .rocker { --hy-rock: 13; }
    label:hover { color: var(--accent); }
  }
  .controls .theme-switch:active .rocker { --hy-rock: 8; transition-duration: .095s; }
  .controls .globe-toggle:active:not(.spinning) .earth { transform: scale(.96); transition-duration: .09s; }

  .panel {
    position: fixed; inset: auto; z-index: 10; margin: 0;
    font: 500 14px/1.4 Inter, system-ui, sans-serif;
    letter-spacing: -.01em; text-align: left; text-shadow: none;
    width: min(304px, 100vw - 24px); max-height: calc(100dvh - 24px); overflow: auto;
    padding: 17px; border: 1px solid var(--rim); border-radius: 24px;
    background: radial-gradient(ellipse at 88% -30%, var(--tint), transparent 64%), var(--body);
    color: var(--ink);
    -webkit-backdrop-filter: blur(26px) saturate(140%);
    backdrop-filter: blur(26px) saturate(140%);
    box-shadow: inset 0 1px 2px var(--rim), 0 2px 5px var(--shade), 0 15px 40px var(--shade);
    transform-origin: 78% top;
    animation: open .28s var(--ease);
  }
  @keyframes open { from { opacity: 0; transform: translateY(-5px) scale(.94); } }
  fieldset { border: none; margin: 0; padding: 0; min-width: 0; }
  fieldset + fieldset { margin-top: 16px; }
  legend { font-size: 13px; font-weight: 550; padding: 0 5px 7px; color: var(--muted); }
  .rail {
    position: relative; isolation: isolate;
    display: flex; padding: 3px; border-radius: 16px;
    background: var(--well);
    box-shadow: inset 0 1px 3px var(--shade), 0 1px 1px var(--rim);
  }
  .rail::before {
    position: absolute; inset: 3px auto 3px 3px; width: calc((100% - 6px) / var(--count));
    z-index: -1; content: ""; border-radius: 13px;
    background: linear-gradient(130deg, #ffffff26, transparent 65%), var(--tint);
    box-shadow: inset 0 1px 1px var(--rim), inset 0 0 0 1px #ffffff40, 0 2px 4px var(--shade);
    transform: translateX(calc(100% * var(--index, 0)));
    transition: transform .38s cubic-bezier(.24,1.22,.34,1);
  }
  label {
    position: relative; flex: 1; display: flex; align-items: center; justify-content: center;
    min-height: 38px; gap: 5px; border-radius: 13px; cursor: pointer;
    white-space: nowrap; transition: color .22s;
  }
  input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
  label:has(:checked) { color: var(--accent); font-weight: 630; }
  svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linejoin: round; stroke-linecap: round; }
  @media (max-width: 339px) { .panel { padding: 14px; } label { font-size: 13px; gap: 3px; } }
  @media (prefers-reduced-motion: reduce) {
    .panel, .earth, .rocker, .rocker::after, .rail::before { transition: none; animation: none; }
    .controls .globe-toggle .earth { transform: none !important; }
  }
  @media (forced-colors: active) { label:has(:checked), button { outline: 1px solid ButtonText; } }
</style>
<div class="controls">
  <button type="button" class="globe-toggle" aria-expanded="false" aria-controls="panel"><span class="earth"></span></button>
  <div id="panel" class="panel" role="group" popover="manual" hidden>
    <fieldset>
      <legend>Language</legend>
      <div class="rail" style="--count:2">
        <label lang="en"><input type="radio" name="language" value="en">English</label>
        <label lang="zh-CN"><input type="radio" name="language" value="zh">中文</label>
      </div>
    </fieldset>
    <fieldset>
      <legend>Appearance</legend>
      <div class="rail" style="--count:3">
        <label><input type="radio" name="theme" value="system">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3.5" width="20" height="14" rx="3"/><path d="M8 21h8m-4-3v3"/></svg>
          <span>System</span>
        </label>
        <label><input type="radio" name="theme" value="light">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></svg>
          <span>Light</span>
        </label>
        <label><input type="radio" name="theme" value="dark">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 14A9.5 9.5 0 0 1 10 3a9.4 9.4 0 1 0 11 11Z"/></svg>
          <span>Dark</span>
        </label>
      </div>
    </fieldset>
  </div>
  <button type="button" class="theme-switch"><span class="rocker"></span></button>
</div>`;

// 72 longitudes at 5° intervals, nine columns per row. Positive motion
// carries the continents to the right, tracking the user's hand.
function makeGlobe(button, signal) {
  const earth = button.querySelector('.earth');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let angle = 0, frame, animation, drag, resting, suppressClick = false;
  function draw(position) {
    angle = position;
    const next = ((Math.round(angle) % 72) + 72) % 72;
    if (next === frame) return;
    frame = next;
    earth.style.backgroundPosition = (frame % 9 * 12.5) + '% ' + (Math.floor(frame / 9) * 100 / 7) + '%';
  }
  function glide(distance, duration) {
    cancelAnimationFrame(animation);
    if (quiet.matches || !duration) return draw(angle + distance);
    const from = angle, start = performance.now();
    function step(time) {
      const t = Math.min(1, Math.max(0, 1 - (time - start) / duration));
      draw(from + distance * (1 - t * t * t));
      if (t > 0) animation = requestAnimationFrame(step);
    }
    animation = requestAnimationFrame(step);
  }
  quiet.addEventListener('change', () => cancelAnimationFrame(animation), {signal});
  button.addEventListener('pointerenter', e => {
    if (drag || e.pointerType !== 'mouse' || quiet.matches) return;
    resting ??= angle;
    glide(resting + 9 - angle, 720);
  });
  button.addEventListener('pointerleave', () => {
    if (!drag && resting !== undefined) glide(resting - angle, 550);
  });
  button.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    suppressClick = false;
    cancelAnimationFrame(animation);
    drag = { id: e.pointerId, x: e.clientX, start: angle, last: e.timeStamp, speed: 0 };
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (!suppressClick && Math.abs(dx) < 5) return;
    resting = undefined;
    suppressClick = true;
    button.classList.add('spinning');
    const next = drag.start + dx * .45;
    const dt = Math.max(8, e.timeStamp - drag.last);
    drag.speed = .4 * drag.speed + .6 * (next - angle) / dt;
    drag.last = e.timeStamp;
    draw(next);
  });
  function end(e) {
    if (drag?.id !== e.pointerId) return;
    button.classList.remove('spinning');
    if (suppressClick && e.type === 'pointerup' && !quiet.matches && e.timeStamp - drag.last < 90) {
      glide(Math.max(-54, Math.min(54, drag.speed * 180)), 540);
    }
    drag = null;
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, end);
  signal.addEventListener('abort', () => cancelAnimationFrame(animation));
  return {
    moved: () => suppressClick,
    face(language) {
      resting = undefined;
      const target = language === 'zh' ? 0 : 19;
      const delta = target - angle % 72;
      glide((delta + 108) % 72 - 36, frame === undefined ? 0 : 820);
    }
  };
}

export function mountPreferences(host, {globeURL, switchURL, onLanguage, onTheme}) {
  const shadow = host.shadowRoot || host.attachShadow({mode: 'open'});
  shadow.innerHTML = markup;
  // Register at document level so the switch interpolates even in a shadow tree.
  try {
    CSS.registerProperty({name: '--hy-rock', syntax: '<number>', inherits: true, initialValue: '1'});
  } catch { /* Static switch on older browsers or after a module reload. */ }
  const controls = shadow.querySelector('.controls');
  const globe = shadow.querySelector('.globe-toggle');
  const panel = shadow.querySelector('.panel');
  const rocker = shadow.querySelector('.theme-switch');
  const lifetime = new AbortController();
  const earth = makeGlobe(globe, lifetime.signal);
  controls.style.setProperty('--earth', 'url("' + globeURL + '")');
  controls.style.setProperty('--switch', 'url("' + switchURL + '")');
  let currentLanguage;

  // Use the browser's top layer so sticky/scrolling toolbars cannot clip the panel.
  function place() {
    if (panel.hidden) return;
    const box = controls.getBoundingClientRect();
    if (!box.width || box.bottom < 0 || box.top > innerHeight) return close();
    const width = panel.offsetWidth, height = panel.offsetHeight;
    const left = Math.min(box.right, document.documentElement.clientWidth - 12) - width;
    const top = box.bottom + 10 + height <= innerHeight - 12 ? box.bottom + 10 : box.top - height - 10;
    panel.style.left = Math.max(12, left) + 'px';
    panel.style.top = Math.max(12, top) + 'px';
  }
  function close() {
    if (panel.hidden) return;
    panel.hidePopover?.();
    panel.hidden = true;
    globe.setAttribute('aria-expanded', 'false');
  }
  globe.addEventListener('click', event => {
    if (event.detail && earth.moved()) return;
    if (!panel.hidden) return close();
    panel.hidden = false;
    panel.showPopover?.();
    globe.setAttribute('aria-expanded', 'true');
    place();
    if (!event.detail) panel.querySelector('input:checked')?.focus({preventScroll:true});
  });
  rocker.addEventListener('click', () => {
    close();
    onTheme(controls.classList.contains('dark') ? 'light' : 'dark');
  });
  panel.addEventListener('change', ({target}) => {
    if (target.name === 'language') onLanguage(target.value);
    if (target.name === 'theme') onTheme(target.value);
  });
  const options = {signal: lifetime.signal, capture: true};
  for (const name of ['pointerdown', 'focusin']) {
    document.addEventListener(name, event => {
      if (panel.hidden) return;
      const path = event.composedPath();
      if (!path.includes(globe) && !path.includes(panel)) close();
    }, options);
  }
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    close();
    globe.focus({preventScroll:true});
  }, options);
  window.addEventListener('resize', place, options);
  window.addEventListener('scroll', place, options);
  window.addEventListener('pagehide', close, options);

  return {
    update(language, theme, dark) {
      controls.classList.toggle('dark', dark);
      rocker.setAttribute('aria-pressed', String(dark));
      if (language !== currentLanguage) {
        const zh = language === 'zh';
        currentLanguage = language;
        earth.face(language);
        const name = zh ? '语言与外观' : 'Language and appearance';
        globe.setAttribute('aria-label', name);
        globe.title = name + (zh ? ' · 拖动旋转地球' : ' · Drag to spin');
        panel.setAttribute('aria-label', name);
        rocker.title = zh ? '深色模式' : 'Dark mode';
        rocker.setAttribute('aria-label', rocker.title);
        const labels = zh ? ['语言', '外观', '跟随系统', '浅色', '深色'] :
          ['Language', 'Appearance', 'System', 'Light', 'Dark'];
        panel.querySelectorAll('legend, label span').forEach((node, i) => node.textContent = labels[i]);
      }
      for (const input of panel.querySelectorAll('input')) {
        input.checked = input.value === (input.name === 'language' ? language : theme);
        if (input.checked) {
          const rail = input.closest('.rail');
          rail.style.setProperty('--index', [...rail.children].indexOf(input.parentNode));
        }
      }
      place();
    },
    destroy() {
      close();
      lifetime.abort();
      shadow.replaceChildren();
    }
  };
}
