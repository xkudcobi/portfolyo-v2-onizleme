const SVG_NS = 'http://www.w3.org/2000/svg';
const EYE_BACKGROUND = new URL('../assets/personal/karakter/portrait-eyes.webp', import.meta.url).href;
const FRONT = {
  viewBox: '4 30 920 920',
  maxX: 10,
  maxY: 4,
  eyes: [
    {x: 359, y: 534, outline: 'M306 538 Q328 514 359 512 Q388 510 414 539 Q358 573 306 538Z'},
    {x: 580, y: 532, outline: 'M532 538 Q550 514 580 512 Q612 508 630 537 Q582 572 532 538Z'},
  ],
};
const PROFILE = {
  viewBox: '106 9 1182 1182',
  maxX: 24,
  maxY: 7,
  eyes: [{x: 378, y: 621, outline: 'M313 623 Q371 565 448 618 Q378 677 313 623Z'}],
};

function addEyeOverlay(portrait, portraitIndex) {
  const profile = portrait.dataset.characterPortrait === 'profile';
  const {viewBox, eyes, maxX, maxY} = profile ? PROFILE : FRONT;
  const overlay = document.createElementNS(SVG_NS, 'svg');
  overlay.setAttribute('viewBox', viewBox);
  overlay.setAttribute('class', 'eye-overlay');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.setAttribute('focusable', 'false');
  if (!profile) overlay.style.visibility = 'hidden';

  overlay.innerHTML = eyes.map(({x, y, outline}, index) => {
    const clipId = `character-eye-${portraitIndex}-${index}`;
    const iris = profile
      ? `<ellipse cx="${x}" cy="${y}" rx="17" ry="20" fill="#2c231e"/>`
      : `<circle cx="${x}" cy="${y}" r="22" fill="#63281e"/>
         <circle cx="${x}" cy="${y}" r="14" fill="#33140e"/>
         <ellipse cx="${x - 7}" cy="${y - 10}" rx="5" ry="4" fill="#ffebe1"/>`;
    return `
      <defs><clipPath id="${clipId}"><path d="${outline}"/></clipPath></defs>
      <g clip-path="url(#${clipId})">
        ${profile ? '' : `<image href="${EYE_BACKGROUND}" x="4" y="30" width="920" height="920"/>`}
        <g data-iris="${index}">${iris}</g>
      </g>`;
  }).join('');
  portrait.append(overlay);
  return {overlay, eyes, maxX, maxY, profile, irises: [...overlay.querySelectorAll('[data-iris]')]};
}

export function initCharacterEyes() {
  const portraits = [...document.querySelectorAll('[data-character-portrait]')];
  if (!portraits.length) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const background = new Image();
  const indexed = portraits.map((portrait, index) => ({portrait, index}));
  const profiles = indexed.filter(({portrait}) => portrait.dataset.characterPortrait === 'profile');
  const fronts = indexed.filter(({portrait}) => portrait.dataset.characterPortrait !== 'profile');
  const overlays = profiles.map(({portrait, index}) => addEyeOverlay(portrait, index));
  let frame = 0;
  let pointer;

  function draw() {
    frame = 0;
    for (const {overlay, irises, eyes, maxX, maxY} of overlays) {
      const matrix = overlay.getScreenCTM();
      if (!matrix) continue;
      const point = pointer.matrixTransform(matrix.inverse());
      for (const [index, iris] of irises.entries()) {
        const {x, y} = eyes[index];
        const dx = point.x - x;
        const dy = point.y - y;
        const limit = Math.max(1, Math.hypot(dx / maxX, dy / maxY));
        iris.setAttribute('transform', `translate(${dx / limit} ${dy / limit})`);
      }
      overlay.style.visibility = 'visible';
    }
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const {overlay, profile, irises} of overlays) {
      if (profile) irises[0].removeAttribute('transform');
      else overlay.style.visibility = 'hidden';
    }
  }

  addEventListener('pointermove', event => {
    if (reducedMotion.matches || event.pointerType === 'touch') return;
    if (fronts.length && !background.src) {
      background.onload = () => {
        overlays.push(...fronts.map(({portrait, index}) => addEyeOverlay(portrait, index)));
      };
      background.src = EYE_BACKGROUND;
    }
    if (!overlays.length) return;
    pointer = new DOMPoint(event.clientX, event.clientY);
    if (!frame) frame = requestAnimationFrame(draw);
  }, {passive: true});
  document.documentElement.addEventListener('pointerleave', reset);
  addEventListener('blur', reset);
  reducedMotion.addEventListener('change', reset);
}
