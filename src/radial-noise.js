// One short-lived 2D surface, with no WebGL context or perpetual animation loop.
export function createRadialNoise(grid) {
  const canvas = document.createElement('canvas');
  canvas.className = 'menu-noise-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  grid.replaceChildren(canvas);
  const context = canvas.getContext('2d');
  let pixels, distances, angles, width = 0, height = 0, scale = 1, radius = 1;
  let origin = { x: .5, y: .5 }, geometryDirty = true, shape = 'hole';
  let frame = 0, deadline = 0, version = 0, progress = 0, color = [238, 44, 61];
  const grain = new Uint8Array(65536);
  let seed = 73129;
  for (let i = 0; i < grain.length; i++) {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    grain[i] = seed & 255;
  }
  const boundary = new Float32Array(256);

  function resize() {
    const box = grid.getBoundingClientRect();
    // CSS size is independent of the capped bitmap, including cached stylesheets.
    canvas.style.width = `${box.width}px`;
    canvas.style.height = `${box.height}px`;
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    // Cap raster work on large/retina displays; grain remains fine at normal sizes.
    scale = Math.min(1, Math.sqrt(960000 / Math.max(1, box.width * box.height)));
    const w = Math.max(1, Math.ceil(box.width * scale));
    const h = Math.max(1, Math.ceil(box.height * scale));
    if (width === w && height === h && !geometryDirty) return;
    geometryDirty = false;
    width = canvas.width = w; height = canvas.height = h;
    if (!context) return;
    pixels = context.createImageData(w, h);
    distances = new Float32Array(w * h); angles = new Uint8Array(w * h);
    const centerX = origin.x * w, centerY = origin.y * h;
    radius = Math.hypot(Math.max(centerX, w - centerX), Math.max(centerY, h - centerY));
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const dx = x - centerX, dy = y - centerY;
      distances[i] = Math.hypot(dx, dy);
      angles[i] = Math.floor((Math.atan2(dy, dx) + Math.PI) * 255 / (Math.PI * 2));
    }
  }
  function setColor() {
    const hex = getComputedStyle(grid).getPropertyValue('--menu-background').trim().replace('#', '');
    const value = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex;
    color = /^[\da-f]{6}$/i.test(value) ? [0, 2, 4].map(i => parseInt(value.slice(i, i + 2), 16)) : [238, 44, 61];
    if (!pixels) return;
    for (let i = 0; i < pixels.data.length; i += 4) {
      pixels.data[i] = color[0]; pixels.data[i + 1] = color[1]; pixels.data[i + 2] = color[2];
    }
  }
  function draw(value, time = performance.now()) {
    progress = value;
    if (!context) return;
    if (value <= 0) { context.clearRect(0, 0, width, height); return; }
    if (value >= 1) {
      context.fillStyle = `rgb(${color.join(',')})`;
      context.fillRect(0, 0, width, height); return;
    }
    const band = Math.max(14, Math.min(38, Math.min(width, height) * .047));
    const hole = (1 - value) * (radius + band * 2) - band;
    const disc = value * (radius + band * 2) - band;
    const phase = time * .0024;
    for (let i = 0; i < 256; i++) {
      const a = i * Math.PI * 2 / 256;
      boundary[i] = (Math.sin(a * 5 + phase) * .24 + Math.sin(a * 9 - phase * .8) * .13) * band;
    }
    const shiftX = Math.floor(time * .025) & 255, shiftY = Math.floor(time * .018) & 255;
    const data = pixels.data;
    for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
      const edge = shape === 'disc' ? disc + boundary[angles[i]] - distances[i] : distances[i] - hole - boundary[angles[i]];
      let alpha;
      if (edge <= -band) alpha = 0;
      else if (edge >= band) alpha = 255;
      else {
        let density = (edge / band + 1) * .5;
        density = density * density * (3 - 2 * density);
        const noise = grain[(((y + shiftY) & 255) << 8) | ((x + shiftX) & 255)] / 255;
        // Fine, living stipple instead of a blurred ring or large pixel blocks.
        alpha = Math.max(0, Math.min(255, (density - noise) * 2600 + 128));
      }
      data[i * 4 + 3] = alpha;
    }
    context.putImageData(pixels, 0, 0);
  }
  function stop() { version++; cancelAnimationFrame(frame); clearTimeout(deadline); frame = deadline = 0; }
  function set(value) { stop(); resize(); setColor(); draw(value); }
  function animate(target, duration, complete, update = () => {}) {
    stop(); resize(); setColor();
    const token = version, start = performance.now(), from = progress;
    if (!context) { progress = target; complete(); return; }
    const finish = () => {
      if (token !== version) return;
      cancelAnimationFrame(frame); clearTimeout(deadline); frame = deadline = 0;
      draw(target); update(target); complete();
    };
    // Closing, arrival and menus also settle when rendering frames are throttled.
    deadline = setTimeout(finish, duration + 180);
    const tick = time => {
      if (token !== version) return;
      const t = Math.min(1, (time - start) / duration);
      const eased = t * t * (3 - 2 * t);
      draw(from + (target - from) * eased, time); update(progress);
      if (t < 1) frame = requestAnimationFrame(tick);
      else finish();
    };
    frame = requestAnimationFrame(tick);
  }
  function setOrigin(point = { x: .5, y: .5 }) {
    const next = { x: Math.max(0, Math.min(1, point.x)), y: Math.max(0, Math.min(1, point.y)) };
    if (next.x === origin.x && next.y === origin.y) return;
    origin = next;
    geometryDirty = true;
  }
  return { animate, set, stop, setOrigin, setShape: value => { shape = value; }, resize: () => { resize(); setColor(); draw(progress); } };
}


