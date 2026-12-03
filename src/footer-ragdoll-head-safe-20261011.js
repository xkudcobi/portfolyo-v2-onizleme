import { createRagdollTouchSurface } from './ragdoll-touch.js?v=20261008-02';
import {
  CHARACTER_SIZE as SOURCE_SIZE,
  CHARACTER_POINTS as SOURCE_POINTS,
  CHARACTER_PARTS as PARTS,
  CHARACTER_FACES,
  characterDistance
} from './character-rig.js';

const brand = getComputedStyle(document.documentElement);
const RED = brand.getPropertyValue("--brand-red").trim();
const INK = brand.getPropertyValue("--brand-ink").trim();
const HEAD_IDLE_URL = CHARACTER_FACES.idleAnimation;
const HEAD_HIT_URL = CHARACTER_FACES.impact;
const TORSO_HALF_WIDTH = characterDistance("shoulderL", "shoulderR") * (110 / 278);

const CONSTRAINTS = [
  ["neck", "pelvis", 0.995],
  ["shoulderL", "shoulderR", 0.995],
  ["shoulderL", "neck", 0.985],
  ["shoulderR", "neck", 0.985],
  ["shoulderL", "pelvis", 0.86],
  ["shoulderR", "pelvis", 0.86],
  ["shoulderL", "hipL", 0.92],
  ["shoulderR", "hipR", 0.92],
  ["hipL", "hipR", 0.995],
  ["hipL", "pelvis", 0.99],
  ["hipR", "pelvis", 0.99],
  ["headTop", "headCenter", 0.995],
  ["headCenter", "neck", 0.995],
  ["headTop", "neck", 0.72],
  ["shoulderL", "elbowL", 0.99],
  ["elbowL", "wristL", 0.99],
  ["wristL", "handL", 0.96],
  ["shoulderR", "elbowR", 0.99],
  ["elbowR", "wristR", 0.99],
  ["wristR", "handR", 0.96],
  ["hipL", "kneeL", 0.99],
  ["kneeL", "ankleL", 0.99],
  ["ankleL", "footL", 0.96],
  ["hipR", "kneeR", 0.99],
  ["kneeR", "ankleR", 0.99],
  ["ankleR", "footR", 0.96]
].map(([a, b, stiff]) => ({ a, b, length: characterDistance(a, b), stiff }));

const SEGMENTS = [...new Map(
  Object.values(PARTS).map((part) => {
    const key = [part.pointA, part.pointB].sort().join(":");
    return [key, [part.pointA, part.pointB]];
  })
).values()];

const DESKTOP_CIRCLES = [
  { x: 0.23, y: 0.13, r: 0.105 },
  { x: 0.79, y: 0.28, r: 0.225 },
  { x: -0.015, y: 0.47, r: 0.072 },
  { x: 0.39, y: 0.58, r: 0.115 },
  { x: 0.54, y: 0.78, r: 0.057 },
  { x: 0.80, y: 1.07, r: 0.235 }
];

const MOBILE_CIRCLES = [
  { x: 1.01, y: 0.17, r: 0.245 },
  { x: 0.16, y: 0.34, r: 0.085 },
  { x: 0.68, y: 0.56, r: 0.205 },
  { x: 0.28, y: 0.82, r: 0.155 }
];

const DESKTOP_RADIUS_PROFILE = [0.055, 0.078, 0.108, 0.15, 0.205, 0.245];
const MOBILE_RADIUS_PROFILE = [0.085, 0.15, 0.205, 0.25];
const CORE_POINTS = ["neck", "shoulderL", "shoulderR", "pelvis", "hipL", "hipR", "kneeL", "kneeR"];
const RECOVERY_DELAY = 200;
const RECOVERY_RAMP = 800;
const RELAXED_SEGMENTS = [
  ["shoulderL", "elbowL", -0.34, 0.94],
  ["shoulderR", "elbowR", 0.34, 0.94],
  ["elbowL", "wristL", -0.08, 0.997],
  ["elbowR", "wristR", 0.08, 0.997],
  ["wristL", "handL", -0.18, 0.984],
  ["wristR", "handR", 0.18, 0.984],
  ["hipL", "kneeL", -0.14, 0.99],
  ["hipR", "kneeR", 0.14, 0.99],
  ["kneeL", "ankleL", -0.06, 0.998],
  ["kneeR", "ankleR", 0.06, 0.998],
  ["ankleL", "footL", -0.42, 0.907],
  ["ankleR", "footR", 0.42, 0.907]
].map(([parent, child, x, y]) => [parent, child, x, y, characterDistance(parent, child)]);
const JOINT_LIMITS = [
  ["shoulderL", "elbowL", "wristL", -0.08, 0.997, 52],
  ["shoulderR", "elbowR", "wristR", 0.08, 0.997, 52],
  ["hipL", "kneeL", "ankleL", -0.06, 0.998, 68],
  ["hipR", "kneeR", "ankleR", 0.06, 0.998, 68]
];
const TORSO_EXCLUSIONS = [
  ["elbowL", -1, 0.78], ["wristL", -1, 0.94], ["handL", -1, 1.06],
  ["elbowR", 1, 0.78], ["wristR", 1, 0.94], ["handR", 1, 1.06],
  ["kneeL", -1, 0.72], ["ankleL", -1, 0.88], ["footL", -1, 1.0],
  ["kneeR", 1, 0.72], ["ankleR", 1, 0.88], ["footR", 1, 1.0]
];

const IMPACT_FACE_MIN_SPEED = 1.8;
const IMPACT_FACE_DURATION = 160;
const FIXED_STEP = 1000 / 60;
const SOLVER_FPS = 60;
const INITIAL_FALL_SPEED = 0.42;
const FALL_ACCELERATION = 2.1;
const MAX_FALL_SPEED = 1.7;
const POINTER_HISTORY_MS = 110;
const DRAG_MAX_PHYSICS_SPEED = 3;
const MAX_THROW_SPEED = 4.8;
const THROW_TRANSLATION_GAIN = 0.86;
const THROW_LOCAL_GAIN = 0.30;
const THROW_DAMPING_HALF_LIFE = 1.55;
const MAX_PHYSICS_SUBSTEPS = 10;
const CAMERA_RESUME_MS = 260;
const DRAG_CAMERA_DEAD_ZONE_X = 0.12;
const DRAG_CAMERA_DEAD_ZONE_Y = 0.09;
const DRAG_CAMERA_MAX_SPEED = 0.28;
const DRAG_CAMERA_RESPONSE = 2.10;
const DRAG_CAMERA_INITIAL_FOLLOW = 0.10;
const DRAG_CENTER_SMOOTHING = 0.11;
const DRAG_VELOCITY_SMOOTHING = 0.14;
const HIT_TARGETS = [
  { name: "head", a: "neck", b: "headTop", radius: 102 },
  { name: "torso", a: "neck", b: "pelvis", radius: 145 },
  { name: "upperArmL", a: "shoulderL", b: "elbowL", radius: 58 },
  { name: "upperArmR", a: "shoulderR", b: "elbowR", radius: 58 },
  { name: "foreArmL", a: "elbowL", b: "wristL", radius: 46 },
  { name: "foreArmR", a: "elbowR", b: "wristR", radius: 46 },
  { name: "handL", a: "wristL", b: "handL", radius: 48 },
  { name: "handR", a: "wristR", b: "handR", radius: 48 },
  { name: "thighL", a: "hipL", b: "kneeL", radius: 78 },
  { name: "thighR", a: "hipR", b: "kneeR", radius: 78 },
  { name: "shinL", a: "kneeL", b: "ankleL", radius: 64 },
  { name: "shinR", a: "kneeR", b: "ankleR", radius: 64 },
  { name: "footL", a: "ankleL", b: "footL", radius: 62 },
  { name: "footR", a: "ankleR", b: "footR", radius: 62 }
];
const DESKTOP_DIRECTIONAL_LANES = [-1.05, -0.64, -0.28, 0.20, 0.62, 1.04];
const MOBILE_DIRECTIONAL_LANES = [-0.96, -0.38, 0.34, 0.96];

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Unable to load ${src}`));
    image.src = src;
  });
}

let assetsPromise;
const loadAssets = () => assetsPromise ||= Promise.all([
  ...Object.entries(PARTS).map(([name, part]) => loadImage(part.src).then((image) => [name, image])),
  loadImage(HEAD_HIT_URL).then((image) => ["headHit", image])
]).then((entries) => Object.fromEntries(entries));

export class FooterRagdoll {
  constructor(scene) {
    this.scene = scene;
    this.footer = scene.closest(".site-footer");
    this.cover = this.footer?.previousElementSibling;
    if(this.footer)this.scene.style.visibility='hidden';
    this.canvas = document.createElement("canvas");
    this.canvas.className = "footer-ragdoll-canvas";
    this.canvas.setAttribute("aria-hidden", "true");
    this.head = document.createElement("img");
    this.head.className = "footer-ragdoll-head";
    this.head.alt = "";
    this.head.draggable = false;
    this.head.hidden = true;
    this.head.style.display = "none";
    this.head.src = HEAD_IDLE_URL;
    this.head.style.transformOrigin = "0 0";
    this.canvas.style.pointerEvents = "auto";
    this.canvas.style.touchAction = "pan-y";
    this.canvas.style.userSelect = "none";
    this.canvas.style.webkitUserSelect = "none";
    this.canvas.style.webkitTouchCallout = "none";
    this.scene.append(this.canvas, this.head);
    this.ctx = this.canvas.getContext("2d");
    this.points = {};
    this.circles = [];
    this.assets = null;
    this.width = 0;
    this.height = 0;
    this.dpr = 1;
    this.scale = 1;
    this.headerScale = 1;
    this.mobile = false;
    this.initialized = false;
    this.cameraX = 0;
    this.cameraY = 0;
    this.circleRecycleCount = 0;
    this.stallImpulseCount = 0;
    this.worldRebaseCount = 0;
    this.minSpawnLead = Infinity;
    this.lastImpactAt = -Infinity;
    this.recoveryLevel = 1;
    this.impactCount = 0;
    this.anatomyCorrectionCount = 0;
    this.bodyAxisX = { x: 1, y: 0 };
    this.stallFrames = 0;
    this.stallReferenceY = 0;
    this.frameCount = 0;
    this.randomState = (Math.floor(performance.now() * 1000) ^ 0x6d2b79f5) >>> 0;
    this.running = false;
    this.visible = false;
    this.relativeVisible = false;
    this.raf = 0;
    this.visibilityRaf = 0;
    this.resizeRaf = 0;
    this.lastTime = 0;
    this.accumulator = 0;
    this.hitUntil = 0;
    this.hitTimer = 0;
    this.headIsHit = false;
    this.headRenderAngle = null;
    this.drag = null;
    this.hoverPart = null;
    this.throwBoostUntil = 0;
    this.throwEnergyStartedAt = 0;
    this.throwEnergyUntil = 0;
    this.throwInitialSpeed = 0;
    this.throwMetrics = null;
    this.throwCount = 0;
    this.adaptiveSubsteps = 1;
    this.motionDirection = { x: 0, y: 1 };
    this.cameraResumeStartedAt = 0;
    this.cameraRecycleReady = true;
    this.cameraMode = "following";
    this.dragCameraCenterX = 0;
    this.dragCameraCenterY = 0;
    this.dragCameraVelocityX = 0;
    this.dragCameraVelocityY = 0;
    this.resumeCameraVelocityX = 0;
    this.resumeCameraVelocityY = 0;
    this.lastCameraMoveX = 0;
    this.lastCameraMoveY = 0;
    this.destroyed = false;
    this.reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    this.reduced = this.reducedQuery.matches;
    this.tick = this.tick.bind(this);
    this.requestVisibilityUpdate = this.requestVisibilityUpdate.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
    this.handlePageHide = this.handlePageHide.bind(this);
    this.handlePageShow = this.handlePageShow.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handlePointerCancel = this.handlePointerCancel.bind(this);
    this.handleLostPointerCapture = this.handleLostPointerCapture.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);
    this.destroy = this.destroy.bind(this);
    this.touchSurface = this.footer ? createRagdollTouchSurface(this.scene, HIT_TARGETS, this.handlePointerDown) : null;
  }

  async init() {
    this.scene.dataset.footerRagdollReady = "true";
    this.scene.dataset.footerRagdollState = "loading";
    this.setupLifecycle();
    if(!this.footer)await this.prepareAssets();
    else this.requestVisibilityUpdate();
  }

  async prepareAssets() {
    if(this.assetsLoading||this.assets||this.destroyed)return;
    this.assetsLoading=true;
    try {
      this.assets = await loadAssets();
    } catch (error) {
      this.scene.dataset.footerRagdollState = "error";
      console.error(error);
      return;
    }

    if (this.destroyed) return;
    this.resize();
    this.requestVisibilityUpdate();
  }

  setupLifecycle() {
    this.resizeObserver = new ResizeObserver(() => {
      if (this.resizeRaf) cancelAnimationFrame(this.resizeRaf);
      this.resizeRaf = requestAnimationFrame(() => {
        this.resizeRaf = 0;
        this.resize();
      });
    });
    this.resizeObserver.observe(this.scene);

    this.intersectionObserver = new IntersectionObserver((entries) => {
      this.relativeVisible = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio > 0);
      this.requestVisibilityUpdate();
    }, { threshold: [0, 0.01, 0.25] });
    this.intersectionObserver.observe(this.scene);

    window.addEventListener("scroll", this.requestVisibilityUpdate, { passive: true });
    window.addEventListener("resize", this.requestVisibilityUpdate, { passive: true });
    document.addEventListener("visibilitychange", this.handleVisibilityChange);
    window.addEventListener("pagehide", this.handlePageHide);
    window.addEventListener("pageshow", this.handlePageShow);
    this.bodyObserver=new MutationObserver(this.requestVisibilityUpdate);
    this.bodyObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
    this.canvas.addEventListener("pointerdown", this.handlePointerDown, { passive: false });
    this.canvas.addEventListener("pointermove", this.handlePointerMove, { passive: false });
    this.canvas.addEventListener("pointerup", this.handlePointerUp, { passive: false });
    this.canvas.addEventListener("pointercancel", this.handlePointerCancel, { passive: false });
    this.canvas.addEventListener("lostpointercapture", this.handleLostPointerCapture);
    this.canvas.addEventListener("pointerleave", this.handlePointerLeave);

    this.handleReducedChange = (event) => {
      this.reduced = event.matches;
      this.resize(true);
      this.requestVisibilityUpdate();
    };
    if (this.reducedQuery.addEventListener) {
      this.reducedQuery.addEventListener("change", this.handleReducedChange);
    } else {
      this.reducedQuery.addListener(this.handleReducedChange);
    }
  }

  resize(force = false) {
    const rect = this.scene.getBoundingClientRect();
    const width = Math.max(0, Math.round(rect.width));
    const height = Math.max(0, Math.round(rect.height));
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, window.matchMedia('(any-pointer: coarse)').matches ? 1.5 : 2);

    if (!this.assets || width < 2 || height < 2) return;
    if (!force && width === this.width && height === this.height && mobile === this.mobile && dpr === this.dpr) return;

    const previous = {
      width: this.width,
      height: this.height,
      scale: this.scale,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      mobile: this.mobile
    };

    if (this.drag && (force || previous.mobile !== mobile)) this.cancelGrab(true);

    this.width = width;
    this.height = height;
    this.mobile = mobile;
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.round(width * dpr));
    this.canvas.height = Math.max(1, Math.round(height * dpr));
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.headerScale = mobile
      ? Math.min((height * 0.67) / SOURCE_SIZE.h, (width * 0.45) / SOURCE_SIZE.visualWidth, 0.90)
      : Math.min((height * 0.60) / SOURCE_SIZE.h, (width * 0.27) / SOURCE_SIZE.visualWidth, 0.90);
    this.scale = this.headerScale * (mobile ? 0.78 : 0.92);

    if (!this.initialized || force || previous.mobile !== mobile) {
      this.initializeWorld(this.reduced);
    } else {
      this.reflowWorld(previous);
    }

    this.scene.dataset.footerRagdollMode = mobile ? "mobile" : "desktop";
    this.scene.dataset.footerCircleCount = String(this.circles.length);
    this.scene.dataset.footerCirclePool = String(this.circles.length);
    this.scene.dataset.footerWorldMode = "camera-follow";
    this.scene.dataset.footerBodyScale = this.scale.toFixed(4);
    this.scene.dataset.footerHeaderScale = this.headerScale.toFixed(4);
    this.scene.dataset.footerHeaderScaleRatio = (this.scale / this.headerScale).toFixed(2);
  }

  initializeWorld(staticPose = false) {
    this.cancelGrab(true);
    const offsetX = -SOURCE_SIZE.w * 0.5 * this.scale;
    const offsetY = -SOURCE_SIZE.h * 0.5 * this.scale;
    const initialVX = staticPose ? 0 : (this.random() - 0.5) * (this.mobile ? 0.5 : 0.8);
    const initialVY = staticPose ? 0 : (this.height * INITIAL_FALL_SPEED) / SOLVER_FPS;

    this.points = {};
    for (const [name, point] of Object.entries(SOURCE_POINTS)) {
      const x = offsetX + point[0] * this.scale;
      const y = offsetY + point[1] * this.scale;
      this.points[name] = {
        x,
        y,
        oldX: x - initialVX,
        oldY: y - initialVY
      };
    }

    const center = this.getCenter();
    this.cameraX = center.x - this.width * 0.50;
    this.cameraY = center.y - this.height * (this.mobile ? 0.46 : 0.47);
    this.circleRecycleCount = 0;
    this.stallImpulseCount = 0;
    this.worldRebaseCount = 0;
    this.minSpawnLead = Infinity;
    this.lastImpactAt = performance.now() - RECOVERY_DELAY - RECOVERY_RAMP;
    this.recoveryLevel = 1;
    this.impactCount = 0;
    this.anatomyCorrectionCount = 0;
    this.bodyAxisX = { x: 1, y: 0 };
    this.stallFrames = 0;
    this.stallReferenceY = center.y;
    this.frameCount = 0;
    this.createCircles();
    this.hitUntil = 0;
    this.headRenderAngle = null;
    this.throwBoostUntil = 0;
    this.throwEnergyStartedAt = 0;
    this.throwEnergyUntil = 0;
    this.throwInitialSpeed = 0;
    this.throwMetrics = null;
    this.throwCount = 0;
    this.adaptiveSubsteps = 1;
    this.motionDirection = { x: 0, y: 1 };
    this.cameraResumeStartedAt = 0;
    this.cameraRecycleReady = true;
    this.cameraMode = "following";
    this.dragCameraCenterX = center.x;
    this.dragCameraCenterY = center.y;
    this.dragCameraVelocityX = 0;
    this.dragCameraVelocityY = 0;
    this.resumeCameraVelocityX = 0;
    this.resumeCameraVelocityY = 0;
    this.lastCameraMoveX = 0;
    this.lastCameraMoveY = 0;
    this.hoverPart = null;
    this.canvas.style.cursor = "auto";
    this.canvas.style.touchAction = "pan-y";
    this.scene.dataset.footerGrabState = "idle";
    this.scene.dataset.footerGrabPart = "none";
    this.scene.dataset.footerHoverPart = "none";
    this.scene.dataset.footerCameraMode = "following";
    this.scene.dataset.footerCameraRamp = "1.000";
    this.setHeadHit(false);
    this.initialized = true;
    this.draw(staticPose);
  }

  reflowWorld(previous) {
    if (!previous.width || !previous.height || !previous.scale) {
      this.initializeWorld(this.reduced);
      return;
    }

    const centerBefore = this.getCenter();
    const screenCenterX = (centerBefore.x - previous.cameraX) / previous.width;
    const screenCenterY = (centerBefore.y - previous.cameraY) / previous.height;
    const scaleRatio = this.scale / previous.scale;
    const circleScale = Math.min(this.width, this.height) / Math.min(previous.width, previous.height);

    for (const point of Object.values(this.points)) {
      const velocityX = (point.x - point.oldX) * scaleRatio;
      const velocityY = (point.y - point.oldY) * scaleRatio;
      point.x = centerBefore.x + (point.x - centerBefore.x) * scaleRatio;
      point.y = centerBefore.y + (point.y - centerBefore.y) * scaleRatio;
      point.oldX = point.x - velocityX;
      point.oldY = point.y - velocityY;
    }

    const centerAfter = this.getCenter();
    this.cameraX = centerAfter.x - this.width * Math.max(0.36, Math.min(0.64, screenCenterX));
    this.cameraY = centerAfter.y - this.height * Math.max(0.34, Math.min(0.62, screenCenterY));

    for (const circle of this.circles) {
      const screenX = (circle.x - previous.cameraX) / previous.width;
      const screenY = (circle.y - previous.cameraY) / previous.height;
      circle.x = this.cameraX + screenX * this.width;
      circle.y = this.cameraY + screenY * this.height;
      circle.r *= circleScale;
    }

    this.stallReferenceY = centerAfter.y;
    this.draw(this.reduced);
  }

  createCircles() {
    const source = this.mobile ? MOBILE_CIRCLES : DESKTOP_CIRCLES;
    const base = Math.min(this.width, this.height);
    this.circles = source.map((circle, slot) => ({
      slot,
      recycles: 0,
      x: this.cameraX + circle.x * this.width,
      y: this.cameraY + circle.y * this.height,
      r: circle.r * base
    }));
  }

  random() {
    this.randomState = (Math.imul(this.randomState, 1664525) + 1013904223) >>> 0;
    return this.randomState / 4294967296;
  }

  getCenter() {
    let x = 0;
    let y = 0;
    for (const name of CORE_POINTS) {
      x += this.points[name].x;
      y += this.points[name].y;
    }
    return { x: x / CORE_POINTS.length, y: y / CORE_POINTS.length };
  }

  pointerToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = rect.width ? this.width / rect.width : 1;
    const scaleY = rect.height ? this.height / rect.height : 1;
    return {
      x: this.cameraX + (clientX - rect.left) * scaleX,
      y: this.cameraY + (clientY - rect.top) * scaleY
    };
  }

  hitTestRagdoll(clientX, clientY, pointerType = "mouse", touchPart = null) {
    if (!this.initialized || !this.assets || this.reduced) return null;
    const pointer = this.pointerToWorld(clientX, clientY);
    let best = null;

    for (const target of HIT_TARGETS) {
      if (touchPart && target.name !== touchPart) continue;
      const a = this.points[target.a];
      const b = this.points[target.b];
      const abX = b.x - a.x;
      const abY = b.y - a.y;
      const lengthSquared = abX * abX + abY * abY || 0.0001;
      const t = Math.max(0, Math.min(1, ((pointer.x - a.x) * abX + (pointer.y - a.y) * abY) / lengthSquared));
      const closestX = a.x + abX * t;
      const closestY = a.y + abY * t;
      const distance = Math.hypot(pointer.x - closestX, pointer.y - closestY);
      const radius = pointerType === "touch" ? Math.max(22, target.radius * this.scale + 8) : target.radius * this.scale;
      if (!touchPart && distance > radius) continue;
      const score = distance / Math.max(1, radius);
      if (!best || score < best.score) {
        best = {
          part: target.name,
          a: target.a,
          b: target.b,
          weightA: 1 - t,
          weightB: t,
          score
        };
      }
    }

    return best;
  }

  recordPointerSample(drag, clientX, clientY) {
    const time = performance.now();
    const world = this.pointerToWorld(clientX, clientY);
    drag.clientX = clientX;
    drag.clientY = clientY;
    drag.history.push({ x: clientX, y: clientY, worldX: world.x, worldY: world.y, time });
    const cutoff = time - POINTER_HISTORY_MS;
    while (drag.history.length > 2 && drag.history[0].time < cutoff) drag.history.shift();
    if (drag.history.length > 18) drag.history.splice(0, drag.history.length - 18);
  }

  handlePointerDown(event) {
    if (this.drag || !this.initialized || this.reduced || event.isPrimary === false) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const touchPart = event.target.closest?.('[data-ragdoll-part]')?.dataset.ragdollPart;
    const hit = this.hitTestRagdoll(event.clientX, event.clientY, event.pointerType, touchPart);
    if (!hit) return;

    event.preventDefault();
    const target = this.pointerToWorld(event.clientX, event.clientY);
    const center = this.getCenter();
    const timeStep = FIXED_STEP / 1000;
    const maximumVelocityX = this.width * DRAG_CAMERA_MAX_SPEED;
    const maximumVelocityY = this.height * DRAG_CAMERA_MAX_SPEED;
    this.drag = {
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      part: hit.part,
      a: hit.a,
      b: hit.b,
      weightA: hit.weightA,
      weightB: hit.weightB,
      clientX: event.clientX,
      clientY: event.clientY,
      targetX: target.x,
      targetY: target.y,
      frozenCameraX: this.cameraX,
      frozenCameraY: this.cameraY,
      recycleCountAtGrab: this.circleRecycleCount,
      history: []
    };
    this.cameraResumeStartedAt = 0;
    this.cameraRecycleReady = false;
    this.cameraMode = "drag-lag";
    this.dragCameraCenterX = center.x;
    this.dragCameraCenterY = center.y;
    this.dragCameraVelocityX = Math.max(
      -maximumVelocityX,
      Math.min(maximumVelocityX, this.lastCameraMoveX / timeStep * DRAG_CAMERA_INITIAL_FOLLOW)
    );
    this.dragCameraVelocityY = Math.max(
      -maximumVelocityY,
      Math.min(maximumVelocityY, this.lastCameraMoveY / timeStep * DRAG_CAMERA_INITIAL_FOLLOW)
    );
    this.resumeCameraVelocityX = 0;
    this.resumeCameraVelocityY = 0;
    this.scene.dataset.footerCameraMode = "drag-lag";
    this.scene.dataset.footerCameraRamp = "0.000";
    this.recordPointerSample(this.drag, event.clientX, event.clientY);
    this.lastImpactAt = performance.now();
    this.recoveryLevel = 0;
    this.canvas.style.cursor = "grabbing";
    this.scene.dataset.footerGrabState = "grabbing";
    this.scene.dataset.footerGrabPart = hit.part;
    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail only if the pointer ended between hit-test and capture.
    }
    this.start();
  }

  handlePointerMove(event) {
    if (this.drag && event.pointerId === this.drag.pointerId) {
      event.preventDefault();
      this.recordPointerSample(this.drag, event.clientX, event.clientY);
      const target = this.pointerToWorld(event.clientX, event.clientY);
      this.drag.targetX = target.x;
      this.drag.targetY = target.y;
      return;
    }

    if (event.pointerType === "touch") return;
    const hit = this.hitTestRagdoll(event.clientX, event.clientY, event.pointerType);
    this.hoverPart = hit?.part || null;
    this.canvas.style.cursor = hit ? "grab" : "auto";
    this.scene.dataset.footerHoverPart = this.hoverPart || "none";
  }

  handlePointerUp(event) {
    if (!this.drag || event.pointerId !== this.drag.pointerId) return;
    event.preventDefault();
    this.recordPointerSample(this.drag, event.clientX, event.clientY);
    this.finishGrab(false);
  }

  handlePointerCancel(event) {
    if (!this.drag || event.pointerId !== this.drag.pointerId) return;
    this.finishGrab(true);
  }

  handleLostPointerCapture(event) {
    if (!this.drag || event.pointerId !== this.drag.pointerId) return;
    this.finishGrab(true);
  }

  handlePointerLeave() {
    if (this.drag) return;
    this.hoverPart = null;
    this.canvas.style.cursor = "auto";
    this.scene.dataset.footerHoverPart = "none";
  }

  finishGrab(cancelled) {
    if (!this.drag) return;
    const drag = this.drag;
    this.drag = null;
    this.canvas.style.cursor = "auto";
    this.canvas.style.touchAction = "pan-y";
    this.scene.dataset.footerGrabState = "idle";
    this.scene.dataset.footerGrabPart = "none";

    if (!cancelled) this.applyThrowImpulse(drag);
    this.scene.dataset.footerGrabCameraDrift = Math.hypot(
      this.cameraX - drag.frozenCameraX,
      this.cameraY - drag.frozenCameraY
    ).toFixed(3);
    this.scene.dataset.footerGrabRecycleDelta = String(
      this.circleRecycleCount - drag.recycleCountAtGrab
    );
    this.cameraResumeStartedAt = performance.now();
    this.cameraRecycleReady = false;
    this.cameraMode = "resuming";
    this.resumeCameraVelocityX = this.dragCameraVelocityX;
    this.resumeCameraVelocityY = this.dragCameraVelocityY;
    this.scene.dataset.footerCameraMode = "resuming";
    this.scene.dataset.footerCameraRamp = "0.000";
    this.lastImpactAt = performance.now();
    this.recoveryLevel = 0;

    try {
      if (this.canvas.hasPointerCapture(drag.pointerId)) this.canvas.releasePointerCapture(drag.pointerId);
    } catch {
      // The browser may already have released capture after pointercancel.
    }
  }

  cancelGrab(cancelled = true) {
    if (this.drag) this.finishGrab(cancelled);
  }

  applyThrowImpulse(drag) {
    const history = drag.history;
    if (history.length < 2) return;
    const last = history[history.length - 1];
    let first = history[0];
    for (let index = history.length - 2; index >= 0; index -= 1) {
      if (last.time - history[index].time >= 80) {
        first = history[index];
        break;
      }
    }
    const elapsed = Math.max(16, last.time - first.time);
    let velocityX = (last.worldX - first.worldX) / elapsed;
    let velocityY = (last.worldY - first.worldY) / elapsed;
    const maximum = (this.height * MAX_THROW_SPEED) / 1000;
    const speed = Math.hypot(velocityX, velocityY);
    if (speed > maximum) {
      velocityX = velocityX / speed * maximum;
      velocityY = velocityY / speed * maximum;
    }

    const pointerSpeed = Math.hypot(velocityX, velocityY) * 1000;
    const impulseX = velocityX * FIXED_STEP;
    const impulseY = velocityY * FIXED_STEP;
    if (!Number.isFinite(pointerSpeed) || pointerSpeed < 0.001) return;

    const weights = Object.fromEntries(Object.keys(this.points).map((name) => [name, 0]));
    weights[drag.a] = Math.max(weights[drag.a], 0.58 + drag.weightA * 0.42);
    weights[drag.b] = Math.max(weights[drag.b], 0.58 + drag.weightB * 0.42);
    for (let pass = 0; pass < 4; pass += 1) {
      for (const constraint of CONSTRAINTS) {
        weights[constraint.b] = Math.max(weights[constraint.b], weights[constraint.a] * 0.68);
        weights[constraint.a] = Math.max(weights[constraint.a], weights[constraint.b] * 0.68);
      }
    }

    const pointNames = Object.keys(this.points);
    const localAverage = pointNames.reduce((sum, name) => sum + weights[name], 0) / pointNames.length;
    const maximumFrameSpeed = (this.height * MAX_THROW_SPEED) / SOLVER_FPS;
    const targetVelocityX = impulseX * THROW_TRANSLATION_GAIN;
    const targetVelocityY = impulseY * THROW_TRANSLATION_GAIN;
    const targetSpeed = Math.hypot(targetVelocityX, targetVelocityY);
    const relativeLimit = Math.max(0, maximumFrameSpeed - targetSpeed);
    const relativeVelocities = pointNames.map((name) => {
      const localWeight = weights[name] - localAverage;
      let x = impulseX * localWeight * THROW_LOCAL_GAIN;
      let y = impulseY * localWeight * THROW_LOCAL_GAIN;
      const speed = Math.hypot(x, y);
      if (speed > relativeLimit && speed > 0) {
        x = x / speed * relativeLimit;
        y = y / speed * relativeLimit;
      }
      return { name, x, y };
    });
    const relativeAverage = relativeVelocities.reduce(
      (average, velocity) => ({ x: average.x + velocity.x, y: average.y + velocity.y }),
      { x: 0, y: 0 }
    );
    relativeAverage.x /= relativeVelocities.length;
    relativeAverage.y /= relativeVelocities.length;
    let maximumRelativeSpeed = 0;
    for (const velocity of relativeVelocities) {
      velocity.x -= relativeAverage.x;
      velocity.y -= relativeAverage.y;
      maximumRelativeSpeed = Math.max(maximumRelativeSpeed, Math.hypot(velocity.x, velocity.y));
    }
    const relativeScale = maximumRelativeSpeed > relativeLimit && maximumRelativeSpeed > 0
      ? relativeLimit / maximumRelativeSpeed
      : 1;
    for (const velocity of relativeVelocities) {
      const point = this.points[velocity.name];
      const nextVX = targetVelocityX + velocity.x * relativeScale;
      const nextVY = targetVelocityY + velocity.y * relativeScale;
      point.oldX = point.x - nextVX;
      point.oldY = point.y - nextVY;
    }

    const now = performance.now();
    const releasedBodyVelocity = this.getBodyVelocityPxPerSecond();
    const bodySpeed = Math.hypot(releasedBodyVelocity.x, releasedBodyVelocity.y);
    const bodySpeedInFooterHeights = bodySpeed / this.height;
    const decayToFallSpeed = bodySpeedInFooterHeights > MAX_FALL_SPEED
      ? THROW_DAMPING_HALF_LIFE * Math.log2(bodySpeedInFooterHeights / MAX_FALL_SPEED)
      : 0;
    this.throwBoostUntil = now + Math.max(800, decayToFallSpeed * 1000);
    this.throwEnergyStartedAt = now;
    this.throwEnergyUntil = now + THROW_DAMPING_HALF_LIFE * 3 * 1000;
    this.throwInitialSpeed = Math.min(
      MAX_THROW_SPEED,
      Math.max(bodySpeedInFooterHeights, pointerSpeed / this.height)
    );
    this.throwMetrics = {
      startedAt: now,
      impactCount: this.impactCount,
      maxSpeed: bodySpeed,
      maxSubsteps: 1,
      samples: { 100: null, 500: null, 1000: null }
    };
    this.scene.dataset.footerThrowPointerSpeed = pointerSpeed.toFixed(2);
    this.scene.dataset.footerThrowBodySpeedInitial = bodySpeed.toFixed(2);
    this.scene.dataset.footerThrowVelocityRatio = (bodySpeed / pointerSpeed).toFixed(3);
    this.scene.dataset.footerThrowSpeed100 = "pending";
    this.scene.dataset.footerThrowSpeed500 = "pending";
    this.scene.dataset.footerThrowSpeed1000 = "pending";
    this.scene.dataset.footerThrowMaxSpeed = bodySpeed.toFixed(2);
    this.scene.dataset.footerThrowMaxSubsteps = "1";
    this.scene.dataset.footerThrowImpactDelta = "0";
    this.throwCount += 1;
  }

  refreshGrabTarget() {
    if (!this.drag) return;
    const target = this.pointerToWorld(this.drag.clientX, this.drag.clientY);
    this.drag.targetX = target.x;
    this.drag.targetY = target.y;
  }

  applyGrabConstraint() {
    if (!this.drag) return;
    const a = this.points[this.drag.a];
    const b = this.points[this.drag.b];
    if (!a || !b) return;
    const weightA = this.drag.weightA;
    const weightB = this.drag.weightB;
    const grabX = a.x * weightA + b.x * weightB;
    const grabY = a.y * weightA + b.y * weightB;
    const dx = this.drag.targetX - grabX;
    const dy = this.drag.targetY - grabY;
    const distance = Math.hypot(dx, dy);
    if (distance < 0.001) return;
    const maximum = Math.max(3, this.scale * 20);
    const correction = Math.min(distance * 0.30, maximum);
    const correctionX = dx / distance * correction;
    const correctionY = dy / distance * correction;
    const denominator = weightA * weightA + weightB * weightB || 1;
    const moveA = weightA / denominator;
    const moveB = weightB / denominator;

    a.x += correctionX * moveA;
    a.y += correctionY * moveA;
    a.oldX += correctionX * moveA * 0.68;
    a.oldY += correctionY * moveA * 0.68;
    if (b !== a) {
      b.x += correctionX * moveB;
      b.y += correctionY * moveB;
      b.oldX += correctionX * moveB * 0.68;
      b.oldY += correctionY * moveB * 0.68;
    }
  }

  getGestureSpeedPerFrame() {
    if (!this.drag || this.drag.history.length < 2) return 0;
    const first = this.drag.history[0];
    const last = this.drag.history[this.drag.history.length - 1];
    const elapsed = Math.max(16, last.time - first.time);
    return Math.hypot(last.x - first.x, last.y - first.y) / elapsed * FIXED_STEP;
  }

  getAdaptiveSubsteps() {
    let maximumSpeed = this.getGestureSpeedPerFrame();
    for (const point of Object.values(this.points)) {
      maximumSpeed = Math.max(maximumSpeed, Math.hypot(point.x - point.oldX, point.y - point.oldY));
    }
    const threshold = Math.max(26, this.scale * 72);
    if (maximumSpeed <= threshold) return 1;
    const increment = Math.max(8, this.scale * 24);
    return Math.min(MAX_PHYSICS_SUBSTEPS, 1 + Math.ceil((maximumSpeed - threshold) / increment));
  }

  scaleVelocityState(factor) {
    for (const point of Object.values(this.points)) {
      point.oldX = point.x - (point.x - point.oldX) * factor;
      point.oldY = point.y - (point.y - point.oldY) * factor;
    }
  }

  getBodyVelocityPxPerSecond() {
    let velocityX = 0;
    let velocityY = 0;
    const points = Object.values(this.points);
    for (const point of points) {
      velocityX += point.x - point.oldX;
      velocityY += point.y - point.oldY;
    }
    return {
      x: velocityX / points.length * SOLVER_FPS,
      y: velocityY / points.length * SOLVER_FPS
    };
  }

  updateThrowDiagnostics() {
    if (!this.throwMetrics) return;
    const elapsed = performance.now() - this.throwMetrics.startedAt;
    const velocity = this.getBodyVelocityPxPerSecond();
    const speed = Math.hypot(velocity.x, velocity.y);
    if (elapsed <= 1100) this.throwMetrics.maxSpeed = Math.max(this.throwMetrics.maxSpeed, speed);
    this.throwMetrics.maxSubsteps = Math.max(this.throwMetrics.maxSubsteps, this.adaptiveSubsteps);

    for (const sampleTime of [100, 500, 1000]) {
      if (this.throwMetrics.samples[sampleTime] !== null || elapsed < sampleTime) continue;
      this.throwMetrics.samples[sampleTime] = speed;
      this.scene.dataset[`footerThrowSpeed${sampleTime}`] = speed.toFixed(2);
    }

    this.scene.dataset.footerThrowMaxSpeed = this.throwMetrics.maxSpeed.toFixed(2);
    this.scene.dataset.footerThrowMaxSubsteps = String(this.throwMetrics.maxSubsteps);
    this.scene.dataset.footerThrowImpactDelta = String(this.impactCount - this.throwMetrics.impactCount);
  }

  updateMotionDirection() {
    let velocityX = 0;
    let velocityY = 0;
    for (const name of CORE_POINTS) {
      const point = this.points[name];
      velocityX += point.x - point.oldX;
      velocityY += point.y - point.oldY;
    }
    velocityX /= CORE_POINTS.length;
    velocityY /= CORE_POINTS.length;
    const speed = Math.hypot(velocityX, velocityY);
    const targetX = speed > 0.45 ? velocityX / speed : 0;
    const targetY = speed > 0.45 ? velocityY / speed : 1;
    const blend = speed > 0.45 ? 0.24 : 0.10;
    const mixedX = this.motionDirection.x * (1 - blend) + targetX * blend;
    const mixedY = this.motionDirection.y * (1 - blend) + targetY * blend;
    const mixedLength = Math.hypot(mixedX, mixedY) || 1;
    this.motionDirection = { x: mixedX / mixedLength, y: mixedY / mixedLength };
    return this.motionDirection;
  }

  integrate(timeScale = 1) {
    const gravity = (this.height * FALL_ACCELERATION) / (SOLVER_FPS * SOLVER_FPS) * timeScale * timeScale;
    const now = performance.now();
    const throwActive = !this.drag && now < this.throwEnergyUntil;
    const elapsedThrowSeconds = Math.max(0, (now - this.throwEnergyStartedAt) / 1000);
    const throwDecay = Math.pow(0.5, elapsedThrowSeconds / THROW_DAMPING_HALF_LIFE);
    const throwSpeedLimit = Math.max(MAX_FALL_SPEED, this.throwInitialSpeed * throwDecay);
    const maximumSpeed = throwActive
      ? throwSpeedLimit
      : (this.drag ? DRAG_MAX_PHYSICS_SPEED : MAX_FALL_SPEED);
    const maximumFrameSpeed = (this.height * maximumSpeed) / SOLVER_FPS * timeScale;
    const elapsedStep = FIXED_STEP / 1000 * timeScale;
    const throwDamping = Math.pow(0.5, elapsedStep / THROW_DAMPING_HALF_LIFE);
    const lateralDamping = throwActive ? throwDamping : Math.pow(this.drag ? 0.982 : 0.96, timeScale);
    const verticalDamping = throwActive ? throwDamping : Math.pow(0.995, timeScale);

    for (const point of Object.values(this.points)) {
      const vx = (point.x - point.oldX) * lateralDamping;
      const vy = (point.y - point.oldY) * verticalDamping;
      let nextVX = vx;
      let nextVY = vy + gravity;
      if (throwActive) {
        const speed = Math.hypot(nextVX, nextVY);
        if (speed > maximumFrameSpeed) {
          nextVX = nextVX / speed * maximumFrameSpeed;
          nextVY = nextVY / speed * maximumFrameSpeed;
        }
      } else {
        nextVY = Math.min(nextVY, maximumFrameSpeed);
      }
      point.oldX = point.x;
      point.oldY = point.y;
      point.x += nextVX;
      point.y += nextVY;
    }
  }

  satisfyConstraints() {
    for (const constraint of CONSTRAINTS) {
      const a = this.points[constraint.a];
      const b = this.points[constraint.b];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distance = Math.hypot(dx, dy) || 0.0001;
      const target = constraint.length * this.scale;
      const force = ((distance - target) / distance) * 0.5 * constraint.stiff;
      const ox = dx * force;
      const oy = dy * force;
      a.x += ox;
      a.y += oy;
      b.x -= ox;
      b.y -= oy;
    }
  }

  collideCircles(withBounce) {
    const particleRadius = Math.max(2.4, this.scale * 10);
    const segmentRadius = Math.max(2.1, this.scale * 8);

    for (const circle of this.circles) {
      for (const point of Object.values(this.points)) {
        let dx = point.x - circle.x;
        let dy = point.y - circle.y;
        let distance = Math.hypot(dx, dy);
        const minimum = circle.r + particleRadius;
        if (distance >= minimum) continue;
        if (!distance) {
          dx = 0.001;
          dy = -1;
          distance = 1;
        }
        const nx = dx / distance;
        const ny = dy / distance;
        const penetration = minimum - distance;
        const vx = point.x - point.oldX;
        const vy = point.y - point.oldY;
        point.x += nx * penetration;
        point.y += ny * penetration;

        if (withBounce) {
          const speed = Math.hypot(vx, vy);
          const normalVelocity = vx * nx + vy * ny;
          if (normalVelocity < 0) {
            const bounce = 0.28;
            const nextVX = vx - (1 + bounce) * normalVelocity * nx;
            const nextVY = vy - (1 + bounce) * normalVelocity * ny;
            point.oldX = point.x - nextVX * 0.82;
            point.oldY = point.y - nextVY * 0.82;
          }
          if (speed > 1.8) this.registerImpact(speed);
          this.triggerImpactFace(-normalVelocity * this.adaptiveSubsteps);
        }
      }

      for (const [aName, bName] of SEGMENTS) {
        const a = this.points[aName];
        const b = this.points[bName];
        const abX = b.x - a.x;
        const abY = b.y - a.y;
        const lengthSquared = abX * abX + abY * abY || 0.0001;
        const t = Math.max(0, Math.min(1, ((circle.x - a.x) * abX + (circle.y - a.y) * abY) / lengthSquared));
        const closestX = a.x + abX * t;
        const closestY = a.y + abY * t;
        let dx = closestX - circle.x;
        let dy = closestY - circle.y;
        let distance = Math.hypot(dx, dy);
        const minimum = circle.r + segmentRadius;
        if (distance >= minimum) continue;
        if (!distance) {
          dx = 0.001;
          dy = -1;
          distance = 1;
        }
        const nx = dx / distance;
        const ny = dy / distance;
        const penetration = (minimum - distance) * 0.68;
        if (withBounce) {
          const vx = (a.x - a.oldX) * (1 - t) + (b.x - b.oldX) * t;
          const vy = (a.y - a.oldY) * (1 - t) + (b.y - b.oldY) * t;
          this.triggerImpactFace(-(vx * nx + vy * ny) * this.adaptiveSubsteps);
        }
        a.x += nx * penetration * (1 - t);
        a.y += ny * penetration * (1 - t);
        b.x += nx * penetration * t;
        b.y += ny * penetration * t;
      }
    }
  }

  enforceHead() {
    const neck = this.points.neck;
    const center = this.points.headCenter;
    const top = this.points.headTop;
    const shoulderL = this.points.shoulderL;
    const shoulderR = this.points.shoulderR;
    const shoulderMidX = (shoulderL.x + shoulderR.x) * 0.5;
    const shoulderMidY = (shoulderL.y + shoulderR.y) * 0.5;
    const shoulderDX = shoulderR.x - shoulderL.x;
    const shoulderDY = shoulderR.y - shoulderL.y;
    const shoulderLength = Math.hypot(shoulderDX, shoulderDY) || 1;
    let downX = -shoulderDY / shoulderLength;
    let downY = shoulderDX / shoulderLength;
    if ((shoulderMidX - neck.x) * downX + (shoulderMidY - neck.y) * downY < 0) {
      downX *= -1;
      downY *= -1;
    }
    const centerOffset = (SOURCE_POINTS.neck[1] - SOURCE_POINTS.headCenter[1]) * this.scale;
    const topOffset = (SOURCE_POINTS.neck[1] - SOURCE_POINTS.headTop[1]) * this.scale;
    const lock = 0.24;
    center.x += (neck.x - downX * centerOffset - center.x) * lock;
    center.y += (neck.y - downY * centerOffset - center.y) * lock;
    top.x += (neck.x - downX * topOffset - top.x) * (lock + 0.04);
    top.y += (neck.y - downY * topOffset - top.y) * (lock + 0.04);
  }

  registerImpact(speed) {
    const now = performance.now();
    if (now - this.lastImpactAt > 80) this.impactCount += 1;
    this.lastImpactAt = now;
    this.recoveryLevel = Math.min(this.recoveryLevel, Math.max(0, 0.08 - speed * 0.012));
  }

  updateRecoveryLevel() {
    const age = performance.now() - this.lastImpactAt;
    if (age <= RECOVERY_DELAY) {
      this.recoveryLevel = 0;
      return this.recoveryLevel;
    }

    const progress = Math.max(0, Math.min(1, (age - RECOVERY_DELAY) / RECOVERY_RAMP));
    this.recoveryLevel = progress * progress * (3 - 2 * progress);
    return this.recoveryLevel;
  }

  getBodyAxes() {
    const neck = this.points.neck;
    const pelvis = this.points.pelvis;
    const dx = pelvis.x - neck.x;
    const dy = pelvis.y - neck.y;
    const length = Math.hypot(dx, dy) || 1;
    const y = { x: dx / length, y: dy / length };
    let x = { x: y.y, y: -y.x };
    if (x.x * this.bodyAxisX.x + x.y * this.bodyAxisX.y < 0) {
      x = { x: -x.x, y: -x.y };
    }
    this.bodyAxisX = x;
    return { x, y, torsoLength: length };
  }

  shiftPoint(name, dx, dy) {
    const point = this.points[name];
    point.x += dx;
    point.y += dy;
    point.oldX += dx;
    point.oldY += dy;
    this.anatomyCorrectionCount += 1;
  }

  moveToward(name, targetX, targetY, strength, maxStep) {
    if (strength <= 0) return;
    const point = this.points[name];
    const dx = targetX - point.x;
    const dy = targetY - point.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 0.01) return;
    const step = Math.min(distance * strength, maxStep);
    this.shiftPoint(name, (dx / distance) * step, (dy / distance) * step);
  }

  relaxPairedAnchors(axes, recovery, maxStep) {
    const strength = 0.072 * recovery;
    const anchors = [
      ["shoulderL", "neck"], ["shoulderR", "neck"], ["hipL", "pelvis"], ["hipR", "pelvis"]
    ];

    for (const [name, originName] of anchors) {
      const origin = this.points[originName];
      const [sourceX, sourceY] = SOURCE_POINTS[name];
      const [originX, originY] = SOURCE_POINTS[originName];
      const localX = sourceX - originX;
      const localY = sourceY - originY;
      const targetX = origin.x + (axes.x.x * localX + axes.y.x * localY) * this.scale;
      const targetY = origin.y + (axes.x.y * localX + axes.y.y * localY) * this.scale;
      this.moveToward(name, targetX, targetY, strength, maxStep);
    }
  }

  relaxSegment(parentName, childName, localX, localY, sourceLength, axes, recovery, maxStep) {
    const parent = this.points[parentName];
    const directionLength = Math.hypot(localX, localY) || 1;
    const unitX = localX / directionLength;
    const unitY = localY / directionLength;
    const length = sourceLength * this.scale;
    const targetX = parent.x + (axes.x.x * unitX + axes.y.x * unitY) * length;
    const targetY = parent.y + (axes.x.y * unitX + axes.y.y * unitY) * length;
    this.moveToward(childName, targetX, targetY, 0.058 * recovery, maxStep);
  }

  enforceJointOpening(parentName, jointName, childName, localX, localY, minimumDegrees, axes, recovery, maxStep) {
    const parent = this.points[parentName];
    const joint = this.points[jointName];
    const child = this.points[childName];
    const parentX = parent.x - joint.x;
    const parentY = parent.y - joint.y;
    const childX = child.x - joint.x;
    const childY = child.y - joint.y;
    const parentLength = Math.hypot(parentX, parentY) || 1;
    const childLength = Math.hypot(childX, childY) || 1;
    const cosine = Math.max(-1, Math.min(1, (parentX * childX + parentY * childY) / (parentLength * childLength)));
    const angle = Math.acos(cosine) * 180 / Math.PI;
    if (angle >= minimumDegrees) return;

    const directionLength = Math.hypot(localX, localY) || 1;
    const unitX = localX / directionLength;
    const unitY = localY / directionLength;
    const targetX = joint.x + (axes.x.x * unitX + axes.y.x * unitY) * childLength;
    const targetY = joint.y + (axes.x.y * unitX + axes.y.y * unitY) * childLength;
    const deficit = Math.max(0, Math.min(1, (minimumDegrees - angle) / minimumDegrees));
    this.moveToward(childName, targetX, targetY, (0.025 + 0.07 * recovery) * deficit, maxStep);
  }

  separatePair(leftName, rightName, minimumDistance, axes, recovery, maxStep) {
    const left = this.points[leftName];
    const right = this.points[rightName];
    const projected = (right.x - left.x) * axes.x.x + (right.y - left.y) * axes.x.y;
    const minimum = minimumDistance * this.scale;
    if (projected >= minimum) return;

    const guard = 0.06 + 0.94 * recovery;
    const correction = Math.min((minimum - projected) * 0.035 * guard, maxStep * guard);
    this.shiftPoint(leftName, -axes.x.x * correction, -axes.x.y * correction);
    this.shiftPoint(rightName, axes.x.x * correction, axes.x.y * correction);
  }

  excludeLimbsFromTorso(axes, recovery, maxStep) {
    const neck = this.points.neck;
    const padding = 36 * this.scale;
    const guard = 0.08 + 0.92 * recovery;

    for (const [name, side, widthFactor] of TORSO_EXCLUSIONS) {
      const point = this.points[name];
      const offsetX = point.x - neck.x;
      const offsetY = point.y - neck.y;
      const localY = offsetX * axes.y.x + offsetY * axes.y.y;
      if (localY < -padding || localY > axes.torsoLength + padding) continue;

      const localX = offsetX * axes.x.x + offsetY * axes.x.y;
      const sideDistance = localX * side;
      const required = TORSO_HALF_WIDTH * widthFactor * this.scale;
      if (sideDistance >= required) continue;

      const correction = Math.min((required - sideDistance) * 0.045 * guard, maxStep * guard);
      this.shiftPoint(name, axes.x.x * side * correction, axes.x.y * side * correction);
    }
  }

  countTorsoIntrusions(axes = this.getBodyAxes()) {
    const neck = this.points.neck;
    const padding = 20 * this.scale;
    let intrusions = 0;

    for (const [name, side, widthFactor] of TORSO_EXCLUSIONS) {
      const point = this.points[name];
      const offsetX = point.x - neck.x;
      const offsetY = point.y - neck.y;
      const localY = offsetX * axes.y.x + offsetY * axes.y.y;
      if (localY < -padding || localY > axes.torsoLength + padding) continue;
      const localX = offsetX * axes.x.x + offsetY * axes.x.y;
      if (localX * side < TORSO_HALF_WIDTH * widthFactor * this.scale * 0.55) intrusions += 1;
    }
    return intrusions;
  }

  applySoftAnatomy(recovery) {
    const axes = this.getBodyAxes();
    const maxStep = Math.max(0.24, this.scale * 1.35);
    this.relaxPairedAnchors(axes, recovery, maxStep);

    for (const segment of RELAXED_SEGMENTS) {
      this.relaxSegment(...segment, axes, recovery, maxStep);
    }
    for (const joint of JOINT_LIMITS) {
      this.enforceJointOpening(...joint, axes, recovery, maxStep);
    }

    this.separatePair("elbowL", "elbowR", 96, axes, recovery, maxStep);
    this.separatePair("wristL", "wristR", 112, axes, recovery, maxStep);
    this.separatePair("kneeL", "kneeR", 105, axes, recovery, maxStep);
    this.separatePair("ankleL", "ankleR", 120, axes, recovery, maxStep);
    this.separatePair("footL", "footR", 150, axes, recovery, maxStep);
    this.excludeLimbsFromTorso(axes, recovery, maxStep);
  }

  updateCamera(center) {
    const timeStep = FIXED_STEP / 1000;
    if (this.drag) {
      const centerBlend = 1 - Math.exp(-timeStep / DRAG_CENTER_SMOOTHING);
      this.dragCameraCenterX += (center.x - this.dragCameraCenterX) * centerBlend;
      this.dragCameraCenterY += (center.y - this.dragCameraCenterY) * centerBlend;

      const screenX = this.dragCameraCenterX - this.cameraX;
      const screenY = this.dragCameraCenterY - this.cameraY;
      const desiredX = this.width * 0.5;
      const desiredY = this.height * (this.mobile ? 0.46 : 0.47);
      const deadZoneX = this.width * DRAG_CAMERA_DEAD_ZONE_X;
      const deadZoneY = this.height * DRAG_CAMERA_DEAD_ZONE_Y;
      const offsetX = screenX - desiredX;
      const offsetY = screenY - desiredY;
      const excessX = Math.sign(offsetX) * Math.max(0, Math.abs(offsetX) - deadZoneX);
      const excessY = Math.sign(offsetY) * Math.max(0, Math.abs(offsetY) - deadZoneY);
      const maximumVelocityX = this.width * DRAG_CAMERA_MAX_SPEED;
      const maximumVelocityY = this.height * DRAG_CAMERA_MAX_SPEED;
      const targetVelocityX = Math.max(
        -maximumVelocityX,
        Math.min(maximumVelocityX, excessX * DRAG_CAMERA_RESPONSE)
      );
      const targetVelocityY = Math.max(
        -maximumVelocityY,
        Math.min(maximumVelocityY, excessY * DRAG_CAMERA_RESPONSE)
      );
      const velocityBlend = 1 - Math.exp(-timeStep / DRAG_VELOCITY_SMOOTHING);
      this.dragCameraVelocityX += (targetVelocityX - this.dragCameraVelocityX) * velocityBlend;
      this.dragCameraVelocityY += (targetVelocityY - this.dragCameraVelocityY) * velocityBlend;

      const moveX = this.dragCameraVelocityX * timeStep;
      const moveY = this.dragCameraVelocityY * timeStep;
      const movement = Math.hypot(moveX, moveY);
      const maximumMovement = Math.hypot(maximumVelocityX, maximumVelocityY) * timeStep || 1;
      this.cameraX += moveX;
      this.cameraY += moveY;
      this.lastCameraMoveX = moveX;
      this.lastCameraMoveY = moveY;
      this.cameraRecycleReady = movement > 0.01;
      this.cameraMode = "drag-lag";
      this.scene.dataset.footerCameraMode = "drag-lag";
      this.scene.dataset.footerCameraRamp = Math.min(1, movement / maximumMovement).toFixed(3);
      return movement;
    }

    const now = performance.now();
    const targetX = center.x - this.width * 0.50;
    const targetY = center.y - this.height * (this.mobile ? 0.46 : 0.47);
    const boosted = now < this.throwBoostUntil;
    const horizontalEase = boosted ? (this.mobile ? 0.34 : 0.30) : (this.mobile ? 0.10 : 0.08);
    const verticalEase = boosted ? 0.44 : 0.38;
    let ramp = 1;
    let moveX;
    let moveY;

    if (this.cameraResumeStartedAt) {
      const progress = Math.max(0, Math.min(1, (now - this.cameraResumeStartedAt) / CAMERA_RESUME_MS));
      ramp = progress * progress * (3 - 2 * progress);
      this.cameraMode = progress < 1 ? "resuming" : "following";
      moveX = this.resumeCameraVelocityX * timeStep * (1 - ramp)
        + (targetX - this.cameraX) * horizontalEase * ramp;
      moveY = this.resumeCameraVelocityY * timeStep * (1 - ramp)
        + (targetY - this.cameraY) * verticalEase * ramp;
      if (progress >= 1) {
        this.cameraResumeStartedAt = 0;
        this.resumeCameraVelocityX = 0;
        this.resumeCameraVelocityY = 0;
      }
    } else {
      this.cameraMode = "following";
      moveX = (targetX - this.cameraX) * horizontalEase;
      moveY = (targetY - this.cameraY) * verticalEase;
    }

    const movement = Math.hypot(moveX, moveY);
    this.cameraX += moveX;
    this.cameraY += moveY;
    this.lastCameraMoveX = moveX;
    this.lastCameraMoveY = moveY;
    this.cameraRecycleReady = movement > 0.01;
    this.scene.dataset.footerCameraMode = this.cameraMode;
    this.scene.dataset.footerCameraRamp = ramp.toFixed(3);
    return movement;
  }

  recycleCircles(direction, center) {
    const length = Math.hypot(direction.x, direction.y) || 1;
    const forward = { x: direction.x / length, y: direction.y / length };
    const cameraCenter = {
      x: this.cameraX + this.width * 0.5,
      y: this.cameraY + this.height * 0.5
    };
    const viewportExtent = Math.abs(forward.x) * this.width * 0.5 + Math.abs(forward.y) * this.height * 0.5;
    const recycleMargin = Math.max(32, Math.min(this.width, this.height) * 0.07);

    for (const circle of this.circles) {
      const projection = (circle.x - cameraCenter.x) * forward.x + (circle.y - cameraCenter.y) * forward.y;
      if (projection + circle.r < -viewportExtent - recycleMargin) {
        this.recycleCircle(circle, forward, center, cameraCenter, viewportExtent);
      }
    }
  }

  recycleCircle(circle, forward, center, cameraCenter, viewportExtent) {
    const others = this.circles.filter((candidate) => candidate !== circle);
    const profiles = this.mobile ? MOBILE_RADIUS_PROFILE : DESKTOP_RADIUS_PROFILE;
    const lanes = this.mobile ? MOBILE_DIRECTIONAL_LANES : DESKTOP_DIRECTIONAL_LANES;
    const base = Math.min(this.width, this.height);
    const profile = profiles[circle.slot % profiles.length];
    circle.r = base * profile * (0.90 + this.random() * 0.20);

    const side = { x: -forward.y, y: forward.x };
    const sideExtent = Math.abs(side.x) * this.width * 0.5 + Math.abs(side.y) * this.height * 0.5;
    const farthestAhead = others.reduce((maximum, candidate) => {
      const projection = (candidate.x - cameraCenter.x) * forward.x
        + (candidate.y - cameraCenter.y) * forward.y
        + candidate.r;
      return Math.max(maximum, projection);
    }, viewportExtent);
    const gap = Math.max(base * 0.12, this.height * (0.08 + this.random() * 0.12));
    const forwardDistance = Math.max(
      viewportExtent + circle.r + Math.max(36, base * 0.08),
      farthestAhead + gap + circle.r
    );

    let nextX = cameraCenter.x + forward.x * forwardDistance;
    let nextY = cameraCenter.y + forward.y * forwardDistance;
    for (let attempt = 0; attempt < 16; attempt += 1) {
      const laneIndex = (circle.slot * 2 + circle.recycles + attempt * 3) % lanes.length;
      const lateral = (lanes[laneIndex] + (this.random() - 0.5) * 0.10) * sideExtent;
      const stagger = attempt * base * 0.045;
      const distance = forwardDistance + stagger;
      const candidateX = cameraCenter.x + forward.x * distance + side.x * lateral;
      const candidateY = cameraCenter.y + forward.y * distance + side.y * lateral;
      const clearOfCircles = others.every((candidate) => {
        const dx = candidateX - candidate.x;
        const dy = candidateY - candidate.y;
        return Math.hypot(dx, dy) > circle.r + candidate.r + base * 0.075;
      });
      const clearOfBody = Math.hypot(candidateX - center.x, candidateY - center.y)
        > circle.r + SOURCE_SIZE.h * this.scale * 0.28;
      nextX = candidateX;
      nextY = candidateY;
      if (clearOfCircles && clearOfBody) break;
    }

    circle.x = nextX;
    circle.y = nextY;
    circle.recycles += 1;
    this.circleRecycleCount += 1;
    const spawnProjection = (circle.x - cameraCenter.x) * forward.x
      + (circle.y - cameraCenter.y) * forward.y
      - circle.r;
    this.minSpawnLead = Math.min(
      this.minSpawnLead,
      spawnProjection - viewportExtent
    );
  }

  preventStall(center) {
    const progress = Math.max(5, this.scale * 16);
    if (center.y > this.stallReferenceY + progress) {
      this.stallReferenceY = center.y;
      this.stallFrames = 0;
      return;
    }

    this.stallFrames += 1;
    if (this.stallFrames < 180) return;

    let nearest = null;
    let nearestDistance = Infinity;
    for (const circle of this.circles) {
      const screenY = circle.y - this.cameraY;
      if (screenY < this.height * 0.25 || screenY > this.height * 0.82) continue;
      const distance = Math.hypot(center.x - circle.x, center.y - circle.y);
      if (distance < nearestDistance) {
        nearest = circle;
        nearestDistance = distance;
      }
    }

    const direction = nearest
      ? (center.x >= nearest.x ? 1 : -1)
      : (this.random() > 0.5 ? 1 : -1);
    const impulse = direction * (this.mobile ? 0.45 : 0.65);
    for (const point of Object.values(this.points)) point.oldX -= impulse;
    this.stallFrames = 0;
    this.stallReferenceY = center.y;
    this.stallImpulseCount += 1;
  }

  rebaseWorld() {
    if (Math.abs(this.cameraY) < 5000 && Math.abs(this.cameraX) < 5000) return;
    const shiftX = Math.abs(this.cameraX) >= 5000 ? Math.trunc(this.cameraX / 5000) * 5000 : 0;
    const shiftY = Math.abs(this.cameraY) >= 5000 ? Math.trunc(this.cameraY / 5000) * 5000 : 0;

    for (const point of Object.values(this.points)) {
      point.x -= shiftX;
      point.oldX -= shiftX;
      point.y -= shiftY;
      point.oldY -= shiftY;
    }
    for (const circle of this.circles) {
      circle.x -= shiftX;
      circle.y -= shiftY;
    }
    this.cameraX -= shiftX;
    this.cameraY -= shiftY;
    if (this.drag) {
      this.drag.targetX -= shiftX;
      this.drag.targetY -= shiftY;
      this.drag.frozenCameraX -= shiftX;
      this.drag.frozenCameraY -= shiftY;
      this.dragCameraCenterX -= shiftX;
      this.dragCameraCenterY -= shiftY;
    }
    this.stallReferenceY -= shiftY;
    this.worldRebaseCount += 1;
  }

  simulate() {
    const substeps = this.getAdaptiveSubsteps();
    const timeScale = 1 / substeps;
    this.adaptiveSubsteps = substeps;
    if (substeps > 1) this.scaleVelocityState(timeScale);

    for (let step = 0; step < substeps; step += 1) {
      this.refreshGrabTarget();
      this.integrate(timeScale);
      for (let iteration = 0; iteration < 8; iteration += 1) {
        this.applyGrabConstraint();
        this.satisfyConstraints();
        this.collideCircles(iteration === 0);
      }
      this.enforceHead();
      for (let iteration = 0; iteration < 2; iteration += 1) {
        this.applyGrabConstraint();
        this.satisfyConstraints();
        this.collideCircles(false);
      }

      let recovery = this.updateRecoveryLevel();
      if (this.drag) recovery *= 0.12;
      for (let iteration = 0; iteration < 3; iteration += 1) {
        this.applySoftAnatomy(recovery);
        this.applyGrabConstraint();
        this.satisfyConstraints();
        this.collideCircles(false);
      }
    }

    if (substeps > 1) this.scaleVelocityState(substeps);

    this.updateThrowDiagnostics();

    const center = this.getCenter();
    const bodyDirection = this.drag ? this.motionDirection : this.updateMotionDirection();
    const cameraMovement = this.updateCamera(center);
    const cameraDirectionLength = Math.hypot(this.lastCameraMoveX, this.lastCameraMoveY);
    const recycleDirection = cameraDirectionLength > 0.01
      ? {
          x: this.lastCameraMoveX / cameraDirectionLength,
          y: this.lastCameraMoveY / cameraDirectionLength
        }
      : bodyDirection;
    if (this.cameraRecycleReady && cameraMovement > 0.01) {
      this.recycleCircles(recycleDirection, center);
    }
    if (!this.drag) this.preventStall(center);
    this.rebaseWorld();
  }

  drawCircle(circle) {
    this.ctx.beginPath();
    this.ctx.arc(circle.x - this.cameraX, circle.y - this.cameraY, circle.r, 0, Math.PI * 2);
    this.ctx.fillStyle = INK;
    this.ctx.fill();
    this.ctx.lineWidth = 1.25;
    this.ctx.strokeStyle = RED;
    this.ctx.stroke();
  }

  drawPart(name) {
    const part = PARTS[name];
    const image = this.assets[name];
    const a = this.points[part.pointA];
    const b = this.points[part.pointB];
    const [ax, ay] = part.anchorA;
    const [bx, by] = part.anchorB;
    const sourceAngle = Math.atan2(by - ay, bx - ax);
    const targetAngle = Math.atan2(b.y - a.y, b.x - a.x);
    const sourceLength = Math.hypot(bx - ax, by - ay) || 1;
    const targetLength = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const scale = targetLength / sourceLength;

    this.ctx.save();
    this.ctx.translate(a.x - this.cameraX, a.y - this.cameraY);
    this.ctx.rotate(targetAngle - sourceAngle);
    this.ctx.scale(scale, scale);
    this.ctx.drawImage(image, -ax, -ay);
    this.ctx.restore();
  }

  syncHead() {
    const part = PARTS.head;
    const image = this.assets.head;
    const a = this.points[part.pointA];
    const b = this.points[part.pointB];
    const [ax, ay] = part.anchorA;
    const [bx, by] = part.anchorB;
    const sourceAngle = Math.atan2(by - ay, bx - ax);
    const targetAngle = Math.atan2(b.y - a.y, b.x - a.x);
    const sourceLength = Math.hypot(bx - ax, by - ay) || 1;
    const targetLength = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const scale = targetLength / sourceLength;
    const desiredAngle = targetAngle - sourceAngle;

    if (this.headRenderAngle === null) {
      this.headRenderAngle = desiredAngle;
    } else {
      const shortestDelta = Math.atan2(
        Math.sin(desiredAngle - this.headRenderAngle),
        Math.cos(desiredAngle - this.headRenderAngle)
      );
      this.headRenderAngle += shortestDelta * 0.45;
    }

    this.head.style.width = `${image.width}px`;
    this.head.style.height = `${image.height}px`;
    this.head.style.transform = `translate(${a.x - this.cameraX}px, ${a.y - this.cameraY}px) rotate(${this.headRenderAngle}rad) scale(${scale}) translate(${-ax}px, ${-ay}px)`;
  }

  updateDiagnostics() {
    if (this.frameCount % 30 !== 0) return;
    const center = this.getCenter();
    this.scene.dataset.footerCameraX = this.cameraX.toFixed(1);
    this.scene.dataset.footerCameraY = this.cameraY.toFixed(1);
    this.scene.dataset.footerBodyScreenX = (center.x - this.cameraX).toFixed(1);
    this.scene.dataset.footerBodyScreenY = (center.y - this.cameraY).toFixed(1);
    this.scene.dataset.footerCircleRecycles = String(this.circleRecycleCount);
    this.scene.dataset.footerStallImpulses = String(this.stallImpulseCount);
    this.scene.dataset.footerWorldRebases = String(this.worldRebaseCount);
    this.scene.dataset.footerMinSpawnLead = Number.isFinite(this.minSpawnLead)
      ? this.minSpawnLead.toFixed(1)
      : "pending";
    this.scene.dataset.footerVisibleRespawns = "0";
    this.scene.dataset.footerRecoveryStrength = this.recoveryLevel.toFixed(3);
    this.scene.dataset.footerImpactCount = String(this.impactCount);
    this.scene.dataset.footerImpactAge = Number.isFinite(this.lastImpactAt)
      ? Math.max(0, performance.now() - this.lastImpactAt).toFixed(0)
      : "settled";
    this.scene.dataset.footerAnatomyCorrections = String(this.anatomyCorrectionCount);
    this.scene.dataset.footerTorsoIntrusions = String(this.countTorsoIntrusions());
    this.scene.dataset.footerThrowCount = String(this.throwCount);
    this.scene.dataset.footerAdaptiveSubsteps = String(this.adaptiveSubsteps);
    this.scene.dataset.footerMotionDirection = `${this.motionDirection.x.toFixed(3)},${this.motionDirection.y.toFixed(3)}`;
    this.scene.dataset.footerPointerSurface = "ragdoll-hit-test";
    this.scene.dataset.footerCameraMode = this.cameraMode;
  }

  draw(staticPose = false) {
    if (!this.assets || !this.width || !this.height) return;
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.circles.forEach((circle) => this.drawCircle(circle));
    const sortedParts = Object.keys(PARTS).sort((a, b) => PARTS[a].z - PARTS[b].z);
    for (const name of sortedParts) {
      if (name === "head" && !staticPose) continue;
      this.drawPart(name);
    }

    this.head.hidden = staticPose;
    // Author display:block overrides the UA [hidden] rule. Keep the GIF hidden
    // while the complete static pose, including its head, is drawn on canvas.
    this.head.style.display = staticPose ? "none" : "block";
    if (!staticPose) this.syncHead();
    if(this.touchSurface){
      this.touchSurface.enabled=!staticPose;
      this.touchSurface.update(this.points,this.scale,this.cameraX,this.cameraY);
    }
    this.updateDiagnostics();
    this.scene.dataset.footerRagdollState = staticPose ? "reduced" : (this.running ? "running" : "paused");
  }

  triggerImpactFace(speed) {
    if (this.destroyed || !Number.isFinite(speed) || speed <= IMPACT_FACE_MIN_SPEED) return;
    this.hitUntil = performance.now() + IMPACT_FACE_DURATION;
    this.setHeadHit(true);
    clearTimeout(this.hitTimer);
    this.hitTimer = setTimeout(() => this.setHeadHit(false), IMPACT_FACE_DURATION);
  }

  setHeadHit(active) {
    if (!active) {
      clearTimeout(this.hitTimer);
      this.hitTimer = 0;
      this.hitUntil = 0;
    }
    if (active === this.headIsHit) return;
    this.headIsHit = active;
    this.head.src = active ? HEAD_HIT_URL : HEAD_IDLE_URL;
  }

  tick(time) {
    if (!this.running || this.destroyed) return;
    if (!this.lastTime) this.lastTime = time;
    const delta = Math.min(50, time - this.lastTime);
    this.lastTime = time;
    this.accumulator += delta;
    if(this.accumulator<FIXED_STEP){this.raf=requestAnimationFrame(this.tick);return;}

    while (this.accumulator >= FIXED_STEP) {
      this.simulate();
      this.accumulator -= FIXED_STEP;
    }

    if (this.headIsHit && time >= this.hitUntil) this.setHeadHit(false);
    this.frameCount += 1;
    this.draw(false);
    this.raf = requestAnimationFrame(this.tick);
  }

  start() {
    if (this.running || this.reduced || !this.assets || !this.width || document.hidden) return;
    this.running = true;
    this.lastTime = 0;
    this.accumulator = 0;
    this.scene.dataset.footerRagdollState = "running";
    this.raf = requestAnimationFrame(this.tick);
  }

  stop() {
    if(!this.running&&!this.raf)return;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.setHeadHit(false);
    this.raf = 0;
    this.running = false;
    this.lastTime = 0;
    this.accumulator = 0;
    if (!this.reduced && this.assets) {
      this.scene.dataset.footerRagdollState = "paused";
    }
  }

  isUncovered() {
    const rect = this.scene.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= window.innerHeight || rect.right <= 0 || rect.left >= window.innerWidth) return false;
    const samples = [
      [0.25, 0.22],
      [0.50, 0.35],
      [0.75, 0.50],
      [0.35, 0.72],
      [0.65, 0.82]
    ];

    return samples.some(([rx, ry]) => {
      const x = Math.max(0, Math.min(window.innerWidth - 1, rect.left + rect.width * rx));
      const y = Math.max(0, Math.min(window.innerHeight - 1, rect.top + rect.height * ry));
      const topElement = document.elementFromPoint(x, y);
      return Boolean(topElement && this.footer.contains(topElement));
    });
  }

  updateVisibility() {
    this.visibilityRaf = 0;
    const fixed = getComputedStyle(this.footer).position === "fixed";
    const rect=this.scene.getBoundingClientRect();
    const coverBottom=fixed&&this.cover?this.cover.getBoundingClientRect().bottom:0;
    // A fixed footer must only show below the end of the content, never through gaps.
    this.visible=rect.bottom>Math.max(0,coverBottom)&&rect.top<innerHeight&&(!fixed||coverBottom<innerHeight);
    if(this.footer){
      this.scene.style.visibility=this.visible?'visible':'hidden';
      this.scene.style.clipPath=fixed?`inset(${Math.max(0,coverBottom-rect.top)}px 0 0)`:'';
    }
    if(!this.assets&&rect.top<innerHeight*2&&(!fixed||coverBottom<innerHeight*2))this.prepareAssets();
    const shouldRun = this.visible && !document.hidden && !this.reduced&&!document.body.classList.contains('is-loader-active')&&!document.body.classList.contains('is-menu-open');
    if (shouldRun) this.start();
    else {this.cancelGrab(true);this.stop();}
  }

  requestVisibilityUpdate() {
    if (this.visibilityRaf || this.destroyed) return;
    this.visibilityRaf = requestAnimationFrame(() => this.updateVisibility());
  }

  handleVisibilityChange() {
    this.requestVisibilityUpdate();
  }

  handlePageHide(event) {
    if (event.persisted) {
      this.stop();
      return;
    }
    this.destroy();
  }

  handlePageShow() {
    this.requestVisibilityUpdate();
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stop();
    if (this.visibilityRaf) cancelAnimationFrame(this.visibilityRaf);
    if (this.resizeRaf) cancelAnimationFrame(this.resizeRaf);
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    this.bodyObserver?.disconnect();
    window.removeEventListener("scroll", this.requestVisibilityUpdate);
    window.removeEventListener("resize", this.requestVisibilityUpdate);
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    window.removeEventListener("pagehide", this.handlePageHide);
    window.removeEventListener("pageshow", this.handlePageShow);
    this.cancelGrab(true);
    this.touchSurface?.destroy();
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.removeEventListener("pointerup", this.handlePointerUp);
    this.canvas.removeEventListener("pointercancel", this.handlePointerCancel);
    this.canvas.removeEventListener("lostpointercapture", this.handleLostPointerCapture);
    this.canvas.removeEventListener("pointerleave", this.handlePointerLeave);
    if (this.reducedQuery.removeEventListener) {
      this.reducedQuery.removeEventListener("change", this.handleReducedChange);
    } else {
      this.reducedQuery.removeListener(this.handleReducedChange);
    }
  }
}

export { SOURCE_POINTS, PARTS };

document.querySelectorAll("[data-footer-ragdoll]").forEach((scene) => {
  if (scene.dataset.footerRagdollReady === "true") return;
  new FooterRagdoll(scene).init();
});


