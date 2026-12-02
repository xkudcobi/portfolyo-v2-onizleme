// Independent of animation libraries: load the opening content, never trap a page.
(() => {
  if (window.EffepinnaLoading) return;
  const root = document.documentElement;
  const asset = path => new URL(`../assets/${path}`, document.currentScript.src).href;
  const assets = {
    red: [asset('personal/karakter/loading/head-red.webp'), asset('personal/signature-white.svg')],
    light: [asset('personal/karakter/loading/head-white.webp'), asset('personal/signature.svg')]
  };
  const started = performance.now(), tracked = new Set(), inert = new Map();
  let loader, status, lettering, finished = false, finishing = false, finishTimer = 0, minimumTimer = 0;
  let resolveFinished;
  const done = new Promise(resolve => { resolveFinished = resolve; });
  const labels = {it: ['caricamento', 'Caricamento dei contenuti', 8], en: ['loading', 'Loading content', 12], es: ['cargando', 'Cargando contenido', 10]};
  try {
    if (sessionStorage.getItem('effepinna:page-transition') === 'pending') root.classList.add('is-page-arriving');
  } catch {}
  root.classList.add('is-content-loading');
  root.dataset.loadingTheme = 'red';
  root.dataset.loadingState = 'loading';

  function track(task) {
    const safe = Promise.resolve(task).catch(() => {});
    if (!finished && !finishing) tracked.add(safe);
    return task;
  }
  window.EffepinnaLoading = { track, finished: done };

  function language() {
    const [word, label, repeats] = labels[root.lang.toLowerCase().split('-')[0]] || labels.it;
    if (lettering) lettering.textContent = `${word} \u2013 `.repeat(repeats);
    if (status) status.textContent = label;
  }
  function protectContent() {
    for (const child of document.body.children) {
      if (child === loader || !(child instanceof HTMLElement) || child.matches('script,style,link') || inert.has(child)) continue;
      inert.set(child, child.inert); child.inert = true;
    }
  }
  function imageReady(image) {
    return new Promise(resolve => {
      const complete = () => {
        image.removeEventListener('load', complete); image.removeEventListener('error', complete);
        Promise.resolve(image.decode?.()).catch(() => {}).then(resolve);
      };
      if (image.complete) complete();
      else { image.addEventListener('load', complete, {once: true}); image.addEventListener('error', complete, {once: true}); }
    });
  }
  function mount() {
    if (!document.body || loader || finished) return;
    const color = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g)?.map(Number);
    const isRed = color && color[0] > 120 && color[0] > color[1] * 1.6;
    const theme = root.classList.contains('is-page-arriving') || document.body.matches('.home-page') || isRed ? 'red' : 'light';
    root.dataset.loadingTheme = theme;
    document.querySelector('.site-loader')?.remove();
    loader = document.createElement('div');
    loader.className = 'site-loader content-loader'; loader.dataset.theme = theme;
    loader.setAttribute('role', 'status'); loader.setAttribute('aria-live', 'polite');
    loader.innerHTML = `<div class="content-loader__wheel" aria-hidden="true"><svg class="content-loader__ring" viewBox="0 0 320 320"><defs><path id="loading-text-circle" d="M160 13a147 147 0 1 1 0 294a147 147 0 1 1 0-294"/></defs><text><textPath href="#loading-text-circle" textLength="923.63" lengthAdjust="spacingAndGlyphs"></textPath></text></svg><img class="content-loader__face" width="219" height="219" alt=""><img class="content-loader__signature" alt=""></div><span class="visually-hidden"></span>`;
    lettering = loader.querySelector('textPath'); status = loader.querySelector('.visually-hidden'); language();
    const face = loader.querySelector('.content-loader__face'), signature = loader.querySelector('.content-loader__signature');
    face.src = assets[theme][0]; signature.src = assets[theme][1];
    face.fetchPriority = signature.fetchPriority = 'high';
    track(imageReady(face)); track(imageReady(signature));
    document.body.append(loader); document.body.classList.add('is-loader-active'); protectContent();
  }
  const bodyObserver = new MutationObserver(() => { mount(); if (loader && !finishing) protectContent(); });
  bodyObserver.observe(root, {childList: true, subtree: true});
  const languageObserver = new MutationObserver(language);
  languageObserver.observe(root, {attributes: true, attributeFilter: ['lang']});
  mount();

  function release(result) {
    if (finished) return;
    finished = true; clearTimeout(deadline); clearTimeout(minimumTimer); clearTimeout(finishTimer);
    bodyObserver.disconnect(); languageObserver.disconnect(); loader?.remove();
    for (const [element, value] of inert) element.inert = value;
    inert.clear(); document.body?.classList.remove('is-loader-active'); root.classList.remove('is-content-loading');
    root.dataset.loadingState = result;
    // A missing/late navigation module must not leave its arrival cover behind.
    if (document.querySelector('.pixel-menu')?.dataset.navigationReady !== 'true') {
      root.classList.remove('is-page-arriving', 'is-page-revealing', 'is-page-leaving', 'is-page-transitioning');
      try { sessionStorage.removeItem('effepinna:page-transition'); } catch {}
    }
    if (result === 'ready' || result === 'timeout') window.ScrollTrigger?.refresh();
    resolveFinished(); window.dispatchEvent(new Event('effepinna:content-ready'));
  }
  function finish(result) {
    if (finishing || finished) return;
    finishing = true; clearTimeout(deadline); bodyObserver.disconnect();
    // A brief minimum avoids a flash of the indicator on cached pages.
    minimumTimer = setTimeout(() => {
      root.dataset.loadingState = 'revealing';
      loader?.classList.add('is-dismissing');
      finishTimer = setTimeout(() => release(result), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180);
    }, Math.max(0, 420 - (performance.now() - started)));
  }
  const deadline = setTimeout(() => finish('timeout'), root.hasAttribute('data-work-preview-loading') ? 10000 : 6500);
  window.addEventListener('effepinna:navigation-reset', () => release('recovered'));
  window.addEventListener('pagehide', () => release('restored'));
  window.addEventListener('pageshow', event => { if (event.persisted) release('restored'); });

  const inOpening = element => {
    const box = element.getBoundingClientRect(), style = getComputedStyle(element);
    return box.width > 0 && box.top < innerHeight + 40 && box.bottom > 0 && style.display !== 'none' && style.visibility !== 'hidden';
  };
  function openingVideo(video) {
    if (video.poster && !video.hasAttribute('data-media-autoplay')) {
      const poster = new Image(); poster.src = video.poster; return imageReady(poster);
    }
    if (video.readyState >= 2 || video.error || !video.currentSrc && !video.querySelector('source[src]') && !video.getAttribute('src')) return Promise.resolve();
    return new Promise(resolve => {
      const complete = () => {video.removeEventListener('loadeddata', complete);video.removeEventListener('error', complete);resolve();};
      video.addEventListener('loadeddata', complete, {once: true}); video.addEventListener('error', complete, {once: true});
      video.preload = 'auto';
    });
  }
  async function prepare() {
    if (finished || finishing) return;
    mount();
    const images = [...document.images].filter(image => !image.closest('.content-loader,.pixel-menu') && (inOpening(image) || window.EffepinnaMedia?.initialImages.includes(image))).slice(0, 16);
    for (const image of images) {image.loading = 'eager'; image.fetchPriority = 'high'; track(imageReady(image));}
    if (document.fonts) track(document.fonts.load('700 1rem "Instrument Sans"'));
    const videos = [...document.querySelectorAll('video')];
    videos.filter(inOpening).forEach(video => track(openingVideo(video)));
    // Gallery films outside the opening do not compete with its images and fonts.
    const deferred = videos.filter(video => !inOpening(video) && !video.hasAttribute('data-work-video') && video.preload === 'auto');
    if ('IntersectionObserver' in window && deferred.length) {
      const observer = new IntersectionObserver(entries => {
        for (const {target, isIntersecting} of entries) if (isIntersecting) { target.preload = 'auto'; observer.unobserve(target); }
      }, {rootMargin: '1200px'});
      deferred.forEach(video => { video.preload = 'none'; observer.observe(video); });
    }
    await Promise.allSettled([...tracked]);
    finish('ready');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', prepare, {once: true});
  else prepare();
})();


