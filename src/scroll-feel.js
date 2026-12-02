// Smooth wheel input while keeping real document scrolling and fixed layers.
export function initScrollFeel() {
  const query = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let frame = 0, target = scrollY, current = scrollY, written = scrollY, previous = 0;
  const stop = () => {cancelAnimationFrame(frame); frame = 0; target = current = written = scrollY;};
  function tick(time) {
    const dt = Math.min((time - previous) / 1000 || 1 / 60, .04); previous = time;
    target = Math.max(0, Math.min(target, document.documentElement.scrollHeight - innerHeight));
    current += (target - current) * (1 - Math.exp(-dt / .14));
    if (Math.abs(target - current) < .5) current = target;
    scrollTo({top: current, behavior: 'instant'}); written = scrollY;
    frame = current === target ? 0 : requestAnimationFrame(tick);
  }
  function wheel(event) {
    if (!query.matches || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
    if (document.body.classList.contains('is-menu-open') || document.body.classList.contains('is-loader-active') || document.documentElement.classList.contains('is-page-leaving') || document.documentElement.classList.contains('is-page-arriving') || getComputedStyle(document.body).overflow === 'hidden') {stop(); return;}
    for (let node = event.target; node instanceof Element && node !== document.body; node = node.parentElement) {
      if (node.matches('input,textarea,select,[contenteditable],.news-letter,.menu-overlay,[role="dialog"],dialog')) return;
      if (node.scrollHeight > node.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(node).overflowY)) return;
    }
    event.preventDefault();
    if (!frame) target = current = written = scrollY;
    const delta = event.deltaY * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? innerHeight : 1);
    target = Math.max(0, Math.min(target + delta, document.documentElement.scrollHeight - innerHeight));
    if (!frame) {previous = performance.now(); frame = requestAnimationFrame(tick);}
  }
  const externalScroll = () => {if (frame && Math.abs(scrollY - written) > 2) stop();};
  const key = event => {if (['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key)) stop();};
  addEventListener('wheel', wheel, {passive: false}); addEventListener('scroll', externalScroll, {passive: true});
  addEventListener('pointerdown', stop, {passive: true}); addEventListener('touchstart', stop, {passive: true});
  addEventListener('keydown', key); addEventListener('blur', stop); addEventListener('resize', stop); query.addEventListener('change', stop);
  return () => {stop(); removeEventListener('wheel', wheel); removeEventListener('scroll', externalScroll); removeEventListener('pointerdown', stop); removeEventListener('touchstart', stop); removeEventListener('keydown', key); removeEventListener('blur', stop); removeEventListener('resize', stop); query.removeEventListener('change', stop);};
}


