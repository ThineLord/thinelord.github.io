// The foreground pieces have eighteen real views. Keep the hit plane still
// while moving them at different depths, so a lifted piece never chases input.
(() => {
  const scene = document.querySelector('.hobbies');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(-1, Math.min(1, value));
  const pieces = ['.ace', '.mahjong', '.skis'].map(name => scene.querySelector(name));
  const [ace, tile, skis] = pieces;
  const flights = new Map();
  let drag, moved, turn = 0;

  function aim(x, y = 0) {
    turn = clamp(x);
    scene.style.setProperty('--turn', turn.toFixed(3));
    scene.style.setProperty('--sway', clamp(y).toFixed(3));
  }
  function point(event) {
    const r = scene.getBoundingClientRect();
    return [(event.clientX - r.left) / r.width, (event.clientY - r.top) / r.height];
  }
  function pieceAt(x, y) {
    // Foreground first. The ball and the wooden piece share a single light pass.
    if (y > .58 && y < .88 && Math.abs(x - .44 + .24 * (y - .72) - turn * .026) < .125) return tile;
    if (y > .32 && y < .74 && Math.abs(x - .205 - .24 * (y - .52) - turn * .017) < .14) return ace;
    if (x > .66 && y < .47 && x + .39 * y > .8) return skis;
    return scene;
  }
  function toss(piece) {
    const prop = piece === scene ? '--rebound' : '--toss';
    const height = parseFloat(getComputedStyle(piece).getPropertyValue(prop)) || 0;
    flights.get(piece)?.cancel();
    const flight = piece.animate([
      { [prop]: height, easing: 'cubic-bezier(.2,.64,.36,1)' },
      { [prop]: 1, offset: .32, easing: 'cubic-bezier(.44,0,.5,1)' },
      { [prop]: -.13, offset: .71, easing: 'ease-out' },
      { [prop]: 0 }
    ], { duration: piece === tile ? 620 : 780 });
    flights.set(piece, flight);
    flight.onfinish = () => flights.delete(piece);
  }

  scene.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    const [x, y] = point(e);
    drag = {id: e.pointerId, x, y, turn};
    moved = false;
    scene.setPointerCapture(e.pointerId);
  });
  scene.addEventListener('pointermove', e => {
    if (!e.isPrimary) return;
    const [x, y] = point(e);
    if (drag?.id === e.pointerId) {
      if (!moved && Math.hypot(x - drag.x, y - drag.y) < .015) return;
      moved = true;
      aim(drag.turn + (x - drag.x) * 3.2, (y - drag.y) * 2);
    } else if (!reduced.matches && e.pointerType !== 'touch') {
      aim((x - .5) * 1.6, (y - .5) * 1.65);
    }
  });
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    drag = null;
    if (reduced.matches) return;
    const [x, y] = point(e);
    if (e.type === 'pointerup' && e.pointerType !== 'touch' && x > 0 && x < 1 && y > 0 && y < 1) {
      aim((x - .5) * 1.6, (y - .5) * 1.65);
    } else aim(0);
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) scene.addEventListener(type, release);
  scene.addEventListener('pointerleave', () => { if (!drag && !reduced.matches) aim(0); });
  scene.addEventListener('click', e => {
    if (e.detail && moved) return;
    if (reduced.matches) aim(turn > 0 ? -.7 : .7);
    else if (e.detail) toss(pieceAt(...point(e)));
    else [ace, scene, tile, skis].forEach(toss);
  });
  scene.addEventListener('keydown', e => {
    if (e.metaKey || e.altKey || e.ctrlKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    aim(turn + (e.key === 'ArrowLeft' ? -.3 : .3));
  });
  function reset() {
    drag = null;
    for (const flight of flights.values()) flight.cancel();
    flights.clear();
    aim(0);
  }
  reduced.addEventListener('change', reset);
  document.addEventListener('visibilitychange', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('hashchange', reset);
})();
