import { initNewsLetters } from './news-letters.js?v=20261009-performance-02';

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const desktop = matchMedia('(min-width: 761px)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = v => v * v * (3 - 2 * v);

// Entrances retain their highest progress for this visit, including full reversals.
// Scrolling back must never hide copy or media that the reader has already seen.
function retainedEntrance(targets, endValues, {trigger, start, end, scrub}) {
  let progress = 0;
  const state = {progress: 0};
  const animation = gsap.to(targets, {...endValues, duration: 1, paused: true});
  gsap.to(state, {progress: 1, ease: 'none', onUpdate: () => {
    progress = Math.max(progress, state.progress); animation.progress(progress);
  }, scrollTrigger: {trigger, start, end, scrub, invalidateOnRefresh: true,
    onRefresh: self => {
      // Resize and reduced-motion changes can refresh a completed scrub without
      // another tween update. Restore the visible state from the new geometry.
      progress = Math.max(progress, self.progress); animation.progress(progress);
    }
  }});
  return () => {progress = 1; animation.progress(1);};
}

// Archive labels must finish revealing even when the reader stops scrolling.
function archiveTextEntrance(words, element, start = 'top 90%') {
  const animation = gsap.to(words, {yPercent: 0, rotate: 0, duration: .65,
    stagger: {amount: .18}, ease: 'power2.out', paused: true});
  let started = false;
  const enter = () => {if (!started) {started = true; animation.play();}};
  ScrollTrigger.create({trigger: element, start,
    onEnter: enter,
    onRefresh: self => {if (self.scroll() >= self.start) enter();}
  });
  return () => {started = true; animation.pause().progress(1);};
}

/* A constant scroll runway prevents expanding rows from moving the scroll target.
   Height transfers between adjacent projects; the image's right edge stays fixed.
   Focus is measured from the native scroll position, never from its animated box. */
function workFocus() {
  const section = document.querySelector('.editorial-2026.home-page .work');
  const rows = [...(section?.querySelectorAll('.work-row') || [])];
  if (!rows.length) return () => {};
  const tail = document.createElement('div');
  tail.className = 'work-focus-tail';
  tail.setAttribute('aria-hidden', 'true');
  section.append(tail);
  let frame = 0, previous = 0, dirty = true, visible = false;
  let top = 0, minimum = 0, extra = 0, current = 0, target = 0;
  const enabled = () => desktop.matches && !reduced.matches;
  const painted = new Map();
  function measure() {
    dirty = false;
    const image = rows[0].querySelector('.work-media');
    const width = image.parentElement.clientWidth
      - parseFloat(getComputedStyle(image.parentElement).paddingLeft)
      - parseFloat(getComputedStyle(image.parentElement).paddingRight);
    const large = width * 1204 / 1820;
    const small = large * .404 * 592 / 1001;
    minimum = Math.max(small, ...rows.map(row => row.querySelector('.work-copy').scrollHeight)) * 1.16 + 16;
    extra = Math.max(0, large * 592 / 1001 + 16 - minimum);
    top = rows[0].getBoundingClientRect().top + scrollY;
  }
  function paint(focus) {
    let sum = 0;
    rows.forEach((row, i) => {
      const weight = smooth(clamp(1 - Math.abs(i - focus)));
      sum += weight;
      const focusValue=weight.toFixed(5),heightValue=`${(minimum + extra * weight).toFixed(2)}px`;
      const last=painted.get(row);
      if(last?.focus!==focusValue)row.style.setProperty('--work-focus',focusValue);
      if(last?.height!==heightValue)row.style.height=heightValue;
      painted.set(row,{focus:focusValue,height:heightValue});
    });
    tail.style.height = `${Math.max(0, extra * (1 - sum))}px`;
  }
  function reset() {
    cancelAnimationFrame(frame); frame = 0;
    rows.forEach(row => { row.style.removeProperty('--work-focus'); row.style.removeProperty('height'); });
    painted.clear();
    tail.style.height = '0px';
    dirty = true;
  }
  function tick(time) {
    frame = 0;
    if (!enabled() || document.hidden) return;
    // Preserve the same scroll choreography on tablets, without issuing layout
    // writes twice as often on 120Hz displays.
    if(previous && time-previous < 1000/60-.5){frame=requestAnimationFrame(tick);return;}
    if (dirty) measure();
    // Hold the first/last cover at full size outside the sequence. This keeps
    // the scroll runway stable without an empty tail before Services.
    target = clamp((scrollY + innerHeight * .5 - top - (minimum + extra) * .5) / minimum, 0, rows.length - 1);
    const dt = previous ? Math.min((time - previous) / 1000, .05) : .016;
    previous = time;
    current += (target - current) * (1 - Math.exp(-dt / .18));
    if (Math.abs(target - current) < .0001) current = target;
    paint(current);
    if (Math.abs(target - current) > .0001) frame = requestAnimationFrame(tick);
  }
  const wake = () => { if (enabled() && visible && !frame) frame = requestAnimationFrame(tick); };
  const resize = () => { dirty = true; previous = 0; wake(); };
  const change = () => { reset(); if (enabled()) { visible = true; measure(); paint(current); wake(); } ScrollTrigger?.refresh(); };
  // Visibility is not a layout change. Refreshing here interrupted wheel inertia
  // while leaving the header, even though the work runway was already measured.
  const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (visible) wake(); }, {rootMargin: '100% 0px'});
  observer.observe(section);
  addEventListener('scroll', wake, {passive: true});
  addEventListener('resize', resize, {passive: true});
  reduced.addEventListener('change', change);
  desktop.addEventListener('change', change);
  document.fonts.ready.then(() => { resize(); if (enabled()) { measure(); paint(current); } ScrollTrigger?.refresh(); });
  document.addEventListener('visibilitychange', wake);
  change();
  return () => {
    reset(); tail.remove(); observer.disconnect();
    removeEventListener('scroll', wake); removeEventListener('resize', resize);
    reduced.removeEventListener('change', change); desktop.removeEventListener('change', change);
    document.removeEventListener('visibilitychange', wake);
  };
}

function textReveals() {
  if (!gsap || !ScrollTrigger) return () => {};
  gsap.registerPlugin(ScrollTrigger);
  const context = gsap.matchMedia();
  const originals = [];
  const revealers = new Map();
  const mediaReveals = new Map();
  let refreshFrame = 0;
  context.add({motion: '(prefers-reduced-motion: no-preference)', phone: '(max-width: 600px)', touch: '(any-pointer: coarse), (max-width: 1024px)'}, ({conditions}) => {
    if (!conditions.motion) return;
    const phoneHome = conditions.phone && document.body.classList.contains('home-page');
    // Project names follow their row's scale and position and remain legible
    // in the small previews. Only reading sections use the clipped reveal.
    const elements = [...document.querySelectorAll('.editorial-2026:is(.home-page,.work-index) [data-scroll-copy]')].filter(element => !element.closest('.work-row'));
    elements.forEach(element => {
      const nodes = [...element.childNodes];
      originals.push({element, nodes});
      const reading = document.createElement('span');
      reading.className = 'visually-hidden'; reading.textContent = element.textContent;
      const visual = document.createElement('span'); visual.setAttribute('aria-hidden', 'true');
      nodes.forEach(node => visual.append(node.cloneNode(true)));
      const walker = document.createTreeWalker(visual, NodeFilter.SHOW_TEXT), texts = [];
      while (walker.nextNode()) texts.push(walker.currentNode);
      texts.forEach(node => {
        const fragment = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(token => {
          if (!token.trim()) { fragment.append(document.createTextNode(token)); return; }
          const clip = document.createElement('span'); clip.className = 'editorial-word';
          const word = document.createElement('span'); word.textContent = token;
          clip.append(word); fragment.append(clip);
        });
        node.replaceWith(fragment);
      });
      element.replaceChildren(reading, visual);
      const words = visual.querySelectorAll('.editorial-word > span');
      gsap.set(words, {yPercent: 110, rotate: 2});
      revealers.set(element, phoneHome
        ? archiveTextEntrance(words, element, 'top bottom')
        : document.body.classList.contains('work-index') && !element.closest('.home-blog')
        ? archiveTextEntrance(words, element)
        : retainedEntrance(words, {
        yPercent: 0, rotate: 0, stagger: {amount: .3}, ease: 'power2.out'
      }, {trigger: element, start: 'top 78%', end: 'top 48%', scrub: .45}));
    });
    gsap.utils.toArray(':is(.home-page,.work-index) [data-scroll-media]').forEach(element => {
      // Covers stay visible throughout native scrolling, including fast reversals.
      if (conditions.touch && element.closest('.work-row,.work-card')) return;
      gsap.set(element, {autoAlpha: 0, y: 24});
      mediaReveals.set(element, retainedEntrance(element, {autoAlpha: 1, y: 0, ease: 'power2.out'}, {trigger: element, start: 'top 80%', end: 'top 58%', scrub: .25}));
    });
    refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => { cancelAnimationFrame(refreshFrame); revealers.clear(); mediaReveals.clear(); originals.splice(0).forEach(({element,nodes}) => element.replaceChildren(...nodes)); };
  });
  // Ensure keyboard navigation never lands on an unrevealed project title.
  const focus = event => {
    const row = event.target.closest('.work-row, .home-blog__article, .work-card');
    if (!row) return;
    row.querySelectorAll('[data-scroll-copy]').forEach(element => revealers.get(element)?.());
    row.querySelectorAll('[data-scroll-media]').forEach(element => mediaReveals.get(element)?.());
  };
  document.addEventListener('focusin', focus);
  return () => { context.revert(); document.removeEventListener('focusin', focus); };
}

function drawnStatement() {
  const path = document.querySelector('.editorial-2026.home-page .manifesto-path-line');
  if (!path) return () => {};
  // The new composition keeps the initial hand-drawn gesture, as in the PSD.
  path.setAttribute('d', 'M -120 200 C 210 320 590 310 716 110 C 812 -40 420 720 360 830 C 300 940 530 850 620 795 C 860 665 1080 630 1190 730 C 1320 850 1275 1090 1510 1300');
  if (!gsap || !ScrollTrigger) return () => {};
  const section = path.closest('.manifesto');
  const canvas = document.createElement('canvas'); canvas.className = 'manifesto-path-canvas'; canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  section.prepend(canvas); section.classList.add('has-path-canvas');
  const length = path.getTotalLength();
  const points = Array.from({length: 501}, (_, i) => path.getPointAtLength(length * i / 500));
  const state = {progress: 1};
  let geometry, gradient, strokeWidth = 40, total = 0, width = 0, height = 0, dpr = 1, visible = false;
  function draw() {
    if (!geometry || !visible || document.hidden) return;
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = strokeWidth; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = gradient; ctx.globalAlpha = .3;
    ctx.setLineDash([total + 1, total + 1]); ctx.lineDashOffset = total * (1 - state.progress);
    ctx.stroke(geometry);
    canvas.dataset.progress = state.progress.toFixed(4);
  }
  function measure() {
    width = section.clientWidth; height = section.clientHeight; dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    strokeWidth = parseFloat(getComputedStyle(path).strokeWidth);
    gradient = ctx.createLinearGradient(0, 0, 0, height);
    const red = getComputedStyle(document.documentElement).getPropertyValue('--brand-red').trim();
    gradient.addColorStop(0, '#0a0a0a'); gradient.addColorStop(.14, '#0a0a0a'); gradient.addColorStop(.3, red); gradient.addColorStop(1, red);
    geometry = new Path2D(); total = 0;
    points.forEach((p, i) => {
      const x = p.x * width / 1440, y = p.y * height / 1320;
      if (!i) geometry.moveTo(x, y);
      else {geometry.lineTo(x, y); total += Math.hypot((p.x - points[i-1].x) * width / 1440, (p.y - points[i-1].y) * height / 1320);}
    });
    draw();
  }
  const observer = new IntersectionObserver(entries => {visible = entries[0].isIntersecting; if (visible) draw();}, {rootMargin: '100px'}); observer.observe(section);
  const resize = new ResizeObserver(measure); resize.observe(section); measure();
  const context = gsap.matchMedia();
  context.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.fromTo(state, {progress: 0}, {progress: 1, ease: 'none', onUpdate: draw, scrollTrigger: {id: 'editorial-path', trigger: section, start: 'top 90%', end: 'bottom 75%', scrub: .28, invalidateOnRefresh: true}});
  });
  context.add('(prefers-reduced-motion: reduce)', () => {state.progress = 1; draw();});
  return () => {context.revert(); observer.disconnect(); resize.disconnect(); canvas.remove(); section.classList.remove('has-path-canvas');};
}

function newsEntrances() {
  const section = document.querySelector('.editorial-2026 .home-blog');
  if (!section || !gsap || !ScrollTrigger) return () => {};
  const context = gsap.matchMedia();
  context.add('(prefers-reduced-motion: no-preference)', () => {
    const cap = section.querySelector('.news-wave path'), state = {bend: 0};
    const draw = () => cap.setAttribute('d', `M0 120 Q500 ${120-state.bend} 1000 120 L1000 240 L0 240Z`);
    const enter = self => gsap.fromTo(state, {bend: clamp(70 + Math.abs(self.getVelocity()) * .015, 70, 170)}, {bend: 0, duration: 1.5, ease: 'elastic.out(1,0.55)', overwrite: true, onUpdate: draw});
    ScrollTrigger.create({trigger: section, start: 'top bottom', onEnter: enter, onEnterBack: enter});
    const featured = section.querySelector('.home-blog__featured-media');
    gsap.set(featured, {y: 52, scale: .94, autoAlpha: 0});
    const revealFeatured = retainedEntrance(featured, {y: 0, scale: 1, autoAlpha: 1, ease: 'power2.out'}, {trigger: featured, start: 'top 82%', end: 'top 45%', scrub: .5});
    const stack = section.querySelector('.home-blog__thumbs'), cards = [...stack.children];
    gsap.set(cards, {y: i => 64 + i * 14, x: i => -28 - i * 16, rotation: i => -8 + i * 3, scale: .92, autoAlpha: 0});
    const revealCards = retainedEntrance(cards, {y: 0, x: 0, rotation: 0, scale: 1, autoAlpha: 1, stagger: {amount: .45}, ease: 'power2.out'}, {trigger: stack, start: 'top 82%', end: 'top 38%', scrub: .7});
    const focus = event => {if (event.target.closest('.home-blog__thumbnail')) revealCards(); else if (event.target.closest('.home-blog__featured-media')) revealFeatured();};
    section.addEventListener('focusin', focus);
    return () => {section.removeEventListener('focusin', focus); gsap.killTweensOf(state); cap.setAttribute('d', 'M0 120 Q500 120 1000 120 L1000 240 L0 240Z');};
  });
  return () => context.revert();
}

function elasticLines() {
  const hosts = [...document.querySelectorAll('[data-editorial-curve]')];
  if (!hosts.length) return () => {};
  const query = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const rules = hosts.map(host => ({host, path: host.querySelector('path'), vertical: host.classList.contains('editorial-curve--vertical'), bend: 0, speed: 0, target: 0, x: 50, active: false}));
  let frame = 0, lastTime = 0;
  const draw = r => r.path.setAttribute('d', r.vertical ? `M 48 0 Q ${48+r.bend} ${r.x} 48 100` : `M 0 48 Q ${r.x} ${48+r.bend} 100 48`);
  rules.forEach(r => { if (r.vertical) r.host.querySelector('svg').setAttribute('viewBox', '0 0 96 100'); draw(r); });
  function tick(time) {
    const dt = Math.min((time - lastTime) / 1000 || .016, .035); lastTime = time;
    let moving = false;
    rules.forEach(r => {
      r.speed += ((r.target - r.bend) * 210 - r.speed * 15) * dt;
      r.bend += r.speed * dt;
      if (Math.abs(r.bend - r.target) < .03 && Math.abs(r.speed) < .03) { r.bend = r.target; r.speed = 0; }
      else moving = true;
      draw(r);
    });
    frame = moving ? requestAnimationFrame(tick) : 0;
  }
  const wake = () => { if (!frame) { lastTime = performance.now(); frame = requestAnimationFrame(tick); } };
  const release = () => { rules.forEach(r => {r.active = false; r.target = 0;}); wake(); };
  const move = event => {
    if (!query.matches || event.pointerType !== 'mouse') return;
    rules.forEach(r => {
      const rect = r.host.getBoundingClientRect();
      const delta = r.vertical ? event.clientX - rect.left : event.clientY - rect.top;
      const along = r.vertical ? (event.clientY - rect.top) / rect.height : (event.clientX - rect.left) / rect.width;
      if (along >= 0 && along <= 1 && Math.abs(delta) < (r.active ? 56 : 12)) {
        r.active = true; r.x = clamp(along, .05, .95) * 100; r.target = clamp(delta * 1.6, -70, 70); wake();
      } else if (r.active) {r.active = false; r.target = 0; wake();}
    });
  };
  const sync = () => { rules.forEach(r => r.host.classList.toggle('has-curve', query.matches)); release(); };
  document.addEventListener('pointermove', move, {passive: true});
  addEventListener('scroll', release, {passive: true}); addEventListener('blur', release);
  query.addEventListener('change', sync); sync();
  return () => {cancelAnimationFrame(frame); document.removeEventListener('pointermove', move); removeEventListener('scroll', release); removeEventListener('blur', release); query.removeEventListener('change', sync); rules.forEach(r => {r.host.classList.remove('has-curve');});};
}

let stop;
function start() {
  if (stop || !document.body.classList.contains('editorial-2026')) return;
  if (document.body.classList.contains('work-index')) {
    document.querySelectorAll('.work-card__copy :is(h2,p)').forEach(element => element.setAttribute('data-scroll-copy',''));
    document.querySelectorAll('.work-card__media').forEach(element => element.setAttribute('data-scroll-media',''));
  }
  const cleanup = [workFocus(), textReveals(), drawnStatement(), elasticLines(), newsEntrances(), initNewsLetters()];
  stop = () => { cleanup.forEach(fn => fn()); stop = null; };
}
addEventListener('pageshow', start);
addEventListener('pagehide', () => stop?.());
start();


