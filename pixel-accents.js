const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const accents = {
  click: {color: '#f7cf81', pixels: 4, distance: 12, duration: 200},
  note: {color: '#f6d581', pixels: 6, distance: 22, duration: 360},
  session: {color: '#b0afff', pixels: 12, distance: 35, duration: 500},
  tomorrow: {color: '#8edbf3', pixels: 6, distance: 28, duration: 440},
  unblocked: {color: '#9ceac0', pixels: 8, distance: 28, duration: 420},
};

function enabled() {
  return !document.hidden && !reducedMotion.matches
    && document.documentElement.dataset.deskMotion !== 'off'
    && localStoragePreference();
}

function localStoragePreference() {
  const toggle = document.getElementById('note-pixelfx-toggle');
  if (toggle) return toggle.checked;
  try {
    return localStorage.getItem('max-note-pixelfx') !== 'off';
  } catch {
    return true;
  }
}

function play(kind, x, y) {
  const effect = accents[kind];
  if (!Object.hasOwn(accents, kind) || !enabled() || !Number.isFinite(x) || !Number.isFinite(y)) return;
  document.querySelector(`[data-pixel-accent="${kind}"]`)?.remove();
  const burst = document.createElement('span');
  burst.dataset.pixelAccent = kind;
  burst.setAttribute('aria-hidden', 'true');
  Object.assign(burst.style, {position: 'fixed', left: x + 'px', top: y + 'px', pointerEvents: 'none', zIndex: '61'});
  document.body.append(burst);
  let lastAnimation;
  for (let index = 0; index < effect.pixels; index++) {
    const angle = index * 2 * Math.PI / effect.pixels;
    const radius = effect.distance;
    const dx = Math.cos(angle) * radius + (kind === 'tomorrow' ? radius : 0);
    const dy = Math.sin(angle) * radius;
    const pixel = document.createElement('i');
    Object.assign(pixel.style, {position: 'absolute', width: '4px', height: '4px', background: effect.color});
    burst.append(pixel);
    lastAnimation = pixel.animate([
      {transform: kind === 'session' ? `translate(${dx}px,${dy}px)` : 'translate(0,0)', opacity: 1},
      {transform: kind === 'session' ? 'translate(0,0)' : `translate(${dx}px,${dy}px)`, opacity: 0},
    ], {duration: effect.duration, easing: 'steps(6,end)'});
  }
  lastAnimation.finished.then(() => burst.remove(), () => burst.remove());
}

document.addEventListener('max-pixelfx-play', ({detail}) => {
  if (detail) play(detail.kind, detail.x, detail.y);
});
document.addEventListener('click', event => {
  if (event.detail && event.button === 0 && event.target.closest?.('button:not(:disabled), a[href], summary')) {
    play('click', event.clientX, event.clientY);
  }
});

function clearAccents() {
  document.querySelectorAll('[data-pixel-accent]').forEach(element => element.remove());
}
document.addEventListener('max-pixelfx-stop', clearAccents);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearAccents(); });
reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) clearAccents(); });
