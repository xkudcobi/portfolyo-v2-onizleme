export function initCharacterEyes() {
  const eyes = [...document.querySelectorAll('.eye-overlay[data-eye-travel-x]')].map(overlay => {
    const pupil = overlay.querySelector('.eye-pupil-svg');
    return {
      overlay,
      pupil,
      cx: pupil.cx.baseVal.value,
      cy: pupil.cy.baseVal.value,
      maxX: Number(overlay.dataset.eyeTravelX),
      maxY: Number(overlay.dataset.eyeTravelY)
    };
  });
  if (!eyes.length) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let pointer;

  function draw() {
    frame = 0;
    for (const {overlay, pupil, cx, cy, maxX, maxY} of eyes) {
      const matrix = overlay.getScreenCTM();
      if (!matrix) continue;
      const point = pointer.matrixTransform(matrix.inverse());
      const dx = point.x - cx;
      const dy = point.y - cy;
      const limit = Math.max(1, Math.hypot(dx / maxX, dy / maxY));
      pupil.setAttribute('cx', (cx + dx / limit).toFixed(2));
      pupil.setAttribute('cy', (cy + dy / limit).toFixed(2));
    }
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const {pupil, cx, cy} of eyes) {
      pupil.setAttribute('cx', cx);
      pupil.setAttribute('cy', cy);
    }
  }

  addEventListener('pointermove', event => {
    if (reducedMotion.matches || event.pointerType === 'touch') return;
    pointer = new DOMPoint(event.clientX, event.clientY);
    if (!frame) frame = requestAnimationFrame(draw);
  }, {passive: true});
  addEventListener('pointerleave', reset);
  addEventListener('blur', reset);
  reducedMotion.addEventListener('change', reset);
}
