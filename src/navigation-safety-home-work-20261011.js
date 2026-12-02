// Runs independently of animation modules: a failed load must not hide the page.
(() => {
  // Safari gesture fallback: do not cancel single-finger scrolling or taps.
  const preventZoom = event => { if (event.cancelable) event.preventDefault(); };
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(type, preventZoom, { passive: false });
  }
  const root = document.documentElement;
  const classes = ['is-page-arriving', 'is-page-revealing', 'is-page-leaving', 'is-page-transitioning'];
  let timer = 0;

  function covered() {
    // The content loader owns its bounded deadline; do not release it early.
    if (root.hasAttribute("data-work-preview-loading") && root.dataset.loadingState === "loading" && document.querySelector(".content-loader")) return false;
    if (document.querySelector('.site-loader')) return true;
    if (classes.some(name => root.classList.contains(name))) return true;
    const menu = document.querySelector('.pixel-menu.is-open');
    if (menu && !menu.classList.contains('is-filled')) return true;
    const nav = menu?.querySelector('.pixel-menu-nav');
    const labels = nav && [...nav.querySelectorAll('.menu-label-reveal')];
    return Boolean(nav && (getComputedStyle(nav).visibility === 'hidden' || Number(getComputedStyle(nav).opacity) === 0 ||
      (labels.length && labels.every(label => Number(getComputedStyle(label).opacity) === 0))));
  }

  function recover() {
    clearTimeout(timer);
    timer = 0;
    window.dispatchEvent(new Event('effepinna:navigation-reset'));
    document.querySelector('.site-loader')?.remove();
    document.body?.classList.remove('is-loader-active');
    root.classList.remove(...classes);
    document.body?.classList.remove('is-menu-open');
    const menu = document.querySelector('.pixel-menu');
    menu?.classList.remove('is-open', 'is-filled');
    menu?.setAttribute('aria-hidden', 'true');
    const toggle = document.querySelector('.menu-toggle');
    toggle?.setAttribute('aria-expanded', 'false');
    toggle?.setAttribute('aria-label', 'Apri menu');
    try { sessionStorage.removeItem('effepinna:page-transition'); } catch {}
  }

  function watch() {
    if (!covered()) {
      clearTimeout(timer);
      timer = 0;
    } else if (!timer) {
      // Longer than the normal pixel reveal, including large desktop grids.
      timer = setTimeout(() => { timer = 0; if (covered()) recover(); }, 6000);
    }
  }

  const observer = new MutationObserver(watch);
  observer.observe(root, { attributes: true, attributeFilter: ['class'] });
  let observingBody = false;
  function observePage() {
    if (observingBody || !document.body) return;
    observingBody = true;
    const menu = document.querySelector('.pixel-menu');
    const nav = menu?.querySelector('.pixel-menu-nav');
    if (menu) observer.observe(menu, { attributes: true, attributeFilter: ['class'] });
    if (nav) observer.observe(nav, { attributes: true, attributeFilter: ['style'] });
    if (document.body) observer.observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true });
    // Some project pages have no arrival mask; consume their pending marker too.
    if (!root.classList.contains('is-page-arriving')) {
      try { sessionStorage.removeItem('effepinna:page-transition'); } catch {}
    }
    watch();
  }
  // "interactive" precedes deferred module completion, even if a fetch hangs.
  document.addEventListener('readystatechange', () => {
    if (document.readyState !== 'loading') observePage();
  });
  document.addEventListener('DOMContentLoaded', observePage);
  if (document.readyState !== 'loading') observePage();
  // Native navigation remains available when an animation module fails to load.
  document.addEventListener('click', event => {
    const toggle = event.target.closest?.('.menu-toggle');
    const menu = document.querySelector('.pixel-menu');
    if (!toggle || !menu || menu.dataset.navigationReady === 'true') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const open = !menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open);
    menu.classList.toggle('is-filled', open);
    document.body.classList.toggle('is-menu-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Chiudi menu' : 'Apri menu');
    const nav = menu.querySelector('.pixel-menu-nav');
    if (nav) {
      nav.style.opacity = open ? '1' : '0';
      nav.style.visibility = open ? 'visible' : 'hidden';
      nav.style.transform = 'none';
    }
    menu.querySelectorAll('.menu-label-reveal,.pixel-menu-home').forEach(label => {
      label.style.opacity = '1'; label.style.visibility = 'visible'; label.style.transform = 'none';
    });
    if (open) nav?.querySelector('a')?.focus({ preventScroll: true });
  }, true);
  document.addEventListener('keydown', event => {
    const menu = document.querySelector('.pixel-menu');
    if (event.key === 'Escape' && menu?.dataset.navigationReady !== 'true' && menu?.classList.contains('is-open')) recover();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') recover();
    watch();
  });
  window.addEventListener('pagehide', () => { clearTimeout(timer); timer = 0; });
  watch();
})();


