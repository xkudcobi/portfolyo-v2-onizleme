// Only the character catches touch gestures. Empty canvas space keeps native scroll.
export function createRagdollTouchSurface(container, segments, down) {
  const coarse = matchMedia('(any-pointer: coarse)');
  const surface = document.createElement('div');
  surface.className = 'ragdoll-touch-surface';
  surface.setAttribute('aria-hidden', 'true');
  surface.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:3';
  const targets = segments.map(({a,b,name}) => {
    const target = document.createElement('div');
    target.dataset.ragdollPointA = a;
    target.dataset.ragdollPointB = b;
    if (name) target.dataset.ragdollPart = name;
    // HTML hit areas give Safari touch-action before finger contact. Padding
    // belongs to the grab target too, rather than failing a second pixel test.
    target.style.cssText = 'position:absolute;left:0;top:0;border-radius:999px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none';
    surface.append(target);
    return target;
  });
  const inputChange = () => targets.forEach(target => { target.style.pointerEvents = coarse.matches ? 'auto' : 'none'; });
  inputChange();
  coarse.addEventListener('change', inputChange);
  surface.addEventListener('pointerdown', down, { passive: false });
  container.append(surface);
  return {
    update(points, scale, cameraX = 0, cameraY = 0) {
      segments.forEach(({a,b,radius}, index) => {
        const start = points[a], end = points[b];
        const target = targets[index];
        const padding = Math.max(22, radius*scale + 8);
        const length = Math.hypot(end.x-start.x, end.y-start.y);
        target.style.width = `${length + padding*2}px`;
        target.style.height = `${padding*2}px`;
        target.style.transform = `translate(${(start.x+end.x)/2-cameraX}px,${(start.y+end.y)/2-cameraY}px) translate(-50%,-50%) rotate(${Math.atan2(end.y-start.y,end.x-start.x)}rad)`;
      });
    },
    set enabled(value) { surface.style.display = value ? '' : 'none'; },
    destroy() { coarse.removeEventListener('change', inputChange); surface.removeEventListener('pointerdown', down); surface.remove(); },
  };
}


