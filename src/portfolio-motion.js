import { mountActivity } from './activity-stage.js';

const reducedMotion = window.EffepinnaMotionPolicy?.nativeMotionQuery
  ?? matchMedia('(prefers-reduced-motion: reduce)');
const activity = document.querySelector('[data-portfolio-activity]');
if (activity) mountActivity(activity, reducedMotion);

const star = document.querySelector('[data-portfolio-star]');
const hands = document.querySelector('[data-portfolio-hands]');
const handsCanvas = hands.querySelector('canvas');
const visible = new Set();
let renderer;
let loadingHands = false;
let frame = 0;
let lastHandsFrame = 0;

function progress(position, start, end) {
  const value = (innerHeight * start - position) / (innerHeight * (start - end));
  return Math.max(0, Math.min(1, value));
}

function smoothStep(value) {
  return value * value * (3 - 2 * value);
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(render);
}

function render(now) {
  frame = 0;
  const reduced = reducedMotion.matches;
  if (visible.has(star)) {
    const { top, height } = star.getBoundingClientRect();
    const center = top + height / 2;
    const form = reduced ? 1 : smoothStep(progress(top, .88, .10));
    const shift = reduced ? 0 : smoothStep(progress(center, .47, .19));
    star.style.setProperty('--star-progress', form);
    star.style.setProperty('--star-shift', shift);
  }

  if (visible.has(hands)) {
    const reach = reduced ? 1 : smoothStep(progress(hands.getBoundingClientRect().top, .87, .20));
    hands.style.setProperty('--hands-gap', `${(1 - reach) * -22}%`);
    if (renderer && !reduced && now - lastHandsFrame >= 31) {
      renderer.reach = .55 + reach * .45;
      renderer.frame(lastHandsFrame ? Math.min((now - lastHandsFrame) / 1000, .1) : 0);
      hands.classList.add('portfolio-hands--ready');
      lastHandsFrame = now;
    }
    if (renderer && !reduced) schedule();
  }
}

async function loadHands() {
  if (loadingHands || reducedMotion.matches) return;
  loadingHands = true;

  try {
    if (!handsCanvas.getContext('webgl2', { alpha: true, antialias: false })) return;
    const [module] = await Promise.all([
      import('../assets/personal/hands/CodeHands-DLleNyrP.js'),
      document.fonts.load('700 12px "JetBrains Mono"').catch(() => []),
    ]);
    renderer = new module.CodeHands(handsCanvas);
    new ResizeObserver(() => { renderer.resize(); schedule(); }).observe(handsCanvas);
    schedule();
  } catch {
    // The vector hands remain visible if WebGL or the renderer is unavailable.
  }
}

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting) visible.add(entry.target);
    else visible.delete(entry.target);
    if (entry.target === hands) {
      lastHandsFrame = 0;
      if (entry.isIntersecting) loadHands();
    }
  }
  schedule();
}, { rootMargin: '12% 0px' });

observer.observe(star);
observer.observe(hands);
addEventListener('scroll', () => { if (visible.size) schedule(); }, { passive: true });
addEventListener('resize', schedule, { passive: true });
reducedMotion.addEventListener('change', () => {
  lastHandsFrame = 0;
  hands.classList.toggle('portfolio-hands--ready', Boolean(renderer) && !reducedMotion.matches);
  if (visible.has(hands)) loadHands();
  schedule();
});
hands.addEventListener('pointermove', event => {
  if (!reducedMotion.matches) renderer?.pointAt(event.clientX, event.clientY);
});
hands.addEventListener('pointerleave', () => renderer?.pointAt(null));
handsCanvas.addEventListener('webglcontextlost', () => {
  hands.classList.remove('portfolio-hands--ready');
  renderer = undefined;
});
