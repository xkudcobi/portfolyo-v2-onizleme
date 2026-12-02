export const typographyReady = document.fonts.load('700 1rem "Instrument Sans"', 'effepinna').catch(() => []);

const footer = document.querySelector('.site-footer');
let layoutFrame = 0;
let previousLayout = '';

function updateTypographyLayout() {
  layoutFrame = 0;
  if (footer) {
    const parts = [...footer.querySelectorAll('.footer-services-block, .footer-based, .footer-links')];
    const key = [innerWidth, innerHeight, ...parts.map(part => part.getBoundingClientRect().height)].join(':');
    if (key !== previousLayout) {
      previousLayout = key;
      // Keep the reveal normally; enlarged text must remain reachable on short screens.
      document.body.classList.remove('footer-in-flow');
      document.body.classList.toggle('footer-in-flow', footer.scrollHeight > footer.clientHeight + 2);
    }
  }
  window.ScrollTrigger?.refresh();
}

function requestTypographyLayout() {
  if (!layoutFrame) layoutFrame = requestAnimationFrame(updateTypographyLayout);
}

typographyReady.then(faces => {
  document.documentElement.dataset.fontStatus = faces.length ? 'instrument-sans' : 'fallback';
  requestTypographyLayout();
});
document.fonts.ready.then(requestTypographyLayout);
window.addEventListener('resize', requestTypographyLayout);
window.addEventListener('load', requestTypographyLayout, { once: true });
if (footer && 'ResizeObserver' in window) {
  const observer = new ResizeObserver(requestTypographyLayout);
  footer.querySelectorAll('.footer-services-block, .footer-based, .footer-links').forEach(part => observer.observe(part));
}


