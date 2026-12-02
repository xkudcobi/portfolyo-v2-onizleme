import { updateRevealOrigin } from "./pointer-reveal.js";

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (n, min = 0, max = 1) => Math.min(Math.max(n, min), max);

function initManifesto(signal) {
  if (document.body.classList.contains("editorial-2026")) return () => {};
  const section = document.querySelector(".manifesto");
  const composition = section?.querySelector(".manifesto-copy");
  if (!composition || !gsap || !ScrollTrigger) return () => {};
  const originals = [...composition.querySelectorAll("p")].map(paragraph => ({paragraph, nodes: [...paragraph.childNodes]}));
  // Keep natural word wrapping and one unsplit reading copy for assistive technology.
  originals.forEach(({paragraph, nodes}) => {
    const visual = document.createElement("span");
    visual.className = "manifesto-copy__visual";
    visual.setAttribute("aria-hidden", "true");
    visual.append(...nodes.map(node => node.cloneNode(true)));
    const walker = document.createTreeWalker(visual, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    while (walker.nextNode()) textNodes.push(walker.currentNode);
    textNodes.forEach(node => {
      const fragment = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(token => {
        if (!token.trim()) { fragment.append(document.createTextNode(token)); return; }
        const word = document.createElement("span");
        word.className = "manifesto-copy__word";
        Array.from(token).forEach(letter => {
          const char = document.createElement("span");
          char.className = "manifesto-copy__char";
          char.textContent = letter;
          word.append(char);
        });
        fragment.append(word);
      });
      node.replaceWith(fragment);
    });
    const reading = document.createElement("span");
    reading.className = "visually-hidden";
    reading.textContent = paragraph.textContent.trim();
    paragraph.replaceChildren(reading, visual);
  });
  const blocks = originals.map(({paragraph}) => [...paragraph.querySelectorAll(".manifesto-copy__char")]);
  const face = composition.querySelector(".manifesto-copy__face");
  const targets = [...blocks.flat(), face];
  const decoration = section.querySelector(".manifesto-path-line");
  const sampleCount = 512;
  const decorationLength = decoration.getTotalLength();
  const points = Array.from({length: sampleCount + 1}, (_, i) => decoration.getPointAtLength(decorationLength * i / sampleCount));
  let screenLengths = [0], totalScreenLength = 0, metricsDirty = true;
  let frame = 0, visible = false, alive = true, reveal = null;
  const state = { progress: 0 };

  function syncReveal() {
    reveal?.scrollTrigger?.kill();
    reveal?.kill();
    reveal = null;
    gsap.set(targets, {clearProps: "filter,transform,opacity,visibility"});
    if (reducedMotion.matches) return;
    // Codrops ScrollBlurTypography, effect 3: compressed, blurred characters resolve in reading order.
    reveal = gsap.timeline({scrollTrigger: {id: "manifesto-copy-reveal", trigger: composition, start: "top bottom-=15%", end: "bottom center+=15%", scrub: true}});
    blocks.forEach((characters, index) => {
      reveal.fromTo(characters,
        {scaleY: .1, scaleX: 1.8, filter: "blur(10px) brightness(50%)"},
        {scaleY: 1, scaleX: 1, filter: "blur(0px) brightness(100%)", duration: .25, stagger: {amount: index ? .85 : .55}, ease: "none"},
        index * .2
      );
    });
    reveal.fromTo(face, {autoAlpha: 0, filter: "blur(6px)", scale: .94},
      {autoAlpha: 1, filter: "blur(0px)", scale: 1, duration: .35, ease: "none"}, .1);
  }

  function measureDecoration() {
    // Preserve screen-space dash lengths for the non-scaling decorative stroke.
    const matrix = decoration.getScreenCTM();
    if (!matrix) return;
    screenLengths = [0];
    for (let i = 1; i < points.length; i++) {
      const dx = points[i].x - points[i - 1].x, dy = points[i].y - points[i - 1].y;
      screenLengths.push(screenLengths[i - 1] + Math.hypot(matrix.a * dx + matrix.c * dy, matrix.b * dx + matrix.d * dy));
    }
    totalScreenLength = screenLengths[sampleCount];
    decoration.style.strokeDasharray = totalScreenLength;
    metricsDirty = false;
  }

  function draw() {
    if (document.hidden) return;
    const progress = reducedMotion.matches ? .5 : state.progress;
    section.style.setProperty("--manifesto-progress", progress.toFixed(4));
    if (reducedMotion.matches) {
      section.style.setProperty("--path-opacity", ".3");
      decoration.style.strokeDasharray = "none";
      decoration.style.strokeDashoffset = "0";
      metricsDirty = true;
    } else {
      if (metricsDirty) measureDecoration();
      const centerFade = 1 - Math.min(Math.abs(progress - .5) * 2, 1);
      section.style.setProperty("--path-opacity", (.42 - centerFade * .12).toFixed(4));
      const sample = clamp(progress / .98) * sampleCount;
      const index = Math.min(Math.floor(sample), sampleCount - 1);
      const drawnLength = screenLengths[index] + (screenLengths[index + 1] - screenLengths[index]) * (sample - index);
      decoration.style.strokeDashoffset = (totalScreenLength - drawnLength).toFixed(2);
    }
  }

  function measure() {
    frame = 0;
    if (!alive || document.hidden) return;
    metricsDirty = true;
    draw();
    ScrollTrigger.refresh();
  }

  const requestMeasure = () => { metricsDirty = true; if (alive && !frame && !document.hidden) frame = requestAnimationFrame(measure); };
  const tween = gsap.to(state, {progress: 1, duration: 1, ease: "none", onUpdate: () => { if (visible && !reducedMotion.matches) draw(); }, scrollTrigger: {trigger: section, start: "top bottom", end: "bottom top", scrub: .2}});
  const visibilityObserver = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) { requestMeasure(); draw(); }
  });
  visibilityObserver.observe(section);
  const resizeObserver = new ResizeObserver(requestMeasure);
  resizeObserver.observe(section);
  resizeObserver.observe(composition);
  const syncVisibility = () => {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; }
    else if (visible) requestMeasure();
  };
  document.addEventListener("visibilitychange", syncVisibility, {signal});
  reducedMotion.addEventListener("change", () => { syncReveal(); requestMeasure(); }, {signal});
  document.fonts.ready.then(requestMeasure);
  syncReveal();
  measure();
  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    visibilityObserver.disconnect();
    reveal?.scrollTrigger?.kill();
    reveal?.kill();
    tween.scrollTrigger.kill();
    tween.kill();
    gsap.set(face, {clearProps: "filter,transform,opacity,visibility"});
    originals.forEach(({paragraph, nodes}) => paragraph.replaceChildren(...nodes));
  };
}

function initMarquees(signal) {
  const bands = [...document.querySelectorAll(".home-marquee-band")];
  const states = bands.map(band => ({band, visible: false}));
  let frame = 0, alive = true;
  const sync = () => states.forEach(state => {
    state.band.dataset.moving = String(state.visible && !document.hidden && !reducedMotion.matches);
  });
  const measure = () => {
    frame = 0;
    if (!alive || document.hidden) return;
    states.forEach(state => {
      state.band.querySelectorAll(".home-marquee__layer").forEach(layer => {
        const track = layer.querySelector(".home-marquee__track");
        const width = layer.querySelector(".home-marquee__viewport").clientWidth;
        const group = document.createElement("span");
        group.className = "home-marquee__group";
        const word = document.createElement("span");
        word.className = "home-marquee__word"; word.textContent = layer.dataset.label;
        group.append(word); track.replaceChildren(group);
        const unit = word.getBoundingClientRect().width;
        const count = Math.ceil(width / unit) + 1;
        for (let i = 1; i < count; i++) group.append(word.cloneNode(true));
        const speed = state.band.classList.contains("home-work-band") ? 52 : 40;
        track.style.setProperty("--marquee-duration", `${group.getBoundingClientRect().width / speed}s`);
        track.append(group.cloneNode(true));
      });
    });
    sync();
  };
  const requestMeasure = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(measure); };
  const resizeObserver = new ResizeObserver(requestMeasure);
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => { states.find(state => state.band === entry.target).visible = entry.isIntersecting; });
    sync();
  });
  states.forEach(state => {
    const {band} = state, link = band.querySelector(".home-marquee"), rest = link.querySelector(".home-marquee__rest");
    const pointer = event => { if (event.pointerType === "mouse") updateRevealOrigin(rest, event); };
    link.addEventListener("pointerenter", pointer, {signal});
    link.addEventListener("pointermove", pointer, {signal, passive: true});
    link.addEventListener("focus", () => { rest.style.setProperty("--card-pointer-x", "50%"); rest.style.setProperty("--card-pointer-y", "50%"); }, {signal});
    resizeObserver.observe(band); observer.observe(band);
  });
  document.addEventListener("visibilitychange", () => { sync(); if (!document.hidden) requestMeasure(); }, {signal});
  reducedMotion.addEventListener("change", () => { requestMeasure(); sync(); }, {signal});
  document.fonts.ready.then(requestMeasure);
  measure();
  return () => { alive = false; cancelAnimationFrame(frame); observer.disconnect(); resizeObserver.disconnect(); states.forEach(state => { state.band.dataset.moving = "false"; }); };
}

function initBlogPreview(signal) {
  const links = [...document.querySelectorAll('.home-blog__article[data-preview]')];
  if (!links.length || !window.gsap) return () => {};
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const preview = document.createElement('div');
  preview.className = 'home-blog-preview';
  preview.setAttribute('aria-hidden', 'true');
  const img = document.createElement('img');
  img.alt = '';
  preview.append(img);
  document.body.append(preview);
  const gsap = window.gsap;
  gsap.set(preview, {scale: 0, autoAlpha: 0});
  const xTo = gsap.quickTo(preview, 'x', {duration: .35, ease: 'power3.out'});
  const yTo = gsap.quickTo(preview, 'y', {duration: .35, ease: 'power3.out'});
  const hide = () => gsap.to(preview, {scale: 0, autoAlpha: 0, duration: reducedMotion.matches ? 0 : .2, overwrite: 'auto'});
  const move = (event, immediate = false) => {
    const width = preview.offsetWidth, height = preview.offsetHeight;
    const x = Math.max(12, Math.min(innerWidth - width - 12, event.clientX - width / 2));
    const y = Math.max(12, Math.min(innerHeight - height - 12, event.clientY - height / 2));
    if (immediate || reducedMotion.matches) gsap.set(preview, {x, y});
    else { xTo(x); yTo(y); }
  };
  links.forEach(link => {
    const preload = new Image();
    preload.src = link.dataset.preview;
    link.addEventListener('pointerenter', event => {
      if (!pointer.matches || event.pointerType !== 'mouse') return;
      img.src = link.dataset.preview;
      move(event, true);
      // Only replace reveal properties: killing x/y tweens breaks quickTo tracking.
      gsap.to(preview, {scale: 1, autoAlpha: 1, duration: reducedMotion.matches ? 0 : .35, ease: 'power3.out', overwrite: 'auto'});
    }, {signal});
    link.addEventListener('pointermove', event => { if (pointer.matches && event.pointerType === 'mouse') move(event); }, {signal, passive: true});
    link.addEventListener('pointerleave', hide, {signal});
    link.addEventListener('click', hide, {signal});
  });
  window.addEventListener('resize', hide, {signal});
  pointer.addEventListener('change', hide, {signal});
  return () => { xTo.tween.kill(); yTo.tween.kill(); gsap.killTweensOf(preview); preview.remove(); };
}

function initNewsStrip(signal) {
  const strip = document.querySelector('.home-news-strip');
  const track = strip?.querySelector('.home-news-strip__track');
  const firstGroup = track?.querySelector('.home-news-strip__group');
  if (!strip || !track || !firstGroup) return () => {};

  const autoSpeed = 86;
  let cycleWidth = 0;
  let offset = 0;
  let throwVelocity = 0;
  let frame = 0;
  let lastFrameTime = 0;
  let visible = false;
  let drag = null;
  let suppressClick = false;

  strip.dataset.interactive = 'true';
  strip.querySelectorAll('a, img').forEach(element => { element.draggable = false; });

  const normalizeOffset = () => {
    if (!cycleWidth) return;
    offset = ((offset % cycleWidth) - cycleWidth) % cycleWidth;
  };
  const draw = () => {
    normalizeOffset();
    track.style.transform = `translate3d(${offset}px, 0, 0)`;
  };
  const measure = () => {
    cycleWidth = firstGroup.getBoundingClientRect().width;
    draw();
  };
  const shouldRun = () => visible && !document.hidden && !reducedMotion.matches;
  const tick = time => {
    if (!shouldRun()) { frame = 0; return; }
    const dt = lastFrameTime ? Math.min((time - lastFrameTime) / 1000, .05) : 0;
    lastFrameTime = time;
    if (!drag) {
      offset += (throwVelocity - autoSpeed) * dt;
      throwVelocity *= Math.exp(-dt * 4.8);
      if (Math.abs(throwVelocity) < .5) throwVelocity = 0;
      draw();
    }
    frame = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (!frame && shouldRun()) {
      lastFrameTime = 0;
      frame = requestAnimationFrame(tick);
    }
  };
  const stopFrame = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrameTime = 0;
  };
  const finishDrag = event => {
    if (!drag || (event.pointerId !== undefined && event.pointerId !== drag.pointerId)) return;
    suppressClick = drag.moved;
    if (strip.hasPointerCapture?.(drag.pointerId)) strip.releasePointerCapture(drag.pointerId);
    drag = null;
    strip.classList.remove('is-dragging');
    wake();
  };

  strip.addEventListener('pointerdown', event => {
    if (event.button !== 0 || reducedMotion.matches) return;
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      moved: false,
    };
    throwVelocity = 0;
    strip.classList.add('is-dragging');
    strip.setPointerCapture?.(event.pointerId);
  }, {signal});
  strip.addEventListener('dragstart', event => event.preventDefault(), {signal});
  strip.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.lastX;
    const dt = Math.max(event.timeStamp - drag.lastTime, 8);
    offset += dx;
    throwVelocity = Math.max(-1800, Math.min(1800, dx / dt * 1000));
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;
    drag.moved ||= Math.abs(event.clientX - drag.startX) > 6;
    if (drag.moved) event.preventDefault();
    draw();
  }, {signal});
  strip.addEventListener('pointerup', finishDrag, {signal});
  strip.addEventListener('pointercancel', finishDrag, {signal});
  strip.addEventListener('lostpointercapture', finishDrag, {signal});
  strip.addEventListener('click', event => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick = false;
  }, {signal, capture: true});

  const visibilityObserver = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) wake();
    else stopFrame();
  });
  const resizeObserver = new ResizeObserver(measure);
  visibilityObserver.observe(strip);
  resizeObserver.observe(strip);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopFrame();
    else wake();
  }, {signal});
  reducedMotion.addEventListener('change', () => {
    finishDrag({pointerId: drag?.pointerId});
    if (reducedMotion.matches) {
      stopFrame();
      offset = 0;
      draw();
    } else {
      measure();
      wake();
    }
  }, {signal});
  measure();
  wake();

  return () => {
    stopFrame();
    visibilityObserver.disconnect();
    resizeObserver.disconnect();
    strip.classList.remove('is-dragging');
    delete strip.dataset.interactive;
    track.style.removeProperty('transform');
  };
}

// Work: native overlapping panels plus brief scroll-linked text reveals.
// Images never move relative to their panel; no scroll interception or parallax.
function initWorkMotion(signal) {
  if (document.body.classList.contains("editorial-2026")) return () => {};
  const section = document.querySelector('.home-page .work');
  if (!section || !gsap || !ScrollTrigger) return () => {};
  const rows = [...section.querySelectorAll('.work-row')];
  const mobile = window.matchMedia('(max-width: 760px)');
  const originals = [];
  rows.forEach(row => {
    row.querySelectorAll('.work-copy h3, .work-copy p').forEach(host => {
      const nodes = [...host.childNodes].filter(node => !node.classList?.contains('elastic-rule'));
      const text = document.createElement('span');
      text.className = 'work-reveal-text';
      host.insertBefore(text, nodes[0] || null);
      text.append(...nodes);
      originals.push({host, text, nodes, row});
    });
  });
  section.classList.add('has-work-motion');
  let frame = 0;
  const measure = () => {
    frame = 0;
    const headingHeight = section.querySelector('.home-work-band')?.offsetHeight || 80;
    const menuBottom = document.querySelector('.menu-toggle')?.getBoundingClientRect().bottom || 64;
    const headingTop = Math.ceil(menuBottom + 8);
    const stackTop = headingTop + headingHeight;
    if (mobile.matches) section.style.setProperty('--work-heading-top', `${headingTop}px`);
    else section.style.removeProperty('--work-heading-top');
    rows.forEach(row => {
      if (mobile.matches) row.style.setProperty('--work-stack-top', `${stackTop}px`);
      else row.style.removeProperty('--work-stack-top');
    });
  };
  const scheduleMeasure = () => {
    if (!frame) frame = requestAnimationFrame(measure);
  };
  const observer = new ResizeObserver(scheduleMeasure);
  rows.forEach(row => observer.observe(row));
  window.addEventListener('resize', scheduleMeasure, {signal});
  measure();
  // Derive flow positions from sibling heights, not the displaced sticky rectangles.
  const flowTop = row => {
    let top = section.getBoundingClientRect().top + window.scrollY;
    for (const child of section.children) {
      if (child === row) break;
      const style = getComputedStyle(child);
      top += child.offsetHeight + parseFloat(style.marginTop || 0) + parseFloat(style.marginBottom || 0);
    }
    return top;
  };
  const media = gsap.matchMedia();
  media.add({mobile: '(max-width: 760px)', desktop: '(min-width: 761px)', reduce: '(prefers-reduced-motion: reduce)'}, context => {
    measure();
    if (context.conditions.reduce) return;
    originals.forEach(({host, text, row}, index) => {
      const topInRow = () => host.getBoundingClientRect().top - row.getBoundingClientRect().top;
      gsap.fromTo(text,
        {yPercent: 22, clipPath: 'inset(0% 0% 100% 0%)'},
        {yPercent: 0, clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out',
          scrollTrigger: {
            id: `work-text-${index}`,
            start: () => flowTop(row) + topInRow() - window.innerHeight * .94,
            end: () => {
              const start = flowTop(row) + topInRow() - window.innerHeight * .94;
              const pinTop = parseFloat(getComputedStyle(row).top) || 0;
              return Math.max(start + 1, Math.min(
                flowTop(row) + topInRow() - window.innerHeight * .76,
                flowTop(row) - pinTop
              ));
            },
            scrub: .12,
            invalidateOnRefresh: true
          }
        });
    });
  });
  ScrollTrigger.addEventListener('refreshInit', measure);
  const revealFocusedRow = event => {
    const row = event.target.closest('.work-row');
    if (!row) return;
    if (!reducedMotion.matches) {
      const pinTop = parseFloat(getComputedStyle(row).top) || 0;
      window.scrollTo({top: Math.max(0, flowTop(row) - pinTop), behavior: 'instant'});
    }
    originals.forEach(({text, row: owner}, index) => {
      if (owner !== row) return;
      ScrollTrigger.getById(`work-text-${index}`)?.animation?.progress(1);
    });
  };
  section.addEventListener('focusin', revealFocusedRow, {signal});
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    ScrollTrigger.removeEventListener('refreshInit', measure);
    media.revert();
    section.classList.remove('has-work-motion');
    section.style.removeProperty('--work-heading-top');
    rows.forEach(row => row.style.removeProperty('--work-stack-top'));
    originals.forEach(({text, nodes}) => text.replaceWith(...nodes));
  };
}

let stop = null;
function start() {
  if (stop) return;
  const controller = new AbortController();
  const cleanups = [initWorkMotion(controller.signal), initManifesto(controller.signal), initMarquees(controller.signal), initBlogPreview(controller.signal), initNewsStrip(controller.signal)];
  stop = () => { controller.abort(); cleanups.forEach(cleanup => cleanup()); stop = null; };
}
window.addEventListener("pageshow", start);
window.addEventListener("pagehide", () => stop?.());
start();


