import { initCharacterEyes } from './character-eyes.js';
import { initScrollFeel } from './scroll-feel.js?v=20261002-global-01';
import { initNewsBulge } from './news-bulge.js?v=20261005-responsive-02';
import { initMagneticCursor } from './magnetic-cursor.js?v=20261005-collab-05';

initMagneticCursor();

let cleanup;
function start() {
  if (cleanup) return;
  const stopScroll = initScrollFeel();
  const gsap = window.gsap;
  const query = matchMedia('(prefers-reduced-motion: no-preference)');
  const compact = matchMedia('(any-pointer: coarse), (max-width: 1024px)');
  let context;
  // Existing Home and archive entrances keep their authored choreography.
  if (gsap && !document.body.matches('.home-page,.work-index')) {
    context = gsap.context(() => {});
    const observed = new Map();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(({target,isIntersecting}) => {
        const animation = observed.get(target);
        if (isIntersecting) {animation?.play(); observer.unobserve(target);}
      });
    }, {rootMargin: '300px 0px'});
    const focus = event => {
      observed.forEach((animation,element) => {
        if (element.contains(event.target) || event.target.closest('article')?.contains(element)) animation.pause().progress(1);
      });
    };
    const sync = () => {
      observer.disconnect(); observed.clear(); context.revert();
      if (!query.matches) return;
      context.add(() => {
        const elements = document.querySelectorAll('main :is(h1,h2,h3,p),.blog-heading :is(h1,p),.shop-header h1,.work-detail-intro :is(h1,p),.contact-overview > h1,.about-profile > h1,.work-detail-media,.blog-card__media,.blog-article-gallery,.shop-card-media');
        elements.forEach(element => {
          if (compact.matches && element.closest('.shop-card')) return;
          if (element.closest('nav,form,dialog,[role="dialog"],.pixel-menu,.footer-figure,.ragdoll-scene,.news-letter-stage') || element.hasAttribute('data-scroll-copy')) return;
          const animation = gsap.fromTo(element, {opacity: 0,y: 18}, {opacity: 1,y: 0,duration: .7,ease: 'power2.out',paused: true});
          observed.set(element,animation); observer.observe(element);
        });
      });
    };
    query.addEventListener('change',sync); compact.addEventListener('change',sync); document.addEventListener('focusin',focus); sync();
    cleanup = () => {stopScroll(); observer.disconnect(); query.removeEventListener('change',sync); compact.removeEventListener('change',sync); document.removeEventListener('focusin',focus); context.revert(); cleanup = null;};
  } else cleanup = () => {stopScroll(); cleanup = null;};
}
addEventListener('pageshow',start);
addEventListener('pagehide',() => cleanup?.());
start();

if (document.body.matches('.work-index') && document.querySelector('.home-blog')) initNewsBulge();

initCharacterEyes();

// Official Awwwards Honorable Mention artwork supplied and requested by Fabio, 25 Nov 2026.
// Reference author award ribbon omitted from personal portfolio.
