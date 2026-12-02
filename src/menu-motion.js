export function prepareMenuNavigation(nav) {
  if (!nav || nav.dataset.motionReady) return;
  nav.dataset.motionReady = 'true';
  const home = nav.querySelector('.pixel-menu-home');
  // Current HTML already contains the Home row; retain support for older markup.
  if (home && !nav.querySelector(':scope > a[data-menu-home]')) {
    const signature = home.cloneNode(true);
    signature.querySelector('span')?.remove();
    signature.removeAttribute('aria-current');
    signature.setAttribute('aria-label', 'Home — Fabio Pinna');
    home.classList.remove('pixel-menu-home');
    home.textContent = 'Home';
    nav.prepend(home);
    nav.append(signature);
  }
  for (const link of nav.querySelectorAll(':scope > a:not(.pixel-menu-home)')) {
    const raw = link.textContent.trim().replace(/\s+/g, ' ');
    const labels = { work: 'Work', lavori: 'Work', about: 'Chi sono', contact: 'Contatti', articles: 'Articoli', 'agencies & brands': 'Agenzie e brand' };
    const label = labels[raw.toLowerCase()] || (raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase());
    link.setAttribute('aria-label', label);
    const mask = document.createElement('span');
    mask.className = 'menu-label-mask';
    const reveal = document.createElement('span');
    reveal.className = 'menu-label-reveal';
    const slide = document.createElement('span');
    slide.className = 'menu-label-slide';
    const word = document.createElement('span');
    word.className = 'menu-label-primary';
    const lines = link.classList.contains('menu-collaborations') ? ['Agenzie e', 'brand'] : [label];
    for (const text of lines) {
      const line = document.createElement('span');
      line.className = 'menu-label-line';
      line.textContent = text;
      word.append(line);
    }
    slide.append(word);
    reveal.append(slide);
    mask.append(reveal);
    const arrow = document.createElement('span');
    arrow.className = 'menu-link-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';
    link.replaceChildren(mask, arrow);
  }
}

export function createMenuReveal(nav, gsap) {
  const labels = nav.querySelectorAll('.menu-label-reveal');
  const signature = nav.querySelector('.pixel-menu-home');
  gsap.set(labels, { x: -16, autoAlpha: 0 });
  gsap.set(signature, { autoAlpha: 0 });
  return gsap.timeline()
    .to(labels, { x: 0, autoAlpha: 1, duration: .42, stagger: .045, ease: 'power2.out' })
    .to(signature, { autoAlpha: 1, duration: .3, ease: 'power2.out' }, .12);
}


