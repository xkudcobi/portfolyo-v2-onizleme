import { initLanguageSwitcher } from "./language-switcher.js?v=20261009-brand-01";
import { initRadialNavigation } from "./radial-navigation.js?v=20261005-03";

initLanguageSwitcher();

initRadialNavigation();

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const accordionQuery = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1181px)");

const clearWorkClusterHover = (cluster) => {
  cluster.classList.remove("is-hover-1", "is-hover-2", "is-hover-3", "is-work-cluster-focused");
};

const initWorkArchiveAccordion = () => {
  const clusters = [...document.querySelectorAll(".work-archive .work-cluster")];
  if (!clusters.length) return;

  clusters.forEach((cluster) => {
    const cards = [...cluster.querySelectorAll(".work-card")];
    cluster.classList.add("is-accordion-ready");

    cards.forEach((card, index) => {
      const hoverClass = `is-hover-${index + 1}`;
      const activate = () => {
        if (!accordionQuery.matches || reducedMotion) return;
        clearWorkClusterHover(cluster);
        cluster.classList.add(hoverClass, "is-work-cluster-focused");
      };
      const deactivate = () => {
        if (!accordionQuery.matches || reducedMotion) return;
        clearWorkClusterHover(cluster);
      };

      card.addEventListener("pointerenter", activate);
      card.addEventListener("focusin", activate);
      card.addEventListener("pointerleave", deactivate);
      card.addEventListener("focusout", () => {
        window.setTimeout(() => {
          if (!cluster.contains(document.activeElement)) clearWorkClusterHover(cluster);
        }, 0);
      });
    });
  });

  accordionQuery.addEventListener?.("change", () => {
    clusters.forEach(clearWorkClusterHover);
  });
};

initWorkArchiveAccordion();

const footerMap = document.querySelector(".footer-map");
if (footerMap) {
  const shapes = [...footerMap.querySelectorAll(".footer-map-shape")];
  if (shapes.length > 1 && !reducedMotion) {
    let activeMap = 0;
    window.setInterval(() => {
      shapes[activeMap].classList.remove("is-active");
      activeMap = (activeMap + 1) % shapes.length;
      shapes[activeMap].classList.add("is-active");
    }, 2600);
  }
}

const shaderImages = [...document.querySelectorAll(".work-archive .work-card__media img")];

if (!reducedMotion && window.THREE && shaderImages.length && !window.matchMedia("(max-width: 1180px)").matches) {
  const THREE = window.THREE;
  const vertexShader = `
    uniform float uVelocity;
    uniform float uTime;
    varying vec2 vUv;

    void main() {
      vUv = uv;
      vec3 pos = position;
      float strength = clamp(abs(uVelocity), 0.0, 1.0);
      float signedVelocity = clamp(uVelocity, -1.0, 1.0);
      float yFalloff = sin(uv.y * 3.14159265);
      float xFalloff = sin(uv.x * 3.14159265);
      float topEdge = smoothstep(0.52, 1.0, uv.y);
      float bottomEdge = smoothstep(0.48, 0.0, uv.y);
      float verticalWave = sin((uv.x * 3.4) - uTime * 0.75) * 0.085;

      pos.y += (topEdge - bottomEdge) * xFalloff * (0.145 + verticalWave) * strength * signedVelocity;
      pos.y += cos((uv.x * 5.2) - uTime * 0.52) * 0.02 * strength * xFalloff;
      pos.x += sin((uv.y * 3.2) + uTime * 0.48) * 0.0025 * strength * yFalloff;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `;

  const fragmentShader = `
    uniform sampler2D uTexture;
    uniform vec2 uPlaneSize;
    uniform vec2 uImageSize;
    uniform float uVelocity;
    uniform float uTime;
    varying vec2 vUv;

    float random(vec2 st) {
      return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
    }

    vec2 coverUv(vec2 uv) {
      vec2 ratio = vec2(1.0);
      float planeAspect = uPlaneSize.x / uPlaneSize.y;
      float imageAspect = uImageSize.x / uImageSize.y;

      if (planeAspect > imageAspect) {
        ratio.y = imageAspect / planeAspect;
      } else {
        ratio.x = planeAspect / imageAspect;
      }

      return (uv - 0.5) * ratio + 0.5;
    }

    void main() {
      float strength = clamp(abs(uVelocity), 0.0, 1.0);
      vec2 uv = vUv;
      uv.x += sin((uv.y * 6.4) + uTime * 0.9) * 0.003 * strength;
      uv.y += sin((uv.x * 6.0) - uTime * 0.75) * 0.018 * strength;
      uv = coverUv(uv);

      vec4 color = texture2D(uTexture, uv);
      float grain = random((vUv * uPlaneSize) + uTime * 38.0) - 0.5;
      color.rgb += grain * (0.026 + strength * 0.075);
      gl_FragColor = color;
    }
  `;

  let globalVelocity = 0;
  let targetVelocity = 0;
  let lastScrollY = window.scrollY;
  let lastTick = performance.now();

  const updateGlobalVelocity = () => {
    const now = performance.now();
    const elapsed = Math.max(16, now - lastTick);
    const delta = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    lastTick = now;
    targetVelocity = clamp((delta / elapsed) * 5.8, -0.88, 0.88);
    globalVelocity += (targetVelocity - globalVelocity) * 0.11;
    globalVelocity *= 0.94;
    return globalVelocity;
  };

  class WorkShaderImage {
    constructor(image) {
      this.image = image;
      this.media = image.closest(".work-card__media, .work-detail-media, .work-more-card");
      this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.domElement.className = "work-shader-canvas";
      this.scene = new THREE.Scene();
      this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.uniforms = {
        uTexture: { value: null },
        uPlaneSize: { value: new THREE.Vector2(1, 1) },
        uImageSize: { value: new THREE.Vector2(1, 1) },
        uVelocity: { value: 0 },
        uTime: { value: 0 },
      };
      this.geometry = new THREE.PlaneBufferGeometry(1, 1, 88, 88);
      this.mesh = new THREE.Mesh(
        this.geometry,
        new THREE.ShaderMaterial({
          uniforms: this.uniforms,
          vertexShader,
          fragmentShader,
          transparent: true,
        }),
      );
      this.scene.add(this.mesh);
      this.media.classList.add("work-shader-media");
      this.media.appendChild(this.renderer.domElement);
      this.createTexture();
      this.resize();
      requestAnimationFrame(() => this.resize());
      if ("ResizeObserver" in window) {
        this.resizeObserver = new ResizeObserver(() => this.resize());
        this.resizeObserver.observe(this.media);
      }
    }

    createTexture() {
      const texture = new THREE.Texture(this.image);
      texture.needsUpdate = true;
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      this.uniforms.uTexture.value = texture;
      this.uniforms.uImageSize.value.set(this.image.naturalWidth || 1, this.image.naturalHeight || 1);
      this.media.classList.add("is-shader-ready");
    }

    resize() {
      const rect = this.media.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      this.renderer.setSize(width, height, false);
      this.uniforms.uPlaneSize.value.set(width, height);
      this.mesh.scale.set(2, 2, 1);
    }

    update(time, velocity) {
      const rect = this.media.getBoundingClientRect();
      const isVisible = rect.bottom > 0 && rect.top < window.innerHeight;
      if (!isVisible) return;

      this.uniforms.uVelocity.value = velocity;
      this.uniforms.uTime.value = time * 0.001;
      this.renderer.render(this.scene, this.camera);
    }
  }

  const shaderItems = [];

  shaderImages.forEach((image) => {
    if (!image.complete || !image.naturalWidth) {
      image.addEventListener("load", () => shaderItems.push(new WorkShaderImage(image)), { once: true });
      return;
    }
    shaderItems.push(new WorkShaderImage(image));
  });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      shaderItems.forEach((item) => item.resize());
    }, 80);
  });

  const animate = (time) => {
    const velocity = updateGlobalVelocity();
    shaderItems.forEach((item) => item.update(time, velocity));
    window.requestAnimationFrame(animate);
  };

  window.requestAnimationFrame(animate);
}

const initWorkArchivePreviews = () => {
  const previewQuery = window.matchMedia("(min-width: 1181px) and (hover: hover) and (pointer: fine)");
  const mediaItems = [...document.querySelectorAll(".work-archive .work-card__media[data-preview-images]")];
  if (!previewQuery.matches || reducedMotion || !mediaItems.length) return;

  mediaItems.forEach((media) => {
    const sources = media.dataset.previewImages.split("|").filter(Boolean);
    const cover = media.querySelector(":scope > img");
    if (!sources.length || !cover) return;

    sources.forEach((source) => {
      const image = new Image();
      image.src = source;
    });

    const track = document.createElement("span");
    track.className = "work-card__preview-track";
    track.setAttribute("aria-hidden", "true");

    const createSlide = (source, current = false) => {
      const slide = document.createElement("img");
      slide.className = `work-card__preview-slide${current ? " is-current" : ""}`;
      slide.alt = "";
      slide.decoding = "async";
      slide.src = source;
      return slide;
    };

    const slides = [cover.currentSrc || cover.src, ...sources].map((source, index) => (
      createSlide(source, index === 0)
    ));
    track.append(...slides);
    media.appendChild(track);

    let activeIndex = 0;
    let timer = 0;
    let previewing = false;
    let hovered = false;
    let focused = false;

    const show = (index) => {
      slides[activeIndex].classList.remove("is-current");
      activeIndex = index;
      slides[activeIndex].classList.add("is-current");
    };

    const start = () => {
      if (previewing) return;
      window.clearInterval(timer);
      previewing = true;
      show(1);
      if (slides.length < 3) return;
      timer = window.setInterval(() => {
        const nextIndex = activeIndex >= slides.length - 1 ? 1 : activeIndex + 1;
        show(nextIndex);
      }, 1500);
    };

    const stop = () => {
      if (!previewing) return;
      previewing = false;
      window.clearInterval(timer);
      timer = 0;
      show(0);
    };

    const syncPreviewState = () => {
      if (hovered || focused) start();
      else stop();
    };

    media.addEventListener("pointerenter", () => {
      hovered = true;
      syncPreviewState();
    });
    media.addEventListener("pointerleave", () => {
      hovered = false;
      syncPreviewState();
    });
    media.addEventListener("focus", () => {
      focused = true;
      syncPreviewState();
    });
    media.addEventListener("blur", () => {
      focused = false;
      syncPreviewState();
    });
  });
};

initWorkArchivePreviews();


