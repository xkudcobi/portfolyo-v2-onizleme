// Keep native images/controls. Warm the next screen without fetching every film.
(() => {
  if (window.EffepinnaMedia) return;
  const images = [...document.images].filter(img => !img.closest('.content-loader,.pixel-menu'));
  const films = [...document.querySelectorAll('video[data-media-managed]')];
  const warmed = new WeakSet(), queued = new Set(), queue = [];
  const visible = new Set(), blocked = new Set(), pending = new Set();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // The first two media groups are ready before opening, including tablet columns.
  const initialImages = images.filter(img => img.closest('main,.home-content,.work-detail-layout,.work-detail-gallery,.blog-main,.blog-article-main,.work-archive,.project-archive') && !img.closest('.detail-outro,.news-face,.editorial-signoff,.footer-figure') && (img.dataset.originalMedia || img.closest('.project-media,.blog-card__media'))).filter(img => img.getBoundingClientRect().top < innerHeight * 2.5).slice(0,4);
  const initial = new Set(initialImages);
  let active = 0;
  const decode = img => img.decode?.().catch(() => {});
  function pump() {
    if (document.body.classList.contains('is-loader-active')) return;
    queue.sort((a,b) => Math.max(0,a.getBoundingClientRect().top) - Math.max(0,b.getBoundingClientRect().top));
    while (active < 3 && queue.length) {
      const img = queue.shift(); queued.delete(img);
      if (img.complete && img.naturalWidth) { warmed.add(img); continue; }
      active++; img.fetchPriority = 'high'; img.loading = 'eager';
      let ended = false;
      const done = () => {
        if (ended) return; ended = true;
        clearTimeout(timer); img.removeEventListener('load', done); img.removeEventListener('error', done);
        active--; warmed.add(img); pump();
      };
      const timer = setTimeout(done, 15000);
      img.addEventListener('load', done, {once:true}); img.addEventListener('error', done, {once:true});
      if (img.complete) done();
    }
  }
  function warmImage(img) {
    if (warmed.has(img) || queued.has(img)) return;
    img.fetchPriority = 'high';
    queued.add(img); queue.push(img); pump();
  }
  function warmFilm(video) {
    if (video.dataset.mediaLoaded) return;
    video.dataset.mediaLoaded = 'true';
    if (video.hasAttribute('data-media-autoplay')) {video.muted=true;video.defaultMuted=true;video.playsInline=true;}
    for (const source of video.querySelectorAll('source[data-media-src]')) source.src = source.dataset.mediaSrc;
    if (video.dataset.mediaSrc) video.src = video.dataset.mediaSrc;
    video.preload = 'metadata';
    video.load();
  }
  function syncFilms() {
    const suspended = document.hidden || document.body.classList.contains('is-loader-active') || document.body.classList.contains('is-menu-open');
    for (const video of films) {
      if (!video.hasAttribute('data-media-autoplay')) continue;
      const play = !suspended && !reduced.matches && visible.has(video);
      video.controls = reduced.matches || blocked.has(video) || video.hasAttribute('data-media-controls');
      if (play && video.paused && !pending.has(video) && !blocked.has(video)) {
        warmFilm(video);
        video.muted=true; video.defaultMuted=true; video.playsInline=true;
        video.preload = 'auto';
        pending.add(video);
        let interrupted = false;
        video.play().then(() => { if (!visible.has(video) || document.hidden) video.pause(); }).catch(error => {
          if (error.name === 'NotAllowedError') {blocked.add(video); video.controls = true;}
          else if (error.name === 'AbortError') interrupted = true;
        }).finally(() => {pending.delete(video); if (interrupted && visible.has(video)) syncFilms();});
      } else if (!play && !video.paused) video.pause();
    }
  }
  const imageObserver = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) if (isIntersecting) { warmImage(target); imageObserver.unobserve(target); }
  }, {rootMargin:'4000px 0px'});
  const filmObserver = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) if (isIntersecting) { warmFilm(target); filmObserver.unobserve(target); }
  }, {rootMargin:'1600px 0px'});
  const playbackObserver = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) { if (isIntersecting) visible.add(target); else visible.delete(target); }
    syncFilms();
  });
  const opening = element => { const r=element.getBoundingClientRect(); return r.width>0 && r.height>0 && r.top<innerHeight && r.bottom>0; };
  // Match the actual CSS column, including dense galleries, and adapt on rotation.
  const sizedImages = images.filter(img => img.getAttribute('srcset')?.includes('/assets/optimized-media-20261010/'));
  const sizeImage = img => { if (img.clientWidth > 0) img.sizes = Math.ceil(img.clientWidth) + 'px'; };
  const sizesObserver = new ResizeObserver(entries => entries.forEach(entry => sizeImage(entry.target)));
  sizedImages.forEach(img => {sizeImage(img); sizesObserver.observe(img);});
  images.forEach(img => {
    if (opening(img) || initial.has(img)) { img.loading='eager'; img.fetchPriority='high'; decode(img); }
    else {img.fetchPriority='low'; imageObserver.observe(img);}
  });
  films.forEach(video => {
    if (opening(video)) warmFilm(video); else filmObserver.observe(video);
    playbackObserver.observe(video);
    video.addEventListener('pointerdown', () => {
      warmFilm(video);
      if (video.hasAttribute('data-media-autoplay') && !video.controls) {blocked.delete(video);video.muted=true;video.play().catch(()=>{blocked.add(video);video.controls=true;});}
    }, {passive:true});
    // A visible film must remain playable when iOS refuses autoplay.
    if (video.hasAttribute('data-media-autoplay') && matchMedia('(any-pointer: coarse)').matches) video.setAttribute('data-media-controls','');
  });
  window.EffepinnaMedia = {warmImage,warmFilm,initialImages};
  window.EffepinnaLoading?.finished.then(async () => {
    for (const video of films.filter(v => v.hasAttribute('data-media-autoplay')).slice(0,2)) {
      if (document.hidden || video.readyState >= 2) continue;
      warmFilm(video); video.preload='auto';
      await new Promise(resolve => {const done=()=>{clearTimeout(timer);video.removeEventListener('loadeddata',done);video.removeEventListener('error',done);resolve();}; const timer=setTimeout(done,3500); video.addEventListener('loadeddata',done,{once:true}); video.addEventListener('error',done,{once:true}); if(video.readyState>=2) done();});
    }
  });
  document.addEventListener('pointerdown',event => {if(event.target.closest?.('video[controls]')) return; if(blocked.size){blocked.clear();syncFilms();}}, {passive:true});
  document.addEventListener('visibilitychange',syncFilms);
  window.addEventListener('effepinna:content-ready',() => {pump(); syncFilms();});
  window.addEventListener('pageshow',syncFilms);
  window.addEventListener('pagehide',() => films.forEach(video => video.pause()));
  reduced.addEventListener('change',syncFilms);
  new MutationObserver(syncFilms).observe(document.body,{attributes:true,attributeFilter:['class']});
})();


