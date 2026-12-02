import {CHARACTER_POINTS, CHARACTER_PARTS, CHARACTER_FACES, characterDistance} from './character-rig.js';

const upperBody = ['torso', 'upperArmL', 'upperArmR', 'foreArmL', 'foreArmR', 'handL', 'handR', 'head'];
const PARTS = Object.fromEntries(upperBody.map(name => {
  const {src, pointA, pointB, anchorA, anchorB, z} = CHARACTER_PARTS[name];
  return [name, {src, a: pointA, b: pointB, aa: anchorA, ab: anchorB, z}];
}));
const sourceKeys = new Set(['headCenter', ...Object.values(PARTS).flatMap(({a, b}) => [a, b])]);
const SOURCE = Object.fromEntries([...sourceKeys].map(name => [name, CHARACTER_POINTS[name]]));
const HEAD_CLOSED_URL = CHARACTER_FACES.blink;
const HEAD_PAIN_URL = CHARACTER_FACES.impact;

const CONSTRAINTS = [
  ['neck', 'pelvis', 1],
  ['shoulderL', 'shoulderR', 1],
  ['shoulderL', 'neck', .99],
  ['shoulderR', 'neck', .99],
  ['shoulderL', 'pelvis', .94],
  ['shoulderR', 'pelvis', .94],
  ['headTop', 'headCenter', 1],
  ['headCenter', 'neck', 1],
  ['headTop', 'neck', .82],
  ['shoulderL', 'elbowL', .99],
  ['elbowL', 'wristL', .99],
  ['wristL', 'handL', .98],
  ['shoulderR', 'elbowR', .99],
  ['elbowR', 'wristR', .99],
  ['wristR', 'handR', .98]
].map(([a, b, stiffness]) => [a, b, characterDistance(a, b), stiffness]);

const ARM_POINTS = new Set(['elbowL', 'elbowR', 'wristL', 'wristR', 'handL', 'handR']);
const HEAD_HIT_RADIUS = 58;
const FIXED_STEP = 1000 / 60;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Unable to load ${src}`));
    image.src = src;
  });
}

const assetsPromise = Promise.all(
  [
    ...Object.entries(PARTS).map(([name, part]) => loadImage(part.src).then((image) => [name, image])),
    loadImage(HEAD_CLOSED_URL).then((image) => ['headClosed', image]),
    loadImage(HEAD_PAIN_URL).then((image) => ['headPain', image])
  ]
).then((entries) => Object.fromEntries(entries));

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

class CollaborationRagdoll {
  constructor(scene) {
    this.scene = scene;
    this.section = scene.closest('.editorial-collaborations');
    this.services = document.querySelector('.editorial-services');
    this.canvas = document.createElement('canvas');
    this.canvas.setAttribute('aria-hidden', 'true');
    this.scene.append(this.canvas);
    this.ctx = this.canvas.getContext('2d');
    this.points = {};
    this.rest = {};
    this.constraints = [];
    this.assets = null;
    this.width = 0;
    this.height = 0;
    this.scale = 1;
    this.dpr = 1;
    this.drag = null;
    this.visible = false;
    this.revealProgress = -1;
    this.revealOffset = 0;
    this.revealTargetOffset = 0;
    this.revealVelocity = 0;
    this.running = false;
    this.destroyed = false;
    this.raf = 0;
    this.scrollRaf = 0;
    this.resizeRaf = 0;
    this.lastTime = 0;
    this.accumulator = 0;
    this.lastInteraction = -Infinity;
    this.stillFrames = 0;
    this.faceUntil = 0;
    this.faceTimer = 0;
    this.blinkTimer = 0;
    this.blinkClosed = false;
    this.blinkCount = 0;
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.desktop = matchMedia('(min-width: 761px)');
    this.tick = this.tick.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleScroll = this.handleScroll.bind(this);
  }

  async init() {
    this.scene.dataset.ragdollState = 'loading';
    try {
      this.assets = await assetsPromise;
    } catch (error) {
      this.scene.dataset.ragdollState = 'error';
      console.error(error);
      return;
    }
    if (this.destroyed) return;
    this.setup();
    this.resize(true);
    this.updateReveal();
    this.draw();
    if (!this.running) this.scene.dataset.ragdollState = 'ready';
    this.scheduleBlink();
  }

  setup() {
    this.resizeObserver = new ResizeObserver(() => {
      if (this.resizeRaf) cancelAnimationFrame(this.resizeRaf);
      this.resizeRaf = requestAnimationFrame(() => {
        this.resizeRaf = 0;
        this.resize();
      });
    });
    this.resizeObserver.observe(this.scene);
    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      if (this.visible && this.revealProgress > .02) this.wake();
      else if (!this.visible) this.stop();
    }, { rootMargin: '120px 0px', threshold: 0 });
    this.intersectionObserver.observe(this.section);
    addEventListener('scroll', this.handleScroll, { passive: true });
    this.section.addEventListener('pointerdown', this.handlePointerDown);
    this.section.addEventListener('pointermove', this.handlePointerMove);
    this.section.addEventListener('pointerup', this.handlePointerUp);
    this.section.addEventListener('pointercancel', this.handlePointerUp);
    this.section.addEventListener('lostpointercapture', this.handlePointerUp);
  }

  resize(force = false) {
    const rect = this.scene.getBoundingClientRect();
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (!this.assets || width < 2 || height < 2) return;
    if (!force && width === this.width && height === this.height && dpr === this.dpr) return;
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const largeScreenBoost = clamp((innerWidth - 1600) / 600, 0, 1) * .045;
    const upperBodyScale = 756 / characterDistance("headTop", "pelvis");
    this.scale = Math.min(width / 1250, height / 920, .37 + largeScreenBoost) * upperBodyScale;
    this.buildPose();
    if (this.revealProgress >= 0) {
      this.revealTargetOffset = -(1 - this.revealProgress) * (this.height + 48);
      this.revealOffset = this.revealTargetOffset;
      this.revealVelocity = 0;
    }
    this.scene.dataset.ragdollScale = this.scale.toFixed(3);
    this.draw();
  }

  buildPose() {
    const anchorX = this.width * .5;
    const anchorY = -48;
    this.points = {};
    this.rest = {};
    for (const [name, [sourceX, sourceY]] of Object.entries(SOURCE)) {
      const restX = (SOURCE.pelvis[0] - sourceX) * this.scale;
      const restY = (SOURCE.pelvis[1] - sourceY) * this.scale;
      const x = anchorX + restX;
      const y = anchorY + restY;
      this.rest[name] = { x: restX, y: restY };
      this.points[name] = { x, y, oldX: x, oldY: y };
    }
    this.anchor = { x: anchorX, y: anchorY };
    this.constraints = CONSTRAINTS.map(([a, b, length, stiffness]) => ({
      a, b, length: length * this.scale, stiffness
    }));
    this.drag = null;
    this.stillFrames = 0;
  }

  handleScroll() {
    if (this.scrollRaf) return;
    this.scrollRaf = requestAnimationFrame(() => {
      this.scrollRaf = 0;
      this.updateReveal();
    });
  }

  updateReveal() {
    if (!this.section || !this.height) return;
    const top = this.section.getBoundingClientRect().top;
    const start = innerHeight * .58;
    const end = innerHeight * .08;
    const progress = clamp((start - top) / Math.max(1, start - end), 0, 1);
    if (Math.abs(progress - this.revealProgress) < .001) return;
    const initial = this.revealProgress < 0;
    const previousProgress = initial ? progress : this.revealProgress;
    const previousTarget = this.revealTargetOffset;
    this.revealProgress = progress;
    this.revealTargetOffset = -(1 - progress) * (this.height + 48);
    if (initial) {
      this.revealOffset = this.revealTargetOffset;
      this.revealVelocity = 0;
    } else {
      const revealDelta = clamp(this.revealTargetOffset - previousTarget, -30, 30);
      if (Math.abs(revealDelta) > .2) this.applyScrollInertia(revealDelta);
      if (progress > previousProgress + .001) this.showPain(190);
    }
    this.scene.dataset.ragdollReveal = progress.toFixed(3);
    this.scene.dataset.ragdollRevealTarget = this.revealTargetOffset.toFixed(1);
    if (initial) this.draw();
    this.wake();
  }

  applyScrollInertia(revealDelta) {
    for (const [name, point] of Object.entries(this.points)) {
      if (name === 'pelvis') continue;
      const influence = ARM_POINTS.has(name) ? .13 : .075;
      point.oldY += revealDelta * influence;
    }
    const sway = Math.sin(scrollY * .018) * Math.min(1.2, Math.abs(revealDelta) * .035);
    this.points.neck.oldX -= sway;
    this.points.headCenter.oldX -= sway * 1.35;
    this.lastInteraction = performance.now();
  }

  localPointer(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * this.width / rect.width,
      y: (event.clientY - rect.top) * this.height / rect.height - this.revealOffset
    };
  }

  hitsHead(x, y) {
    const neck = this.points.neck;
    const headTop = this.points.headTop;
    const dx = headTop.x - neck.x;
    const dy = headTop.y - neck.y;
    const lengthSq = dx * dx + dy * dy || 1;
    const t = clamp(((x - neck.x) * dx + (y - neck.y) * dy) / lengthSq, .38, 1);
    const nearestX = neck.x + dx * t;
    const nearestY = neck.y + dy * t;
    return Math.hypot(x - nearestX, y - nearestY) <= HEAD_HIT_RADIUS;
  }

  handlePointerDown(event) {
    if (this.reduced || this.revealProgress < .2 || event.button !== 0) return;
    const pointer = this.localPointer(event);
    if (!this.hitsHead(pointer.x, pointer.y)) return;
    event.preventDefault();
    this.section.setPointerCapture(event.pointerId);
    this.drag = { id: event.pointerId, name: 'headTop', x: pointer.x, y: pointer.y, vx: 0, vy: 0, lastX: pointer.x, lastY: pointer.y, lastTime: event.timeStamp };
    this.section.style.cursor = 'grabbing';
    this.showPain(420);
    this.lastInteraction = performance.now();
    this.wake();
  }

  handlePointerMove(event) {
    if (this.revealProgress < .2 || this.reduced || !this.drag || this.drag.id !== event.pointerId) return;
    const pointer = this.localPointer(event);
    event.preventDefault();
    const dt = Math.max(8, event.timeStamp - this.drag.lastTime);
    this.drag.vx = (pointer.x - this.drag.lastX) * 16.67 / dt;
    this.drag.vy = (pointer.y - this.drag.lastY) * 16.67 / dt;
    const dx = pointer.x - this.anchor.x;
    const dy = pointer.y - this.anchor.y;
    const distance = Math.hypot(dx, dy) || 1;
    const maximumReach = this.height * .92;
    const reach = Math.min(distance, maximumReach);
    this.drag.x = this.anchor.x + dx / distance * reach;
    this.drag.y = this.anchor.y + dy / distance * reach;
    this.drag.lastX = pointer.x;
    this.drag.lastY = pointer.y;
    this.drag.lastTime = event.timeStamp;
    this.showPain(260);
    this.lastInteraction = performance.now();
    this.wake();
  }

  handlePointerUp(event) {
    if (!this.drag || (event.pointerId !== undefined && event.pointerId !== this.drag.id)) return;
    const point = this.points[this.drag.name];
    point.oldX = point.x - clamp(this.drag.vx, -18, 18);
    point.oldY = point.y - clamp(this.drag.vy, -18, 18);
    if (this.section.hasPointerCapture(this.drag.id)) this.section.releasePointerCapture(this.drag.id);
    this.drag = null;
    this.section.style.cursor = '';
    this.lastInteraction = performance.now();
    this.wake();
  }

  isPinned(name) {
    return name === 'pelvis' || this.drag?.name === name;
  }

  integrate() {
    for (const [name, point] of Object.entries(this.points)) {
      if (this.isPinned(name)) continue;
      const vx = (point.x - point.oldX) * .982;
      const vy = (point.y - point.oldY) * .982;
      point.oldX = point.x;
      point.oldY = point.y;
      point.x += vx;
      point.y += vy + .19;
    }
    this.pinPoints();
  }

  updateRevealSpring() {
    const distance = this.revealTargetOffset - this.revealOffset;
    this.revealVelocity += distance * .105;
    this.revealVelocity *= .76;
    this.revealOffset += this.revealVelocity;
    if (Math.abs(distance) < .04 && Math.abs(this.revealVelocity) < .04) {
      this.revealOffset = this.revealTargetOffset;
      this.revealVelocity = 0;
    }
  }

  pinPoints() {
    const pelvis = this.points.pelvis;
    pelvis.x = pelvis.oldX = this.anchor.x;
    pelvis.y = pelvis.oldY = this.anchor.y;
    if (this.drag) {
      const point = this.points[this.drag.name];
      point.x = this.drag.x;
      point.y = this.drag.y;
    }
  }

  solveConstraints() {
    for (const constraint of this.constraints) {
      const a = this.points[constraint.a];
      const b = this.points[constraint.b];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy) || 1;
      const correction = (distance - constraint.length) / distance * constraint.stiffness;
      const aPinned = this.isPinned(constraint.a);
      const bPinned = this.isPinned(constraint.b);
      if (!aPinned && !bPinned) {
        a.x += dx * correction * .5;
        a.y += dy * correction * .5;
        b.x -= dx * correction * .5;
        b.y -= dy * correction * .5;
      } else if (aPinned && !bPinned) {
        b.x -= dx * correction;
        b.y -= dy * correction;
      } else if (!aPinned && bPinned) {
        a.x += dx * correction;
        a.y += dy * correction;
      }
    }
  }

  recoverPose() {
    const pelvis = this.points.pelvis;
    const neck = this.points.neck;
    const angle = Math.atan2(neck.y - pelvis.y, neck.x - pelvis.x) - Math.PI / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const age = performance.now() - this.lastInteraction;
    const recovery = clamp((age - 180) / 1200, 0, 1);
    for (const [name, point] of Object.entries(this.points)) {
      if (this.isPinned(name) || name === 'neck') continue;
      const rest = this.rest[name];
      const targetX = this.anchor.x + rest.x * cos - rest.y * sin;
      const targetY = this.anchor.y + rest.x * sin + rest.y * cos;
      const strength = ARM_POINTS.has(name) ? .004 + recovery * .018 : .018 + recovery * .045;
      point.x += (targetX - point.x) * strength;
      point.y += (targetY - point.y) * strength;
    }
  }

  limitSwing() {
    const pelvis = this.points.pelvis;
    const neck = this.points.neck;
    const angle = Math.atan2(neck.y - pelvis.y, neck.x - pelvis.x) - Math.PI / 2;
    const limited = clamp(angle, -.68, .68);
    const correction = limited - angle;
    if (Math.abs(correction) > .0001) {
      const cos = Math.cos(correction);
      const sin = Math.sin(correction);
      for (const [name, point] of Object.entries(this.points)) {
        if (name === 'pelvis') continue;
        const x = point.x - this.anchor.x;
        const y = point.y - this.anchor.y;
        const oldX = point.oldX - this.anchor.x;
        const oldY = point.oldY - this.anchor.y;
        point.x = this.anchor.x + x * cos - y * sin;
        point.y = this.anchor.y + x * sin + y * cos;
        point.oldX = this.anchor.x + oldX * cos - oldY * sin;
        point.oldY = this.anchor.y + oldX * sin + oldY * cos;
      }
    }

    const restoringAngle = clamp(limited, -.5, .5) * -.0035;
    const cos = Math.cos(restoringAngle);
    const sin = Math.sin(restoringAngle);
    for (const [name, point] of Object.entries(this.points)) {
      if (name === 'pelvis' || this.drag?.name === name) continue;
      const x = point.x - this.anchor.x;
      const y = point.y - this.anchor.y;
      point.x = this.anchor.x + x * cos - y * sin;
      point.y = this.anchor.y + x * sin + y * cos;
    }
  }

  simulate() {
    this.updateRevealSpring();
    this.integrate();
    for (let iteration = 0; iteration < 9; iteration += 1) {
      this.solveConstraints();
      this.recoverPose();
      this.pinPoints();
    }
    this.limitSwing();
    this.pinPoints();
  }

  drawPart(name) {
    const part = PARTS[name];
    const image = name === 'head' ? this.currentHeadImage() : this.assets[name];
    const a = this.points[part.a];
    const b = this.points[part.b];
    const sourceAngle = Math.atan2(part.ab[1] - part.aa[1], part.ab[0] - part.aa[0]);
    const targetAngle = Math.atan2(b.y - a.y, b.x - a.x);
    const sourceLength = Math.hypot(part.ab[0] - part.aa[0], part.ab[1] - part.aa[1]) || 1;
    const targetLength = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const scale = name === 'head' ? targetLength / sourceLength : this.scale;
    this.ctx.save();
    this.ctx.translate(a.x, a.y + this.revealOffset);
    this.ctx.rotate(targetAngle - sourceAngle);
    this.ctx.scale(scale, scale);
    this.ctx.drawImage(image, -part.aa[0], -part.aa[1]);
    this.ctx.restore();
  }

  draw() {
    if (!this.assets || !this.width || !this.height) return;
    this.ctx.clearRect(0, 0, this.width, this.height);
    Object.keys(PARTS).sort((a, b) => PARTS[a].z - PARTS[b].z).forEach((name) => this.drawPart(name));
  }

  currentHeadImage() {
    const face = performance.now() < this.faceUntil ? 'pain' : this.blinkClosed ? 'closed' : 'open';
    this.scene.dataset.ragdollFace = face;
    if (face === 'pain') return this.assets.headPain;
    return face === 'closed' ? this.assets.headClosed : this.assets.head;
  }

  showPain(duration) {
    const now = performance.now();
    this.faceUntil = Math.max(this.faceUntil, now + duration);
    this.blinkClosed = false;
    clearTimeout(this.faceTimer);
    clearTimeout(this.blinkTimer);
    this.draw();
    this.faceTimer = setTimeout(() => {
      this.faceUntil = 0;
      this.draw();
      this.scheduleBlink();
    }, this.faceUntil - now + 24);
  }

  scheduleBlink() {
    clearTimeout(this.blinkTimer);
    if (this.reduced || this.destroyed) return;
    this.blinkTimer = setTimeout(() => {
      if (!this.visible || this.revealProgress < .65 || performance.now() < this.faceUntil) {
        this.scheduleBlink();
        return;
      }
      this.blinkClosed = true;
      this.blinkCount += 1;
      this.scene.dataset.ragdollBlinkCount = String(this.blinkCount);
      this.draw();
      this.blinkTimer = setTimeout(() => {
        this.blinkClosed = false;
        this.draw();
        this.scheduleBlink();
      }, 125);
    }, 1500 + Math.random() * 2300);
  }

  tick(time) {
    if (!this.running || this.destroyed) return;
    if (!this.lastTime) this.lastTime = time;
    this.accumulator += Math.min(50, time - this.lastTime);
    this.lastTime = time;
    while (this.accumulator >= FIXED_STEP) {
      this.simulate();
      this.accumulator -= FIXED_STEP;
    }
    this.draw();
    const speed = Object.entries(this.points).reduce((maximum, [name, point]) => {
      if (name === 'pelvis') return maximum;
      return Math.max(maximum, Math.hypot(point.x - point.oldX, point.y - point.oldY));
    }, 0);
    const revealSettled = Math.abs(this.revealTargetOffset - this.revealOffset) < .08 && Math.abs(this.revealVelocity) < .08;
    this.stillFrames = !this.drag && revealSettled && speed < .045 && performance.now() - this.lastInteraction > 1100 ? this.stillFrames + 1 : 0;
    if (this.stillFrames > 75) {
      this.stop();
      this.scene.dataset.ragdollState = 'settled';
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
  }

  wake() {
    const revealMoving = Math.abs(this.revealTargetOffset - this.revealOffset) > .08 || Math.abs(this.revealVelocity) > .08;
    if (this.running || this.reduced || !this.visible || (!revealMoving && this.revealProgress <= .02) || !this.desktop.matches) return;
    this.running = true;
    this.lastTime = 0;
    this.accumulator = 0;
    this.stillFrames = 0;
    this.scene.dataset.ragdollState = 'running';
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.running = false;
    this.lastTime = 0;
    this.accumulator = 0;
  }
}

document.querySelectorAll('[data-collaboration-ragdoll]').forEach((scene) => {
  if (scene.dataset.ragdollReady === 'true') return;
  scene.dataset.ragdollReady = 'true';
  new CollaborationRagdoll(scene).init();
});


