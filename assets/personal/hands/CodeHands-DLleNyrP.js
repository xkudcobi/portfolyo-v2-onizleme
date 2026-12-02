import{W,a as D,N as w,C as j,D as Y,V as b,R as O,U as $,b as q,S as k,c as A,d as z,e as I,O as X,M as J,P as K,f as Q}from"./three.module-BtuJTZoY.js";const Z=`import * as THREE from 'three';
import source from './CodeHands.ts?raw';

/**
 * The footer's two hands, reaching for each other, drawn in code: the letters
 * are this file's own source. A coarse pass raymarches the hands, one pixel
 * per letter cell, built from tapered capsules. A second pass sets each lit
 * cell in type, brighter where the light falls. Letters near the pointer turn
 * paper white.
 */

const vertex = /* glsl */ \`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
\`;

/** Capsules per hand: two of arm and four of palm, then the fingers and thumb. */
const PALM = 6;
const CAPSULES = 21;

const shapeFragment = /* glsl */ \`
  precision highp float;
  uniform vec4 capsuleA[\${CAPSULES * 2}];
  uniform vec4 capsuleB[\${CAPSULES * 2}];
  uniform vec2 view;
  varying vec2 vUv;

  float capsule(vec3 p, vec4 a, vec4 b) {
    vec3 pa = p - a.xyz;
    vec3 ba = b.xyz - a.xyz;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h) - mix(a.w, b.w, h);
  }

  float smoothUnion(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / k;
    return min(a, b) - h * h * k * 0.25;
  }

  // The palm melts together; the fingers stay apart and melt into the palm.
  float scene(vec3 p) {
    int first = p.x < 0.0 ? 0 : \${CAPSULES};
    float palm = 1e3;
    for (int i = 0; i < \${PALM}; i++) palm = smoothUnion(palm, capsule(p, capsuleA[first + i], capsuleB[first + i]), 0.2);
    float fingers = 1e3;
    for (int i = \${PALM}; i < \${CAPSULES}; i++) fingers = min(fingers, capsule(p, capsuleA[first + i], capsuleB[first + i]));
    return smoothUnion(palm, fingers, 0.09);
  }

  vec3 normalAt(vec3 p) {
    vec2 e = vec2(0.012, -0.012);
    return normalize(e.xyy * scene(p + e.xyy) + e.yyx * scene(p + e.yyx) + e.yxy * scene(p + e.yxy) + e.xxx * scene(p + e.xxx));
  }

  void main() {
    vec3 p = vec3((vUv - 0.5) * view, 3.0);
    for (int i = 0; i < 32; i++) {
      float d = scene(p);
      if (d < 0.004) {
        vec3 n = normalAt(p);
        // Lit from the front and above; the rim falls dark, so each finger
        // keeps an outline against the next.
        float light = max(dot(n, normalize(vec3(-0.15, 0.35, 0.92))), 0.0) * smoothstep(0.0, 0.3, n.z);
        // What lies further back sinks away, so the fingers stack in depth.
        light *= mix(0.5, 1.0, smoothstep(-0.7, 0.25, p.z));
        gl_FragColor = vec4(0.1 + 0.9 * light, 1.0, 0.0, 1.0);
        return;
      }
      p.z -= d;
      if (p.z < -3.0) break;
    }
    gl_FragColor = vec4(0.0);
  }
\`;

const typeFragment = /* glsl */ \`
  precision highp float;
  uniform sampler2D shape;
  uniform sampler2D glyphs;
  uniform sampler2D letters;
  uniform vec2 grid;
  uniform vec2 cell;
  uniform vec2 glyphGrid;
  uniform vec2 letterGrid;
  uniform float roll;
  uniform vec3 pointer;
  uniform vec3 colour;
  uniform vec3 paper;

  void main() {
    vec2 at = gl_FragCoord.xy / cell;
    vec2 id = floor(at);
    vec4 lit = texture2D(shape, (id + 0.5) / grid);
    if (lit.g < 0.5) {
      gl_FragColor = vec4(0.0);
      return;
    }
    // Which letter this cell holds; the text creeps up through the hands.
    float letter = floor(texture2D(letters, (id - vec2(0.0, roll) + 0.5) / letterGrid).r * 255.0 + 0.5);
    vec2 place = vec2(mod(letter, glyphGrid.x), floor(letter / glyphGrid.x));
    vec2 inside = fract(at);
    float ink = texture2D(glyphs, (place + vec2(inside.x, 1.0 - inside.y)) / glyphGrid).a;

    float near = pointer.z * (1.0 - smoothstep(0.0, 1.0, distance((id + 0.5) * cell, pointer.xy) / (grid.y * cell.y * 0.3)));
    // The rim stays empty: that gap is what parts one finger from the next.
    float alpha = ink * max(step(0.18, lit.r) * (0.65 + 0.35 * smoothstep(0.2, 0.7, lit.r)), near);
    // The blue is dark on this ground, so it stays strong even in shadow, and
    // the light paling it gives the hands their volume.
    vec3 tint = mix(colour, paper, smoothstep(0.45, 0.95, lit.r) * 0.55);
    gl_FragColor = vec4(mix(tint, paper, near) * alpha, alpha);
  }
\`;

type V = readonly [number, number, number];
const plus = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => plus([0, 0, 0], a, 1 / Math.sqrt(dot(a, a)));
/** Rodrigues: \`v\` turned about the unit axis \`axis\`. */
const turn = (v: V, axis: V, angle: number): V =>
  plus(plus(plus([0, 0, 0], v, Math.cos(angle)), cross(axis, v), Math.sin(angle)), axis, dot(axis, v) * (1 - Math.cos(angle)));

/** Index to little finger: across the knuckles, length, thickness, fan. */
const FINGERS = [
  { across: 0.36, length: 1.0, radius: 0.122, fan: 0.16 },
  { across: 0.12, length: 1.12, radius: 0.128, fan: 0.05 },
  { across: -0.12, length: 1.04, radius: 0.122, fan: -0.06 },
  { across: -0.35, length: 0.8, radius: 0.104, fan: -0.18 },
] as const;

interface Pose {
  /** How far the hand drops, in radians, and the arm's own slope. */
  drop: number;
  slope: number;
  /** How much of the back of the hand faces the viewer. */
  tilt: number;
  /** Curl per joint, index to little finger. */
  curl: readonly [number, number, number, number];
  /** Where the index fingertip ends up. */
  tip: readonly [number, number];
}

/**
 * One hand, reaching right, as pairs of capsule ends (xyz + radius). Every
 * capsule runs a..b; the whole is moved so the index tip lands on \`pose.tip\`.
 */
function handCapsules(pose: Pose): [V, number, V, number][] {
  const forward: V = [Math.cos(pose.drop), Math.sin(pose.drop), 0];
  const up: V = [-forward[1], forward[0], 0];
  const back = unit(plus(plus([0, 0, 0], up, Math.cos(pose.tilt)), [0, 0, 1], Math.sin(pose.tilt)));
  // Towards the viewer: the thumb and index come first, the rest behind them.
  const side = cross(forward, back);
  const wrist: V = [0, 0, 0];
  const list: [V, number, V, number][] = [];

  // Narrow at the wrist, then the swell of the forearm.
  const arm: V = [-Math.cos(pose.slope), -Math.sin(pose.slope), 0];
  const swell = plus(wrist, arm, 2.1);
  list.push([wrist, 0.29, swell, 0.43], [swell, 0.43, plus(swell, arm, 7), 0.5]);

  const knuckles = FINGERS.map((f) => plus(plus(wrist, forward, 0.98 - Math.abs(f.across) * 0.25), side, f.across));
  knuckles.forEach((k, i) => list.push([plus(wrist, side, FINGERS[i]!.across * 0.55), 0.23, k, 0.15]));

  let tip: V = wrist;
  FINGERS.forEach((f, i) => {
    let joint = knuckles[i]!;
    let along = turn(forward, back, -f.fan);
    const axis = unit(cross(back, along));
    [0.46, 0.31, 0.23].forEach((part, j) => {
      along = turn(along, axis, pose.curl[i]!);
      const next = plus(joint, along, f.length * part);
      list.push([joint, f.radius * (1 - j * 0.11), next, f.radius * (0.89 - j * 0.11)]);
      joint = next;
    });
    if (i === 0) tip = joint;
  });

  let joint = plus(plus(wrist, side, 0.34), forward, 0.18);
  let along = unit(plus(plus(plus([0, 0, 0], forward, 0.9), side, 0.42), back, -0.3));
  const axis = unit(cross(side, along));
  [0.48, 0.36, 0.28].forEach((part, j) => {
    const next = plus(joint, along, part);
    list.push([joint, 0.16 - j * 0.02, next, 0.14 - j * 0.02]);
    joint = next;
    along = turn(along, axis, -0.35);
  });

  const shift: V = [pose.tip[0] - tip[0], pose.tip[1] - tip[1], -tip[2]];
  return list.map(([a, ra, b, rb]) => [plus(a, shift), ra, plus(b, shift), rb]);
}

/** A monospace sheet of the printable ASCII characters, one per letter cell. */
const GLYPH_COLUMNS = 16;
const GLYPH_ROWS = 6;

/** This file without its spaces, so the type fills the shape evenly. */
function letterData(width: number, height: number): Uint8Array {
  const text = source.replace(/[^!-~]/g, '');
  const data = new Uint8Array(width * height);
  for (let i = 0; i < data.length; i++) data[i] = text.charCodeAt(i % text.length) - 32;
  return data;
}

/** A hex colour as 0..1 sRGB channels, written to the screen as they are. */
const srgb = (hex: number) => new THREE.Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);

export class CodeHands {
  /** 0 with the hands off screen, 1 with their fingertips almost touching. */
  reach = 1;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  private readonly scene = new THREE.Scene();
  private readonly shape: THREE.WebGLRenderTarget;
  private readonly glyphs: THREE.CanvasTexture;
  private readonly shapeMaterial: THREE.ShaderMaterial;
  private readonly typeMaterial: THREE.ShaderMaterial;
  private cell = { x: 0, y: 0 };
  private time = 0;
  private near = 0;
  private nearTarget = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: true, antialias: false });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(1);
    this.scene.add(this.quad);

    this.shape = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });

    this.glyphs = new THREE.CanvasTexture(document.createElement('canvas'));
    this.glyphs.flipY = false;
    this.glyphs.generateMipmaps = false;
    this.glyphs.minFilter = THREE.NearestFilter;
    this.glyphs.magFilter = THREE.NearestFilter;

    const letterGrid = new THREE.Vector2(256, 128);
    const letters = new THREE.DataTexture(letterData(letterGrid.x, letterGrid.y), letterGrid.x, letterGrid.y, THREE.RedFormat, THREE.UnsignedByteType);
    letters.wrapS = letters.wrapT = THREE.RepeatWrapping;
    letters.minFilter = letters.magFilter = THREE.NearestFilter;
    letters.needsUpdate = true;

    this.shapeMaterial = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: shapeFragment,
      depthTest: false,
      uniforms: {
        capsuleA: { value: Array.from({ length: CAPSULES * 2 }, () => new THREE.Vector4()) },
        capsuleB: { value: Array.from({ length: CAPSULES * 2 }, () => new THREE.Vector4()) },
        view: { value: new THREE.Vector2(1, 1) },
      },
    });
    this.typeMaterial = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: typeFragment,
      depthTest: false,
      transparent: true,
      blending: THREE.NoBlending,
      uniforms: {
        shape: { value: this.shape.texture },
        glyphs: { value: this.glyphs },
        letters: { value: letters },
        grid: { value: new THREE.Vector2(1, 1) },
        cell: { value: new THREE.Vector2(1, 1) },
        glyphGrid: { value: new THREE.Vector2(GLYPH_COLUMNS, GLYPH_ROWS) },
        letterGrid: { value: letterGrid },
        roll: { value: 0 },
        pointer: { value: new THREE.Vector3() },
        colour: { value: srgb(0x3a1fff) },
        paper: { value: srgb(0xf3f0e7) },
      },
    });
    this.resize();
    document.fonts?.ready.then(() => this.drawGlyphs());
  }

  /** Fits the letter grid to the canvas. */
  resize(): void {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!width || !height) return;
    const pixels = Math.min(window.devicePixelRatio, 2);
    const small = width < 760;
    const cell = { x: Math.round(5 * pixels), y: Math.round(8 * pixels) };
    const changed = cell.x !== this.cell.x || cell.y !== this.cell.y;
    this.cell = cell;

    this.renderer.setSize(Math.round(width * pixels), Math.round(height * pixels), false);
    const columns = Math.ceil((width * pixels) / cell.x);
    const rows = Math.ceil((height * pixels) / cell.y);
    this.shape.setSize(columns, rows);

    const type = this.typeMaterial.uniforms;
    type.grid!.value.set(columns, rows);
    type.cell!.value.set(cell.x, cell.y);
    // Big enough to read as hands on a phone, whole on a desktop. The world
    // covers the grid's own rounded-up size, so it stays in step with the cells.
    const scale = Math.min(width / (small ? 3.3 : 6.1), height / 2.5);
    this.shapeMaterial.uniforms.view!.value.set((columns * cell.x) / pixels / scale, (rows * cell.y) / pixels / scale);
    if (changed) this.drawGlyphs();
  }

  /** The pointer, in page coordinates; null once it has left. */
  pointAt(clientX: number | null, clientY = 0): void {
    this.nearTarget = clientX === null ? 0 : 1;
    if (clientX === null) return;
    const box = this.canvas.getBoundingClientRect();
    const pixels = this.renderer.domElement.width / box.width;
    this.typeMaterial.uniforms.pointer!.value.setX((clientX - box.left) * pixels).setY((box.bottom - clientY) * pixels);
  }

  frame(delta: number): void {
    this.time += delta;
    this.near += (this.nearTarget - this.near) * (1 - Math.pow(0.001, delta / 0.5));
    const type = this.typeMaterial.uniforms;
    type.pointer!.value.z = this.near;
    type.roll!.value = Math.floor(this.time * 2);
    this.pose();

    this.quad.material = this.shapeMaterial;
    this.renderer.setRenderTarget(this.shape);
    this.renderer.render(this.scene, this.camera);
    this.quad.material = this.typeMaterial;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.scene, this.camera);
  }

  /** Both hands for this moment: breathing, and slid in by \`reach\`. */
  private pose(): void {
    const t = this.time;
    const breath = (speed: number, phase: number) => Math.sin(t * speed + phase);
    const away = (1 - this.reach) * 5;

    // The one on the left hangs limp from the wrist; the one on the right points.
    const left = handCapsules({
      drop: -0.3 + breath(0.7, 0) * 0.025,
      slope: 0.26,
      tilt: 0.55,
      curl: [0.24 + breath(0.9, 0) * 0.02, 0.46 + breath(0.9, 1) * 0.02, 0.58 + breath(0.9, 2) * 0.02, 0.68],
      tip: [-0.12 - away, -0.58 + breath(0.7, 0) * 0.02],
    });
    const right = handCapsules({
      drop: -0.08 + breath(0.6, 2) * 0.02,
      slope: 0.04,
      tilt: 0.55,
      curl: [0.02 + breath(0.8, 3) * 0.015, 0.62 + breath(0.8, 4) * 0.02, 0.8 + breath(0.8, 5) * 0.02, 0.9],
      tip: [-0.12 - away, -0.42 + breath(0.6, 2) * 0.02],
    });

    const { capsuleA, capsuleB } = this.shapeMaterial.uniforms;
    [left, right].forEach((hand, h) => {
      const mirror = h === 0 ? 1 : -1;
      hand.forEach(([a, ra, b, rb], i) => {
        const at = h * CAPSULES + i;
        capsuleA!.value[at].set(a[0] * mirror, a[1], a[2], ra);
        capsuleB!.value[at].set(b[0] * mirror, b[1], b[2], rb);
      });
    });
  }

  private drawGlyphs(): void {
    const { x, y } = this.cell;
    if (!x) return;
    const sheet = this.glyphs.image as HTMLCanvasElement;
    sheet.width = x * GLYPH_COLUMNS;
    sheet.height = y * GLYPH_ROWS;
    const context = sheet.getContext('2d')!;
    context.font = \`700 \${Math.round(y * 0.92)}px 'JetBrains Mono', ui-monospace, Menlo, monospace\`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#fff';
    for (let i = 0; i < 95; i++) {
      context.fillText(String.fromCharCode(32 + i), ((i % GLYPH_COLUMNS) + 0.5) * x, (Math.floor(i / GLYPH_COLUMNS) + 0.5) * y);
    }
    this.glyphs.dispose();
    this.glyphs.needsUpdate = true;
  }
}
`,F=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`,L=6,g=21,ee=`
  precision highp float;
  uniform vec4 capsuleA[${g*2}];
  uniform vec4 capsuleB[${g*2}];
  uniform vec2 view;
  varying vec2 vUv;

  float capsule(vec3 p, vec4 a, vec4 b) {
    vec3 pa = p - a.xyz;
    vec3 ba = b.xyz - a.xyz;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h) - mix(a.w, b.w, h);
  }

  float smoothUnion(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / k;
    return min(a, b) - h * h * k * 0.25;
  }

  // The palm melts together; the fingers stay apart and melt into the palm.
  float scene(vec3 p) {
    int first = p.x < 0.0 ? 0 : ${g};
    float palm = 1e3;
    for (int i = 0; i < ${L}; i++) palm = smoothUnion(palm, capsule(p, capsuleA[first + i], capsuleB[first + i]), 0.2);
    float fingers = 1e3;
    for (int i = ${L}; i < ${g}; i++) fingers = min(fingers, capsule(p, capsuleA[first + i], capsuleB[first + i]));
    return smoothUnion(palm, fingers, 0.09);
  }

  vec3 normalAt(vec3 p) {
    vec2 e = vec2(0.012, -0.012);
    return normalize(e.xyy * scene(p + e.xyy) + e.yyx * scene(p + e.yyx) + e.yxy * scene(p + e.yxy) + e.xxx * scene(p + e.xxx));
  }

  void main() {
    vec3 p = vec3((vUv - 0.5) * view, 3.0);
    for (int i = 0; i < 32; i++) {
      float d = scene(p);
      if (d < 0.004) {
        vec3 n = normalAt(p);
        // Lit from the front and above; the rim falls dark, so each finger
        // keeps an outline against the next.
        float light = max(dot(n, normalize(vec3(-0.15, 0.35, 0.92))), 0.0) * smoothstep(0.0, 0.3, n.z);
        // What lies further back sinks away, so the fingers stack in depth.
        light *= mix(0.5, 1.0, smoothstep(-0.7, 0.25, p.z));
        gl_FragColor = vec4(0.1 + 0.9 * light, 1.0, 0.0, 1.0);
        return;
      }
      p.z -= d;
      if (p.z < -3.0) break;
    }
    gl_FragColor = vec4(0.0);
  }
`,te=`
  precision highp float;
  uniform sampler2D shape;
  uniform sampler2D glyphs;
  uniform sampler2D letters;
  uniform vec2 grid;
  uniform vec2 cell;
  uniform vec2 glyphGrid;
  uniform vec2 letterGrid;
  uniform float roll;
  uniform vec3 pointer;
  uniform vec3 colour;
  uniform vec3 paper;

  void main() {
    vec2 at = gl_FragCoord.xy / cell;
    vec2 id = floor(at);
    vec4 lit = texture2D(shape, (id + 0.5) / grid);
    if (lit.g < 0.5) {
      gl_FragColor = vec4(0.0);
      return;
    }
    // Which letter this cell holds; the text creeps up through the hands.
    float letter = floor(texture2D(letters, (id - vec2(0.0, roll) + 0.5) / letterGrid).r * 255.0 + 0.5);
    vec2 place = vec2(mod(letter, glyphGrid.x), floor(letter / glyphGrid.x));
    vec2 inside = fract(at);
    float ink = texture2D(glyphs, (place + vec2(inside.x, 1.0 - inside.y)) / glyphGrid).a;

    float near = pointer.z * (1.0 - smoothstep(0.0, 1.0, distance((id + 0.5) * cell, pointer.xy) / (grid.y * cell.y * 0.3)));
    // The rim stays empty: that gap is what parts one finger from the next.
    float alpha = ink * max(step(0.18, lit.r) * (0.65 + 0.35 * smoothstep(0.2, 0.7, lit.r)), near);
    // The blue is dark on this ground, so it stays strong even in shadow, and
    // the light paling it gives the hands their volume.
    vec3 tint = mix(colour, paper, smoothstep(0.45, 0.95, lit.r) * 0.55);
    gl_FragColor = vec4(mix(tint, paper, near) * alpha, alpha);
  }
`,i=(n,e,t=1)=>[n[0]+e[0]*t,n[1]+e[1]*t,n[2]+e[2]*t],B=(n,e)=>n[0]*e[0]+n[1]*e[1]+n[2]*e[2],R=(n,e)=>[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]],M=n=>i([0,0,0],n,1/Math.sqrt(B(n,n))),S=(n,e,t)=>i(i(i([0,0,0],n,Math.cos(t)),R(e,n),Math.sin(t)),e,B(e,n)*(1-Math.cos(t))),C=[{across:.36,length:1,radius:.122,fan:.16},{across:.12,length:1.12,radius:.128,fan:.05},{across:-.12,length:1.04,radius:.122,fan:-.06},{across:-.35,length:.8,radius:.104,fan:-.18}];function U(n){const e=[Math.cos(n.drop),Math.sin(n.drop),0],t=[-e[1],e[0],0],a=M(i(i([0,0,0],t,Math.cos(n.tilt)),[0,0,1],Math.sin(n.tilt))),s=R(e,a),r=[0,0,0],d=[],f=[-Math.cos(n.slope),-Math.sin(n.slope),0],h=i(r,f,2.1);d.push([r,.29,h,.43],[h,.43,i(h,f,7),.5]);const c=C.map(l=>i(i(r,e,.98-Math.abs(l.across)*.25),s,l.across));c.forEach((l,o)=>d.push([i(r,s,C[o].across*.55),.23,l,.15]));let p=r;C.forEach((l,o)=>{let u=c[o],y=S(e,a,-l.fan);const _=M(R(a,y));[.46,.31,.23].forEach((N,G)=>{y=S(y,_,n.curl[o]);const H=i(u,y,l.length*N);d.push([u,l.radius*(1-G*.11),H,l.radius*(.89-G*.11)]),u=H}),o===0&&(p=u)});let m=i(i(r,s,.34),e,.18),v=M(i(i(i([0,0,0],e,.9),s,.42),a,-.3));const x=M(R(s,v));[.48,.36,.28].forEach((l,o)=>{const u=i(m,v,l);d.push([m,.16-o*.02,u,.14-o*.02]),m=u,v=S(v,x,-.35)});const E=[n.tip[0]-p[0],n.tip[1]-p[1],-p[2]];return d.map(([l,o,u,y])=>[i(l,E),o,i(u,E),y])}const T=16,V=6;function ne(n,e){const t=Z.replace(/[^!-~]/g,""),a=new Uint8Array(n*e);for(let s=0;s<a.length;s++)a[s]=t.charCodeAt(s%t.length)-32;return a}const P=n=>new z((n>>16&255)/255,(n>>8&255)/255,(n&255)/255);class re{constructor(e){this.canvas=e,this.renderer=new W({canvas:e,alpha:!0,premultipliedAlpha:!0,antialias:!1}),this.renderer.setClearColor(0,0),this.renderer.setPixelRatio(1),this.scene.add(this.quad),this.shape=new D(1,1,{minFilter:w,magFilter:w,depthBuffer:!1}),this.glyphs=new j(document.createElement("canvas")),this.glyphs.flipY=!1,this.glyphs.generateMipmaps=!1,this.glyphs.minFilter=w,this.glyphs.magFilter=w;const t=new b(256,128),a=new Y(ne(t.x,t.y),t.x,t.y,O,$);a.wrapS=a.wrapT=q,a.minFilter=a.magFilter=w,a.needsUpdate=!0,this.shapeMaterial=new k({vertexShader:F,fragmentShader:ee,depthTest:!1,uniforms:{capsuleA:{value:Array.from({length:g*2},()=>new A)},capsuleB:{value:Array.from({length:g*2},()=>new A)},view:{value:new b(1,1)}}}),this.typeMaterial=new k({vertexShader:F,fragmentShader:te,depthTest:!1,transparent:!0,blending:I,uniforms:{shape:{value:this.shape.texture},glyphs:{value:this.glyphs},letters:{value:a},grid:{value:new b(1,1)},cell:{value:new b(1,1)},glyphGrid:{value:new b(T,V)},letterGrid:{value:t},roll:{value:0},pointer:{value:new z},colour:{value:P(3809279)},paper:{value:P(15986919)}}}),this.resize(),document.fonts?.ready.then(()=>this.drawGlyphs())}reach=1;renderer;camera=new X(-1,1,1,-1,0,1);quad=new J(new K(2,2));scene=new Q;shape;glyphs;shapeMaterial;typeMaterial;cell={x:0,y:0};time=0;near=0;nearTarget=0;resize(){const e=this.canvas.clientWidth,t=this.canvas.clientHeight;if(!e||!t)return;const a=Math.min(window.devicePixelRatio,2),s=e<760,r={x:Math.round(5*a),y:Math.round(8*a)},d=r.x!==this.cell.x||r.y!==this.cell.y;this.cell=r,this.renderer.setSize(Math.round(e*a),Math.round(t*a),!1);const f=Math.ceil(e*a/r.x),h=Math.ceil(t*a/r.y);this.shape.setSize(f,h);const c=this.typeMaterial.uniforms;c.grid.value.set(f,h),c.cell.value.set(r.x,r.y);const p=Math.min(e/(s?3.3:6.1),t/2.5);this.shapeMaterial.uniforms.view.value.set(f*r.x/a/p,h*r.y/a/p),d&&this.drawGlyphs()}pointAt(e,t=0){if(this.nearTarget=e===null?0:1,e===null)return;const a=this.canvas.getBoundingClientRect(),s=this.renderer.domElement.width/a.width;this.typeMaterial.uniforms.pointer.value.setX((e-a.left)*s).setY((a.bottom-t)*s)}frame(e){this.time+=e,this.near+=(this.nearTarget-this.near)*(1-Math.pow(.001,e/.5));const t=this.typeMaterial.uniforms;t.pointer.value.z=this.near,t.roll.value=Math.floor(this.time*2),this.pose(),this.quad.material=this.shapeMaterial,this.renderer.setRenderTarget(this.shape),this.renderer.render(this.scene,this.camera),this.quad.material=this.typeMaterial,this.renderer.setRenderTarget(null),this.renderer.render(this.scene,this.camera)}pose(){const e=this.time,t=(h,c)=>Math.sin(e*h+c),a=(1-this.reach)*5,s=U({drop:-.3+t(.7,0)*.025,slope:.26,tilt:.55,curl:[.24+t(.9,0)*.02,.46+t(.9,1)*.02,.58+t(.9,2)*.02,.68],tip:[-.12-a,-.58+t(.7,0)*.02]}),r=U({drop:-.08+t(.6,2)*.02,slope:.04,tilt:.55,curl:[.02+t(.8,3)*.015,.62+t(.8,4)*.02,.8+t(.8,5)*.02,.9],tip:[-.12-a,-.42+t(.6,2)*.02]}),{capsuleA:d,capsuleB:f}=this.shapeMaterial.uniforms;[s,r].forEach((h,c)=>{const p=c===0?1:-1;h.forEach(([m,v,x,E],l)=>{const o=c*g+l;d.value[o].set(m[0]*p,m[1],m[2],v),f.value[o].set(x[0]*p,x[1],x[2],E)})})}drawGlyphs(){const{x:e,y:t}=this.cell;if(!e)return;const a=this.glyphs.image;a.width=e*T,a.height=t*V;const s=a.getContext("2d");s.font=`700 ${Math.round(t*.92)}px 'JetBrains Mono', ui-monospace, Menlo, monospace`,s.textAlign="center",s.textBaseline="middle",s.fillStyle="#fff";for(let r=0;r<95;r++)s.fillText(String.fromCharCode(32+r),(r%T+.5)*e,(Math.floor(r/T)+.5)*t);this.glyphs.dispose(),this.glyphs.needsUpdate=!0}}export{re as CodeHands};
