const manifesto = document.querySelector('.about-manifesto');
const panel = manifesto?.querySelector('.about-manifesto-panel');
const tracks = [...(panel?.querySelectorAll('.about-manifesto-ruler') || [])];
const desktop = matchMedia('(min-width: 761px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

if (panel && tracks.length === 2) {
  let visible = false;
  let frame = 0;
  let lastTime = 0;
  let position = [0, 0];
  const active = () => manifesto.open && visible && desktop.matches && !reduced.matches;
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
  };
  const tick = time => {
    frame = 0;
    if (!active()) { stop(); return; }
    const rect = panel.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (innerHeight - rect.top) / (rect.height + innerHeight)));
    const target = [(progress - .5) * 240, (progress - .5) * -320];
    const delta = lastTime ? Math.min(50, time - lastTime) : 16.7;
    lastTime = time;
    const ease = 1 - Math.exp(-delta / 85);
    let settling = false;
    tracks.forEach((track, index) => {
      position[index] += (target[index] - position[index]) * ease;
      if (Math.abs(target[index] - position[index]) > .1) settling = true;
      track.style.transform = `translate3d(0, ${position[index].toFixed(2)}px, 0)`;
    });
    if (settling) frame = requestAnimationFrame(tick);
    else lastTime = 0;
  };
  const update = () => {
    if (!active()) { stop(); return; }
    if (!frame) frame = requestAnimationFrame(tick);
  };
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    update();
  }).observe(panel);
  new ResizeObserver(update).observe(panel);
  manifesto.addEventListener('toggle', update);
  window.addEventListener('scroll', update, {passive: true});
  window.addEventListener('resize', update, {passive: true});
  desktop.addEventListener('change', update);
  reduced.addEventListener('change', update);
}


