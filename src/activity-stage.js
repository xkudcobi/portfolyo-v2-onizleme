import {
  computeStats, drawGrid, drawRing, drawSkyline, drawTerminal,
  formatDay, gridDuration, hitTest, loadContributions, trimEmptyStart,
} from '../assets/personal/activity-drawing.js';

const drawings = { grid: drawGrid, skyline: drawSkyline, ring: drawRing, terminal: drawTerminal };
const number = new Intl.NumberFormat('tr-TR');

export function mountActivity(section, reducedMotion) {
  const stage = section.querySelector('[data-activity-stage]');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const tip = section.querySelector('[data-activity-tip]');
  const buttons = [...stage.querySelectorAll('[data-activity-mode]')];
  const summary = section.querySelector('[data-activity-summary]');
  const contributions = loadContributions();
  const onPhone = matchMedia('(max-width: 639px)');
  const scene = { c: contributions, s: computeStats(contributions), hover: -1, hits: [] };
  summary.textContent = `${number.format(scene.s.total)} katkı · ${number.format(scene.s.activeDays)} aktif gün`;
  summary.hidden = false;
  canvas.setAttribute('aria-label', `GitHub ve diğer çalışmalar. ${summary.textContent}.`);
  stage.hidden = false;

  let width = 0;
  let height = 0;
  let inView = false;
  let mode = 'grid';
  let autoAdvance = true;
  let elapsed = 0;
  let lastFrame = null;
  let frame = 0;

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function clearHover() {
    scene.hover = -1;
    tip.hidden = true;
  }

  function selectMode(nextMode, byUser) {
    if (byUser) autoAdvance = false;
    mode = nextMode;
    elapsed = 0;
    lastFrame = null;
    clearHover();
    scene.hits.length = 0;
    section.classList.toggle('portfolio-activity--terminal', mode === 'terminal');
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.activityMode === mode)));
    schedule();
  }

  function render(now) {
    frame = 0;
    if (!width || !height) return;
    const moving = inView && !reducedMotion.matches;
    if (moving) {
      if (lastFrame !== null) elapsed += now - lastFrame;
      lastFrame = now;
      if (autoAdvance && mode === 'grid' && elapsed >= gridDuration(scene.c) + 600) {
        selectMode('skyline', false);
        lastFrame = now;
      }
    }

    ctx.clearRect(0, 0, width, height);
    const more = drawings[mode]({ ctx, w: width, h: height, t: reducedMotion.matches ? Infinity : elapsed }, scene);
    if (moving && (more || (autoAdvance && mode === 'grid'))) schedule();
    else lastFrame = null;
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    schedule();
  }

  function fitData() {
    scene.c = onPhone.matches ? trimEmptyStart(contributions) : contributions;
    scene.hits.length = 0;
    clearHover();
    schedule();
  }

  function showDay(event) {
    const bounds = canvas.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const hovered = hitTest(scene.hits, x, y);
    if (hovered !== scene.hover) schedule();
    scene.hover = hovered;
    tip.hidden = hovered < 0;
    if (tip.hidden) return;
    tip.textContent = `${number.format(scene.c.counts[hovered])} katkı · ${formatDay(scene.c, hovered)}`;
    const halfWidth = tip.offsetWidth / 2 + 8;
    tip.style.left = `${Math.max(halfWidth, Math.min(x, width - halfWidth))}px`;
    tip.style.top = `${Math.max(tip.offsetHeight + 12, y)}px`;
  }

  for (const button of buttons) button.addEventListener('click', () => selectMode(button.dataset.activityMode, true));
  canvas.addEventListener('pointermove', showDay);
  canvas.addEventListener('pointerdown', showDay);
  canvas.addEventListener('pointerleave', () => { clearHover(); schedule(); });
  onPhone.addEventListener('change', fitData);
  reducedMotion.addEventListener('change', () => { lastFrame = null; schedule(); });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= .22;
    if (inView) schedule();
    else {
      lastFrame = null;
      clearHover();
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    }
  }, { threshold: [.22] }).observe(stage);
  fitData();
  resize();
}
