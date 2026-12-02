(() => {
const videos = [...document.querySelectorAll('.home-page .work video[data-work-video]')];
const toggle = document.querySelector('[data-work-video-toggle]');
const compact = matchMedia('(any-pointer: coarse), (max-width: 1024px)');
const visible = new Set();
const near = new Set();
const pending = new Set();
const warming = new Set();
const blocked = new Set();
const failed = new Set();
const recoveryAttempts = new WeakMap();
let desired = new Set();
// Video previews remain enabled; only the explicit pause control stops them.
let paused = false;

function preparePoster(video) {
  if (!video.poster && video.dataset.workVideoPoster) video.poster = video.dataset.workVideoPoster;
}
function prepare(video) {
  preparePoster(video);
  // Select once per visit: rotating the tablet must not reset a playing clip.
  if (video.getAttribute('src')) return;
  video.preload = 'auto';
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const limited = connection?.saveData || /(^|-)2g|3g/.test(connection?.effectiveType || '') || (connection?.downlink > 0 && connection.downlink < 8);
  video.src = (compact.matches || limited) && video.dataset.workVideoMobile || video.dataset.workVideo;
  video.load();
}
function sync(video) {
  if (warming.has(video) && !document.hidden && !paused && !document.body.classList.contains("is-menu-open")) return;
  if (!desired.has(video)) {
    if (!video.paused) video.pause();
    // Keep the last decoded video frame, including during scrolling.
    return;
  }
  if (failed.has(video) || blocked.has(video) || pending.has(video) || !video.paused) return;
  prepare(video);
  video.preload = 'auto';
  pending.add(video);
  let interrupted = false;
  Promise.resolve(video.play()).then(() => {
    if (!desired.has(video)) video.pause();
  }).catch(error => {
    if (error?.name === 'NotAllowedError') blocked.add(video);
    else if (error?.name === 'AbortError') interrupted = true;
    else failed.add(video);
  }).finally(() => {
    pending.delete(video);
    // A fast exit/re-entry may interrupt play while its promise is pending.
    if (interrupted && desired.has(video)) sync(video);
    label();
  });
}
function label() {
  if (!toggle) return;
  const needsGesture = [...visible].some(video => blocked.has(video) || failed.has(video));
  toggle.textContent = paused || needsGesture ? 'Riproduci video' : 'Pausa video';
  toggle.setAttribute('aria-pressed', String(paused));
}
function update() {
  const suspended = paused || document.hidden || document.body.classList.contains('is-menu-open') || document.body.classList.contains('is-loader-active');
  desired = suspended ? new Set() : new Set(visible);
  videos.forEach(sync);
  label();
}
const loader = new IntersectionObserver(entries => {
  for (const {target:video,isIntersecting} of entries) {
    if (isIntersecting) {
      near.add(video);
      preparePoster(video);
      prepare(video); video.preload='auto';
    } else near.delete(video);
  }
}, {rootMargin:'1600px'});
const playback = new IntersectionObserver(entries => {
  for (const {target:video,isIntersecting} of entries) {
    if (isIntersecting) visible.add(video);
    else visible.delete(video);
  }
  update();
});
videos.forEach(video => {
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.loop = true;
  video.autoplay = true;
  video.setAttribute('webkit-playsinline','');
  video.addEventListener('playing', () => {
    const reveal = () => {video.dataset.workFrameReady = 'true';};
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(reveal);
    else requestAnimationFrame(reveal); video.dataset.videoState = 'playing'; blocked.delete(video); failed.delete(video); recoveryAttempts.delete(video); label(); });
  video.addEventListener('pause', () => {
    if (!failed.has(video)) video.dataset.videoState = 'paused';
    // Some touch browsers pause media themselves after viewport changes.
    if (desired.has(video)) queueMicrotask(update);
  });
  // Buffering preserves the frame; it never swaps to an archive cover.
  video.addEventListener('waiting', () => { video.dataset.videoState = 'buffering'; });
  video.addEventListener('error', () => { failed.add(video); video.dataset.videoState = 'error'; update(); });
  loader.observe(video);
  playback.observe(video);
});
// A transient network error needs load(), not another play() on a failed resource.
// Recovery occurs only on an explicit gesture or when connectivity returns.
// Limit unsuccessful retries; scrolling never starts a retry loop.
function recoverFailed() {
  if (paused || document.hidden || document.body.classList.contains('is-menu-open') || document.body.classList.contains('is-loader-active')) return;
  for (const video of visible) {
    if (!failed.has(video) || pending.has(video)) continue;
    const attempts = recoveryAttempts.get(video) || 0;
    if (attempts >= 2) continue;
    recoveryAttempts.set(video, attempts + 1);
    failed.delete(video); blocked.delete(video);
    video.dataset.videoState = 'recovering';
    video.load();
  }
}
addEventListener('online', () => {recoverFailed(); update();});
toggle?.addEventListener('click', () => {
  const needsGesture = [...visible].some(video => blocked.has(video) || failed.has(video));
  paused = needsGesture ? false : !paused;
  blocked.clear(); recoverFailed(); update();
});
// Autoplay restrictions are per media element. A gesture on the hero must unlock
// every prepared clip, even before the Work section enters the viewport.
function unlockOnGesture(event) {
  if (event.target.closest?.('[data-work-video-toggle]') || paused || document.hidden) return;
  recoverFailed();
  if (!blocked.size) {update(); return;}
  for (const video of videos) {
    if (failed.has(video) || pending.has(video) || warming.has(video)) continue;
    prepare(video);
    blocked.delete(video); warming.add(video); pending.add(video);
    let finished = false;
    const done = () => {
      if (finished) return; finished = true; clearTimeout(timer);
      warming.delete(video); pending.delete(video);
      if (!desired.has(video)) video.pause();
      else sync(video);
      label();
    };
    const timer = setTimeout(done, 2000);
    // This call stays synchronous inside the trusted touch/click handler.
    Promise.resolve(video.play()).then(() => {
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(() => {video.dataset.workFrameReady='true';done();});
      else {video.dataset.workFrameReady='true';done();}
    }).catch(error => {
      if (error?.name === 'NotAllowedError') blocked.add(video);
      else if (error?.name !== 'AbortError') failed.add(video);
      done();
    });
  }
  update();
}
document.addEventListener('pointerdown',unlockOnGesture,{passive:true});
document.addEventListener('touchend',unlockOnGesture,{passive:true});
document.addEventListener('click',unlockOnGesture,{passive:true});
document.addEventListener('visibilitychange', update);
const state = () => ['is-menu-open','is-loader-active'].map(name => document.body.classList.contains(name)).join(':');
let previousState = state();
new MutationObserver(() => {
  const next = state();
  if (next !== previousState) { previousState = next; update(); }
}).observe(document.body, {attributes:true,attributeFilter:['class']});
addEventListener('pagehide', () => { desired.clear(); videos.forEach(sync); });
addEventListener('pageshow', update);
update();


// Every Work preview starts preparing during the loader, irrespective of distance.
// The actual film frame remains visible until the first moving frame is presented.
const initialFrames = videos.map(video => {
  const image = video.nextElementSibling;
  const frameReady = new Promise(resolve => {
    const done = () => Promise.resolve(image.decode?.()).catch(() => {}).then(resolve);
    if (image.complete) done();
    else {image.addEventListener('load',done,{once:true});image.addEventListener('error',resolve,{once:true});}
  });
  prepare(video);
  const filmReady = new Promise(resolve => {
    if (video.error) {resolve();return;}
    // Touch browsers may ignore preload for distant films. Decode one muted frame
    // behind the loader, then pause; no offscreen animation continues afterwards.
    warming.add(video);
    const done = () => {clearTimeout(timer);warming.delete(video);video.removeEventListener('error',done);if(!desired.has(video))video.pause();resolve();};
    const timer = setTimeout(done,9000);
    video.addEventListener('error',done,{once:true});
    Promise.resolve(video.play()).then(() => {
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(() => {video.dataset.workFrameReady='true';done();});
      else {video.dataset.workFrameReady='true';done();}
    }).catch(error => {if(error.name==='NotAllowedError')blocked.add(video);done();});
  });
  return Promise.all([frameReady,filmReady]);
});
window.EffepinnaLoading?.track(Promise.all(initialFrames));

})();


