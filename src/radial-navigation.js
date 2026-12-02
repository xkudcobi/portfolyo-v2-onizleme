import { prepareMenuNavigation, createMenuReveal } from './menu-motion.js?v=20261005-it-work-05';
import { createRadialNoise } from './radial-noise.js?v=20261005-02';

export function initRadialNavigation() {
  const root = document.documentElement;
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.pixel-menu');
  const grid = menu?.querySelector('.pixel-menu-grid');
  const nav = menu?.querySelector('.pixel-menu-nav');
  if (!toggle || !menu || !grid || !nav || menu.dataset.navigationReady === 'true') return;
  prepareMenuNavigation(nav);
  const links = [...nav.querySelectorAll('a')];
  const gsap = window.gsap;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const noise = createRadialNoise(grid);
  menu.classList.add('has-radial-noise');
  let open = false, requestedOpen = false, navigating = false, labelsTween = null, navTween = null;
  let lastFocus = null, navigationTimer = 0, navigationHref = null, arrivalVersion = 0;
  const pageClasses = ['is-page-arriving', 'is-page-revealing', 'is-page-leaving', 'is-page-transitioning'];
  const pending = value => {
    try { if (value) sessionStorage.setItem('effepinna:page-transition', 'pending');
      else sessionStorage.removeItem('effepinna:page-transition'); } catch {}
  };
  const refresh = () => window.ScrollTrigger?.refresh();
  function expanded(value) {
    open = value;
    document.body.classList.toggle('is-menu-open', value);
    menu.classList.toggle('is-open', value);
    if (!value) menu.classList.remove('is-filled');
    menu.setAttribute('aria-hidden', String(!value));
    toggle.setAttribute('aria-expanded', String(value));
    toggle.setAttribute('aria-label', value ? 'Chiudi menu' : 'Apri menu');
  }
  function hideLabels() {
    labelsTween?.kill(); navTween?.kill();
    nav.style.opacity = '0'; nav.style.visibility = 'hidden';
  }
  function showLabels() {
    nav.style.opacity = '1'; nav.style.visibility = 'visible'; nav.style.transform = 'none';
    if (gsap && !reduced.matches) labelsTween = createMenuReveal(nav, gsap).timeScale(1.6);
    else nav.querySelectorAll('.menu-label-reveal,.pixel-menu-home').forEach(label => {
      label.style.opacity = '1'; label.style.visibility = 'visible'; label.style.transform = 'none';
    });
  }
  function reset() {
    // A recovery must honor an accepted click instead of returning to its source.
    if (navigationHref) { commitNavigation(); return; }
    arrivalVersion++;
    clearTimeout(navigationTimer); noise.set(0); hideLabels();
    navigating = requestedOpen = false; expanded(false); root.classList.remove(...pageClasses); pending(false);
    try { sessionStorage.removeItem('effepinna:transition-origin'); } catch {}
  }
  function finishClose(href) {
    expanded(false); refresh();
    if (href) location.assign(href);
    else if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true });
  }
  function closeMenu(href = null) {
    if (!open || navigating) return;
    requestedOpen = false;
    labelsTween?.kill(); navTween?.kill();
    menu.classList.remove('is-filled');
    if (gsap && !reduced.matches) navTween = gsap.to(nav, {autoAlpha: 0, y: -10, duration: .12, ease: 'power2.in'});
    else hideLabels();
    if (reduced.matches) { noise.set(0); finishClose(href); }
    else noise.animate(0, 440, () => finishClose(href));
  }
  function openMenu() {
    if (navigating) return;
    requestedOpen = true;
    if (!open) lastFocus = document.activeElement;
    hideLabels(); expanded(true); menu.classList.remove('is-filled'); nav.scrollTop = 0;
    noise.setOrigin(); noise.setShape('hole');
    let revealed = false;
    const reveal = () => { if (!revealed) { revealed = true; showLabels(); } };
    const complete = () => { menu.classList.add('is-filled'); reveal(); links[0]?.focus({preventScroll: true}); };
    if (reduced.matches) { noise.set(1); complete(); }
    else noise.animate(1, 560, complete, value => { if (value > .82) reveal(); });
  }
  function eligible(link) {
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || link.hasAttribute('download') || (link.target && link.target !== '_self')) return false;
    try {
      const url = new URL(href, location.href);
      return url.origin === location.origin && (url.pathname !== location.pathname || url.search !== location.search);
    } catch { return false; }
  }
  function clickOrigin(event, link) {
    const box = link.getBoundingClientRect();
    let x = event.detail ? event.clientX : box.left + box.width / 2;
    let y = event.detail ? event.clientY : box.top + box.height / 2;
    const dot = document.querySelector('.magnetic-cursor.is-visible');
    if (event.detail && event.pointerType !== 'touch' && dot) {
      const cursor = dot.getBoundingClientRect();
      x = cursor.left + cursor.width / 2; y = cursor.top + cursor.height / 2;
    }
    return { x: Math.max(0, Math.min(1, x / innerWidth)), y: Math.max(0, Math.min(1, y / innerHeight)) };
  }
  function commitNavigation() {
    if (!navigationHref) return;
    clearTimeout(navigationTimer);
    noise.stop(); menu.classList.add('is-filled'); pending(true); root.classList.add('is-page-leaving');
    location.assign(navigationHref);
  }
  function navigate(href, origin) {
    if (navigating) return;
    const wasFilled = menu.classList.contains('is-filled');
    navigationHref = href;
    navigating = true; hideLabels(); root.classList.add('is-page-transitioning'); expanded(true);
    noise.setOrigin(origin); noise.setShape('disc');
    try { sessionStorage.setItem('effepinna:transition-origin', JSON.stringify(origin)); } catch {}
    // Native navigation still runs if the browser suspends animation frames.
    navigationTimer = setTimeout(commitNavigation, 900);
    const leave = () => {
      menu.classList.add('is-filled'); pending(true); root.classList.add('is-page-leaving');
      clearTimeout(navigationTimer);
      navigationTimer = setTimeout(commitNavigation, 0);
    };
    if (wasFilled || reduced.matches) { noise.set(1); leave(); }
    else { menu.classList.remove('is-filled'); noise.animate(1, 480, leave); }
  }
  toggle.addEventListener('click', () => requestedOpen ? closeMenu() : openMenu());
  document.querySelectorAll('a[href]').forEach(link => link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (eligible(link)) { event.preventDefault(); navigate(link.href, clickOrigin(event, link)); }
    else if (nav.contains(link) && !link.hasAttribute('download') && (!link.target || link.target === '_self')) {
      event.preventDefault(); closeMenu(link.href);
    }
  }));
  addEventListener('keydown', event => {
    if (event.key === 'Escape' && open && !navigating) closeMenu();
    if (event.key === 'Tab' && open) {
      if (nav.style.visibility === 'hidden') { event.preventDefault(); toggle.focus(); return; }
      const focusable = [toggle, ...links];
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !menu.contains(document.activeElement) && document.activeElement !== toggle)) {
        event.preventDefault(); first.focus();
      }
    }
  });
  addEventListener('resize', () => noise.resize());
  addEventListener('effepinna:navigation-reset', reset);
  addEventListener('pagehide', () => { noise.stop(); labelsTween?.kill(); navTween?.kill(); clearTimeout(navigationTimer); navigationHref = null; });
  addEventListener('pageshow', event => { if (event.persisted) reset(); });
  reduced.addEventListener('change', reset);
  // Clear a fallback menu if this module arrived late.
  if (menu.classList.contains('is-open')) reset();
  const arriving = root.classList.contains('is-page-arriving');
  try {
    const origin = JSON.parse(sessionStorage.getItem('effepinna:transition-origin'));
    if (arriving && Number.isFinite(origin?.x) && Number.isFinite(origin?.y)) noise.setOrigin(origin);
    sessionStorage.removeItem('effepinna:transition-origin');
  } catch {}
  pending(false); hideLabels(); menu.dataset.navigationReady = 'true';
  if (arriving && !reduced.matches) {
    navigating = true; expanded(true); noise.set(1);
    const token = arrivalVersion;
    const reveal = () => {
      if (token !== arrivalVersion) return;
      root.classList.add('is-page-revealing', 'is-page-transitioning');
      root.classList.remove('is-page-arriving'); menu.classList.remove('is-filled');
      noise.animate(0, 580, () => { navigating = false; expanded(false); root.classList.remove(...pageClasses); refresh(); });
    };
    if (window.EffepinnaLoading) window.EffepinnaLoading.finished.then(reveal);
    else reveal();
  } else { noise.set(0); expanded(false); root.classList.remove(...pageClasses); }
}


