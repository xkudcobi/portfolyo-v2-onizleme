// One renderer is prepared near the News section, before the first hover.
// Native images stay visible until an interaction can actually be rendered.
export function initNewsBulge(section = document.querySelector('.editorial-2026 .home-blog'), mediaSelector = '.home-blog__featured-media,.home-blog__thumbnail') {
  const THREE = window.THREE;
  if (!THREE || !section) return;
  const query = matchMedia('(min-width: 761px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const states = [...section.querySelectorAll(mediaSelector)].map(media => {
    const canvas = document.createElement('canvas'); canvas.className = 'work-bulge-canvas news-bulge-canvas';
    canvas.style.visibility = 'hidden'; media.append(canvas);
    return {media, image: media.querySelector('img'), canvas, texture: null, bitmap: null,
      width: 1, height: 1, mouse: new THREE.Vector2(.5,.5), target: new THREE.Vector2(.5,.5), hover: 0, destination: 0, ready: null};
  });
  let renderer, scene, camera, mesh, uniforms, frame = 0, previous = 0;
  let generation = 0, idle = 0, busy = false, tasks = [], warming = false, unavailable = false;
  let pointerPosition = null, scrollFrame = 0, near = false;
  const vertexShader = `
    uniform vec2 uMouse; uniform vec2 uPlaneSize; uniform float uCameraDistance; uniform float uHover;
    varying vec2 vUv;
    void main(){vUv=uv; vec3 p=position; vec2 d=(uv-uMouse)*uPlaneSize/min(uPlaneSize.x,uPlaneSize.y);
      p.z+=uCameraDistance*0.13*(1.0-smoothstep(0.0,0.7,length(d)))*uHover;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`;
  const fragmentShader = `
    uniform sampler2D uTexture; uniform vec2 uPlaneSize; uniform vec2 uImageSize; uniform float uCover;
    varying vec2 vUv;
    void main(){vec2 uv=vUv; float p=uPlaneSize.x/uPlaneSize.y; float a=uImageSize.x/uImageSize.y;
      if(uCover>0.5){if(p>a)uv.y=(uv.y-0.5)*a/p+0.5;else uv.x=(uv.x-0.5)*p/a+0.5;}
      else {if(p>a){float w=a/p;uv.x=(uv.x-(1.0-w)*0.5)/w;}
        else {float h=p/a;uv.y=(uv.y-(1.0-h)*0.5)/h;}}
      if(uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0){gl_FragColor=vec4(0.0);return;}
      gl_FragColor=texture2D(uTexture,uv);}`;

  function next(urgent = false) {
    if (!query.matches || !tasks.length || idle || busy || unavailable) return;
    const run = async () => {
      idle = 0;
      if (!query.matches || !tasks.length || unavailable) return;
      const version = generation, task = tasks.shift(); busy = true;
      try {await task.run(version);} catch { /* The original image remains a complete fallback. */ }
      finally {task.complete();}
      if (version === generation) {busy = false; next();}
    };
    if (urgent) run();
    else idle = window.requestIdleCallback ? requestIdleCallback(run, {timeout: 150}) : setTimeout(run, 16);
  }
  const enqueue = (run, state = null, complete = () => {}) => {tasks.push({run, state, complete}); next();};
  function prioritize(state) {
    const index = tasks.findIndex(task => task.state === state);
    if (index >= 0) tasks.splice(renderer ? 0 : 1, 0, tasks.splice(index, 1)[0]);
    if (window.cancelIdleCallback) cancelIdleCallback(idle); else clearTimeout(idle);
    idle = 0; next(true);
  }
  function backend() {
    try {renderer = new THREE.WebGLRenderer({alpha: true, antialias: true});}
    catch {fallback(); return;}
    const current = renderer;
    renderer.domElement.addEventListener('webglcontextlost', () => {
      if (renderer === current) fallback();
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); renderer.setClearColor(0,0);
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(45,1,1,10000); camera.position.z = 1000;
    uniforms = {uTexture: {value: null}, uPlaneSize: {value: new THREE.Vector2(1,1)},
      uImageSize: {value: new THREE.Vector2(1,1)}, uCover: {value: 0}, uMouse: {value: new THREE.Vector2(.5,.5)},
      uCameraDistance: {value: 1000}, uHover: {value: 0}};
    mesh = new THREE.Mesh(new THREE.PlaneBufferGeometry(1,1,64,64),
      new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent: true}));
    scene.add(mesh); renderer.compile(scene,camera);
  }
  function warm() {
    if (!query.matches || warming || unavailable) return;
    const version = generation;
    warming = true; enqueue(() => backend());
    states.forEach(s => {
      let ready; s.ready = new Promise(resolve => {ready = resolve;});
      if (s.media.getBoundingClientRect().top < innerHeight) window.EffepinnaLoading?.track(s.ready);
      s.image.loading = 'eager';
      // Decode independently: a slow thumbnail cannot delay its neighbours.
      (async () => {
        let queued = false, bitmap;
        try {
          await s.image.decode();
          if (version !== generation || unavailable) return;
          const max = s.media.classList.contains('home-blog__thumbnail') ? 1024 : 2048;
          const ratio = Math.min(1,max/Math.max(s.image.naturalWidth,s.image.naturalHeight));
          try {bitmap = await createImageBitmap(s.image,{resizeWidth: Math.round(s.image.naturalWidth*ratio),
            resizeHeight: Math.round(s.image.naturalHeight*ratio), resizeQuality: 'high', imageOrientation: 'flipY'});} catch {bitmap = null;}
          if (version !== generation || unavailable) {bitmap?.close(); return;}
          s.bitmap = bitmap; queued = true;
          enqueue(() => {
            if (!renderer || unavailable) return;
            s.texture = new THREE.Texture(bitmap || s.image); s.texture.needsUpdate = true;
            s.texture.minFilter = s.texture.magFilter = THREE.LinearFilter; s.texture.generateMipmaps = false;
            renderer.initTexture(s.texture); s.media.dataset.newsBulgeReady = 'true';
            if (s.destination) wake();
          }, s, ready);
          if (s.destination) prioritize(s);
        } catch { /* Missing images keep their native fallback. */ }
        finally {if (!queued) ready();}
      })();
    });
  }
  function measure(s) {
    s.width = Math.max(1,s.image.offsetWidth); s.height = Math.max(1,s.image.offsetHeight);
  }
  function draw(s) {
    const gx = Math.ceil(s.width*.12), gy = Math.ceil(s.height*.12), w = s.width+gx*2, h = s.height+gy*2;
    if (s.canvas.style.width !== `${w}px` || s.canvas.style.height !== `${h}px`) {
      s.canvas.style.width = `${w}px`; s.canvas.style.height = `${h}px`;
      s.canvas.style.setProperty('--bulge-gutter-x',`${gx}px`); s.canvas.style.setProperty('--bulge-gutter-y',`${gy}px`);
      s.canvas.width = Math.floor(w*renderer.getPixelRatio()); s.canvas.height = Math.floor(h*renderer.getPixelRatio());
    }
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) renderer.setSize(w,h,false);
    const distance = h/(2*Math.tan(Math.PI/8)); camera.aspect = w/h; camera.position.z = distance;
    camera.far = distance*4; camera.updateProjectionMatrix(); mesh.scale.set(s.width,s.height,1);
    uniforms.uCameraDistance.value = distance; uniforms.uPlaneSize.value.set(s.width,s.height);
    uniforms.uImageSize.value.set(s.image.naturalWidth,s.image.naturalHeight);
    uniforms.uCover.value = getComputedStyle(s.image).objectFit === 'cover' ? 1 : 0;
    uniforms.uTexture.value = s.texture; uniforms.uMouse.value.copy(s.mouse); uniforms.uHover.value = s.hover;
    renderer.render(scene,camera);
    const context = s.canvas.getContext('2d'); if (!context) {rest(s); return;}
    context.clearRect(0,0,s.canvas.width,s.canvas.height);
    context.drawImage(renderer.domElement,0,0); s.media.classList.add('has-bulge'); s.canvas.style.visibility = 'visible';
  }
  function rest(s) {s.destination = s.hover = 0; s.canvas.style.visibility = 'hidden'; s.media.classList.remove('has-bulge');}
  function tick(time) {
    frame = 0;
    if (!renderer || unavailable || !query.matches || document.hidden) return;
    const dt = Math.min((time-previous)/1000 || 1/60,.04); previous = time; let moving = false;
    states.forEach(s => {
      if (!s.texture || (!s.destination && !s.hover)) return;
      s.hover += (s.destination-s.hover)*(1-Math.exp(-dt/(s.destination ? .075 : .18)));
      s.mouse.lerp(s.target,1-Math.exp(-dt/.045));
      if (!s.destination && s.hover < .001) {rest(s); return;}
      draw(s);
      if (Math.abs(s.destination-s.hover)>.001 || s.mouse.distanceToSquared(s.target)>.000001) moving = true;
    });
    if (moving) frame = requestAnimationFrame(tick);
  }
  const wake = () => {if (!frame) {previous = performance.now(); frame = requestAnimationFrame(tick);}};
  function pointer(s,event) {
    if (!query.matches || unavailable || document.body.classList.contains('is-loader-active')) return;
    pointerPosition = {clientX: event.clientX, clientY: event.clientY};
    const r = s.image.getBoundingClientRect();
    if (!r.width || !r.height) return;
    s.target.set(Math.max(0,Math.min(1,(event.clientX-r.left)/r.width)),Math.max(0,Math.min(1,1-(event.clientY-r.top)/r.height)));
    if (!s.hover) s.mouse.copy(s.target); s.destination = 1;
    if (!s.texture) {warm(); prioritize(s);} else wake();
  }
  const sizes = new ResizeObserver(entries => entries.forEach(entry => measure(states.find(s => s.media === entry.target))));
  states.forEach(s => {
    measure(s); sizes.observe(s.media);
    s.media.addEventListener('pointerenter',event => pointer(s,event));
    s.media.addEventListener('pointermove',event => pointer(s,event));
    s.media.addEventListener('pointerleave',() => {s.destination = 0; wake();});
  });
  function pause() {cancelAnimationFrame(frame); frame = 0; states.forEach(rest);}
  function fallback() {
    unavailable = true; pause();
    if (window.cancelIdleCallback) cancelIdleCallback(idle); else clearTimeout(idle);
    idle = 0; tasks.splice(0).forEach(task => task.complete());
  }
  function followPointer() {
    scrollFrame = 0;
    if (!query.matches || !pointerPosition || document.hidden) return;
    const hit = document.elementFromPoint(pointerPosition.clientX, pointerPosition.clientY);
    const hovered = states.find(s => hit && s.media.contains(hit));
    states.forEach(s => {if (s !== hovered && s.destination) {s.destination = 0; wake();}});
    if (hovered) pointer(hovered, pointerPosition);
  }
  const scrolling = () => {if (!scrollFrame) scrollFrame = requestAnimationFrame(followPointer);};
  addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') pointerPosition = {clientX: event.clientX, clientY: event.clientY};
  }, {passive: true});
  addEventListener('scroll',scrolling, {passive: true});
  document.addEventListener('visibilitychange',pause);
  function dispose() {
    generation++; pause(); tasks.splice(0).forEach(task => task.complete()); warming = busy = false; unavailable = false;
    cancelAnimationFrame(scrollFrame); scrollFrame = 0;
    if (window.cancelIdleCallback) cancelIdleCallback(idle); else clearTimeout(idle); idle = 0;
    states.forEach(s => {s.texture?.dispose(); s.bitmap?.close(); s.texture = s.bitmap = s.ready = null; delete s.media.dataset.newsBulgeReady;});
    mesh?.geometry.dispose(); mesh?.material.dispose();
    const previousRenderer = renderer; renderer = null;
    previousRenderer?.dispose(); previousRenderer?.forceContextLoss();
  }
  const prepare = () => {if (near) warm();};
  query.addEventListener('change',() => {dispose(); prepare();});
  new IntersectionObserver(entries => {near = entries.some(entry => entry.isIntersecting); prepare();}, {rootMargin: '1000px'}).observe(section);
  addEventListener('effepinna:content-ready', prepare);
  addEventListener('pagehide',dispose); addEventListener('pageshow',prepare);
  const bounds = section.getBoundingClientRect(); near = bounds.top < innerHeight + 1000 && bounds.bottom > -1000; prepare();
}


