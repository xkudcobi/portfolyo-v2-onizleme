let initialized = false;

export function initMagneticCursor() {
  if (initialized) return;
  initialized = true;
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('./magnetic-cursor.css?v=20261005-text-04', import.meta.url).href;
  document.head.append(stylesheet);
  const dot = document.createElement('div');
  dot.className = 'magnetic-cursor';
  dot.setAttribute('aria-hidden', 'true');
  document.body.append(dot);
  const query = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const targets = 'a[href],button:not(:disabled)';
  const excluded = '.ragdoll-scene,[data-collaboration-ragdoll],.news-letter-stage,input:not([type="checkbox"]):not([type="radio"]),textarea,select,[contenteditable="true"],[data-cursor-ignore]';
  let mouse = {x: 0, y: 0}, position = {x: 0, y: 0};
  let frame = 0, lastTime = 0, seen = false, blocked = false;
  let shape = {width: 12, height: 12, radius: 6, morph: 0};
  let boxes = [], dirty = true, measured = 0;

  function isExcluded(el) {
    return Boolean(el?.closest(excluded) || (el?.matches('.footer-ragdoll-canvas') && /grab/.test(el.style.cursor)));
  }

  function outlineRect(el) {
    // Text CTAs include spacing above the label; frame the visible invitation.
    const range = document.createRange();
    range.selectNodeContents(el);
    const rect = range.getBoundingClientRect();
    if (rect.width && rect.height) return rect;
    return el.getBoundingClientRect();
  }

  function isTextCTA(el) {
    return (el.hasAttribute('data-cursor-anchor') || /[→↗↘]/u.test(el.textContent)) && !el.closest('.pixel-menu') && !el.querySelector('img,picture,video,canvas,svg,h1,h2,h3,h4,h5,h6,p') && !el.matches('.home-blog__article');
  }

  function hide() {
    dot.classList.remove('is-visible', 'is-anchored');
    document.documentElement.classList.remove('has-magnetic-cursor');
    cancelAnimationFrame(frame); frame = 0; lastTime = 0; seen = false;
  }
  function measure(time) {
    if (!dirty && time - measured < 120) return;
    measured = time; dirty = false;
    boxes = [...document.querySelectorAll(targets)].filter(el => isTextCTA(el) && !el.closest(excluded) && el.getAttribute('aria-disabled') !== 'true').flatMap(el => {
      const rect = outlineRect(el);
      const style = getComputedStyle(el);
      if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > innerHeight || style.visibility === 'hidden' || style.display === 'none') return [];
      return [{el, rect}];
    });
  }
  function surfaceIsRed(x, y) {
    for (const el of document.elementsFromPoint(x, y)) {
      if (el === dot) continue;
      const color = getComputedStyle(el).backgroundColor.match(/[\d.]+/g)?.map(Number);
      if (!color || (color[3] ?? 1) < .9) continue;
      return color[0] > 120 && color[0] > color[1] * 1.6 && color[0] > color[2] * 1.2;
    }
    return false;
  }
  function tick(time) {
    frame = 0;
    if (!seen || !query.matches || blocked || document.hidden) { hide(); return; }
    const hit = document.elementFromPoint(mouse.x, mouse.y);
    if (isExcluded(hit)) { hide(); return; }
    measure(time);
    const hovered = hit?.closest(targets);
    let anchor = null, distance = 25;
    for (const box of document.body.classList.contains('is-menu-open') ? [] : boxes) {
      const r = box.rect;
      const d = box.el === hovered ? 0 : Math.hypot(Math.max(r.left - mouse.x, 0, mouse.x - r.right), Math.max(r.top - mouse.y, 0, mouse.y - r.bottom));
      if (box.el === hovered || d < distance) {
        // Ignore controls covered by another layer, including the closed menu.
        const centerHit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        if (!centerHit || !box.el.contains(centerHit)) continue;
        anchor = box; distance = d;
        if (box.el === hovered) break;
      }
    }
    const target = {...mouse, width: 12, height: 12, radius: 6, morph: 0};
    if (anchor) {
      const r = outlineRect(anchor.el);
      const attraction = Math.max(0, 1 - distance / 25);
      target.x += (r.left + r.width / 2 - mouse.x) * attraction;
      target.y += (r.top + r.height / 2 - mouse.y) * attraction;
      target.width += (r.width + 16 - 12) * attraction;
      target.height += (r.height + 16 - 12) * attraction;
      target.radius = 6 * (1 - attraction);
      target.morph = attraction;
    }
    const dt = lastTime ? Math.min(50, time - lastTime) : 16.7;
    lastTime = time;
    const ease = 1 - Math.exp(-dt / 78);
    position.x += (target.x - position.x) * ease;
    position.y += (target.y - position.y) * ease;
    const shapeEase = 1 - Math.exp(-dt / 95);
    for (const key of ['width', 'height', 'radius', 'morph']) shape[key] += (target[key] - shape[key]) * shapeEase;
    if (Math.abs(target.radius-shape.radius) < .1) shape.radius = target.radius;
    dot.style.transform = `translate3d(${position.x.toFixed(2)}px,${position.y.toFixed(2)}px,0) translate(-50%,-50%)`;
    dot.style.width = `${shape.width.toFixed(2)}px`;
    dot.style.height = `${shape.height.toFixed(2)}px`;
    dot.style.borderRadius = `${shape.radius.toFixed(2)}px`;
    dot.style.setProperty('--cursor-morph', shape.morph.toFixed(4));
    dot.classList.add('is-visible');
    dot.classList.toggle('is-anchored', Boolean(anchor));
    dot.classList.toggle('is-inverse', surfaceIsRed(position.x, position.y));
    document.documentElement.classList.add('has-magnetic-cursor');
    if (Math.hypot(target.x-position.x, target.y-position.y) > .1 || ['width','height','radius'].some(key => Math.abs(target[key]-shape[key]) > .1) || Math.abs(target.morph-shape.morph) > .001) frame = requestAnimationFrame(tick);
    else lastTime = 0;
  }
  function update() { if (seen && query.matches && !frame) frame = requestAnimationFrame(tick); }
  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !query.matches) return;
    mouse = {x: event.clientX, y: event.clientY};
    if (!seen) {position = {...mouse}; shape = {width: 12, height: 12, radius: 6, morph: 0};}
    seen = true; update();
  }, {passive: true});
  const layoutChanged = () => {dirty = true; update();};
  addEventListener('scroll', layoutChanged, {passive: true});
  addEventListener('resize', layoutChanged, {passive: true});
  document.addEventListener('toggle', layoutChanged, true);
  document.addEventListener('pointerleave', hide);
  addEventListener('blur', hide);
  addEventListener('pagehide', hide);
  document.addEventListener('visibilitychange', () => {if (document.hidden) hide();});
  query.addEventListener('change', hide);
  // Drags keep their original cursor and event handling.
  document.addEventListener('pointerdown', event => {blocked = isExcluded(event.target) || Boolean(event.target.closest('#stage')); if (blocked) hide();}, {passive: true});
  document.addEventListener('pointerup', () => {blocked = false;}, {passive: true});
  new MutationObserver(layoutChanged).observe(document.body, {attributes: true, attributeFilter: ['class','data-collaboration','open'], childList: true, subtree: false});
}


