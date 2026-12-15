const root = document.documentElement;
function resolveSection() {
  if (location.hash === '#personal') history.replaceState(history.state, '', '#hobbies');
  if (location.hash === '#cv') history.replaceState(history.state, '', '#experience');
}
resolveSection();
try {
  if (localStorage.getItem('theme') === 'dark') root.dataset.theme = 'dark';
} catch { /* Storage is optional. */ }

document.addEventListener('DOMContentLoaded', () => {
  const theme = document.querySelector('#theme');
  const nav = document.querySelector('nav');
  const links = [...nav.querySelectorAll('a')];
  const lens = nav.querySelector('.lens');
  const hobbies = document.querySelector('.hobbies');
  const [daylight, lamplight] = hobbies.querySelectorAll('video');
  const selected = () => links.find(link => link.hash === location.hash) || links[0];
  const dark = () => root.dataset.theme === 'dark';

  // Fit one continuous lens to the actual text, including after font loading.
  let slide;
  function placeLens(link, move = false) {
    const from = lens.getBoundingClientRect();
    const to = link.getBoundingClientRect();
    const left = nav.getBoundingClientRect().left;
    const offset = to.x - from.x;
    slide?.cancel();
    lens.style.width = to.width + 'px';
    lens.style.transform = 'translateX(' + (to.x - left) + 'px)';
    if (!move || Math.abs(offset) < 1) return;

    // A little extra width during travel, then a short, damped settling motion.
    const stretch = Math.min(28, Math.abs(offset) * .22);
    const frame = (progress, extra, height, easing) => ({
      transform: 'translateX(' + (from.x - left + offset * progress - extra / 2) + 'px) scaleY(' + height + ')',
      width: (from.width + (to.width - from.width) * progress + extra) + 'px',
      backgroundPosition: '0 0, ' + (offset > 0 ? 1 - progress : progress) * 100 + '% 0, 0 0, 0 0',
      easing
    });
    slide = lens.animate([
      { ...frame(0, 0, 1, 'cubic-bezier(.31,0,.69,.4)'), offset: 0 },
      { ...frame(.34, stretch, 1.09, 'cubic-bezier(.27,.4,.34,1)'), offset: .27 },
      { ...frame(1.018, 1, 1.036, 'ease-in-out'), offset: .69 },
      frame(1, 0, 1, 'linear')
    ], { duration: 480 });
  }

  // Normal clicks and keyboard activation use native hash links. Sliding the
  // selector previews a destination and adds just one history entry on release.
  let drag;
  nav.addEventListener('dragstart', event => event.preventDefault());
  nav.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || !event.target.closest('a')) return;
    drag = { id: event.pointerId, start: event.clientX };
    nav.classList.add('pressed');
  });
  nav.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.target && Math.abs(event.clientX - drag.start) < 5) return;
    if (!drag.target) {
      nav.setPointerCapture(event.pointerId);
      slide?.cancel();
    }
    const distance = link => {
      const rect = link.getBoundingClientRect();
      return Math.abs(rect.x + rect.width / 2 - event.clientX);
    };
    drag.target = links.reduce((a, b) => distance(a) < distance(b) ? a : b);
    const bounds = nav.getBoundingClientRect();
    const width = drag.target.getBoundingClientRect().width;
    const inset = links[0].offsetLeft;
    const x = Math.max(inset, Math.min(event.clientX - bounds.x - width / 2, bounds.width - inset - width));
    lens.style.width = width + 'px';
    lens.style.transform = 'translateX(' + x + 'px)';
  });
  function release(event) {
    if (drag?.id !== event.pointerId) return;
    nav.classList.remove('pressed');
    if (drag.target) {
      if (event.type === 'pointerup' && selected() !== drag.target) location.hash = drag.target.hash;
      else placeLens(selected(), true);
    }
    drag = null;
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);

  // Match the two exposures on the same frame. Separate surfaces keep an
  // old white video frame from flashing through the night blend, or vice versa.
  let playing;
  function updateScenes() {
    if (selected().hash !== '#hobbies' || document.hidden) {
      playing?.pause();
      return;
    }
    const next = dark() ? lamplight : daylight;
    if (playing && playing !== next) {
      playing.pause();
      next.currentTime = playing.currentTime;
    }
    playing = next;
    next.muted = true;
    next.play().catch(() => { /* The poster remains available in low power mode. */ });
  }

  document.addEventListener('visibilitychange', updateScenes);

  theme.hidden = false;
  theme.setAttribute('aria-pressed', dark());
  function switchTheme() {
    root.dataset.theme = dark() ? 'light' : 'dark';
    theme.setAttribute('aria-pressed', dark());
    updateScenes();
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  }
  theme.addEventListener('click', switchTheme);

  function showSection(move) {
    resolveSection();
    if (gallery.open) gallery.close();
    const active = selected();
    for (const link of links) {
      if (link === active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    placeLens(active, move);
    updateScenes();
  }

  // Measure the stationary slot, never the tilted surface under the pointer.
  const axis = fraction => Math.min(1, Math.max(-1, 2 * fraction - 1)).toFixed(3);
  function turnGlass(event) {
    const box = hobbies.getBoundingClientRect();
    hobbies.style.setProperty('--turn', axis((event.clientX - box.left) / box.width));
  }
  hobbies.addEventListener('pointermove', turnGlass);
  hobbies.addEventListener('pointerdown', turnGlass);
  hobbies.addEventListener('pointerleave', () => hobbies.style.removeProperty('--turn'));

  function aimCard(event) {
    if (!event.isPrimary) return;
    const slot = event.currentTarget;
    const box = slot.getBoundingClientRect();
    slot.style.setProperty('--pointer-x', axis((event.clientX - box.left) / box.width));
    slot.style.setProperty('--pointer-y', axis((event.clientY - box.top) / box.height));
    if (event.type === 'pointerdown' && event.button === 0) slot.classList.add('pressed');
  }
  for (const slot of document.querySelectorAll('.project-slot')) {
    const releaseCard = () => slot.classList.remove('pressed');
    slot.addEventListener('dragstart', event => event.preventDefault());
    for (const type of ['pointerenter', 'pointermove', 'pointerdown']) slot.addEventListener(type, aimCard);
    for (const type of ['pointerup', 'pointerleave', 'pointercancel']) slot.addEventListener(type, releaseCard);
    window.addEventListener('blur', releaseCard);
  }

  // Read the gallery in card order. Without JS each thumbnail still opens its image.
  const gallery = document.querySelector('#gallery');
  const shots = [...document.querySelectorAll('.thumbnail img')];
  const picture = gallery.querySelector('img');
  const repository = gallery.querySelector('.repository');
  const caption = gallery.querySelector('p');
  let current = 0;
  function showShot(index) {
    current = (index + shots.length) % shots.length;
    const shot = shots[current];
    const project = shot.closest('.project-slot');
    repository.href = project.querySelector('.project-source').href;
    repository.querySelector('span').textContent = project.querySelector('h3').textContent;
    caption.textContent = shot.dataset.view + '  ·  ' + (current + 1) + ' / ' + shots.length;
    picture.src = shot.src;
    picture.alt = shot.alt;
  }
  function advance(step) {
    showShot(current + step);
    picture.animate([
      { opacity: .35, transform: 'translateX(' + step * 12 + 'px)' },
      { opacity: 1, transform: 'none' }
    ], { duration: 290, easing: 'cubic-bezier(.22,1,.32,1)' });
  }
  for (const preview of document.querySelectorAll('.preview')) {
    preview.setAttribute('aria-haspopup', 'dialog');
    preview.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showShot(shots.indexOf(preview.closest('.project-slot').querySelector('.thumbnail img')));
      gallery.showModal();
      for (const shot of shots) shot.loading = 'eager';
    });
  }
  gallery.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button?.dataset.step) advance(Number(button.dataset.step));
    else if (button || event.target === gallery) gallery.close();
  });
  gallery.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    advance(event.key === 'ArrowLeft' ? -1 : 1);
  });
  let start;
  picture.addEventListener('touchstart', event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  picture.addEventListener('touchend', event => {
    if (!start) return;
    const { clientX, clientY } = event.changedTouches[0];
    const dx = clientX - start.clientX;
    if (Math.abs(dx) > Math.max(40, Math.abs(clientY - start.clientY))) {
      advance(dx < 0 ? 1 : -1);
    }
    start = null;
  });
  showSection(false);
  window.addEventListener('hashchange', () => showSection(true));
  new ResizeObserver(() => placeLens(selected())).observe(nav);
});
