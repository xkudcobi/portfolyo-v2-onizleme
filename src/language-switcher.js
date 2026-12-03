import { initLanguageRouting } from './language-routing.js?v=20261009-launch-01';
import { initBrandNameProtection } from './brand-name.js?v=20261009-01';

const INK = "var(--brand-ink)";
const PAPER = "var(--brand-paper)";

const parseRgb = (value) => {
  const match = value.match(/rgba?\(([^)]+)\)/i);
  if (!match) return null;
  const [red, green, blue, alpha = "1"] = match[1].split(",").map((part) => part.trim());
  return {
    red: Number.parseFloat(red),
    green: Number.parseFloat(green),
    blue: Number.parseFloat(blue),
    alpha: Number.parseFloat(alpha),
  };
};

const linearChannel = value => {
  const channel = value / 255;
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
};

const foregroundFor = ({ red, green, blue }) => {
  const luminance = 0.2126 * linearChannel(red) + 0.7152 * linearChannel(green) + 0.0722 * linearChannel(blue);
  return luminance < 0.18 ? PAPER : INK;
};

export function initLanguageSwitcher() {
  initBrandNameProtection();

  let shopStylesheet = document.querySelector('link[data-shop-navigation]');
  let shopLink = document.querySelector(".site-shop-link");
  if (!shopLink) {
    shopStylesheet=document.createElement('link');
    shopStylesheet.rel='stylesheet';
    shopStylesheet.dataset.shopNavigation='';
    shopStylesheet.href=new URL('./shop-navigation.css?v=20260926-menu-open-contrast-02',import.meta.url).href;
    document.head.append(shopStylesheet);
    shopLink=document.createElement('a');
    shopLink.className='site-shop-link';
    shopLink.href="https://github.com/xkudcobi";
    shopLink.setAttribute('aria-label','GitHub projeleri');
    shopLink.title='GitHub projeleri';
    const redIcon=document.createElement('img');
    redIcon.className='site-shop-icon site-shop-icon--red';
    redIcon.src=new URL('../assets/personal/icons/projects.svg',import.meta.url).href;
    redIcon.alt='';
    const whiteIcon=document.createElement('img');
    whiteIcon.className='site-shop-icon site-shop-icon--white';
    whiteIcon.src=new URL('../assets/personal/icons/projects-white.svg',import.meta.url).href;
    whiteIcon.alt='';
    shopLink.append(redIcon, whiteIcon);
    document.body.append(shopLink);
    const bodyBackground = parseRgb(getComputedStyle(document.body).backgroundColor);
    shopLink.dataset.theme = bodyBackground && foregroundFor(bodyBackground) === PAPER ? "inverse" : "default";
  }
  const switcher = document.querySelector(".menu-languages");
  const menuToggle = document.querySelector(".menu-toggle");
  if (!switcher || !menuToggle) return;

  switcher.classList.add("site-language-switcher");
  document.body.insertBefore(switcher, menuToggle);

  let frame = 0;

  const foregroundUnder = (element) => {
    const rect = element.getBoundingClientRect();
    const x = Math.min(window.innerWidth - 1, Math.max(0, rect.left + rect.width / 2));
    const y = Math.min(window.innerHeight - 1, Math.max(0, rect.top + rect.height / 2));
    // elementsFromPoint includes the full stack. The filter below already skips
    // navigation, so hiding/restoring it only forced extra style/layout flushes.
    const elements = document.elementsFromPoint(x, y);

    for (const candidate of elements) {
      if (candidate.closest(".menu-toggle, .pixel-menu, .site-shop-link, .site-language-switcher")) continue;
      const candidateStyle = getComputedStyle(candidate);
      if (candidateStyle.visibility === "hidden" || Number.parseFloat(candidateStyle.opacity) < 0.05) continue;
      let current = candidate;
      while (current) {
        const color = parseRgb(getComputedStyle(current).backgroundColor);
        if (color && color.alpha > 0.05) return foregroundFor(color);
        current = current.parentElement;
      }
    }

    return INK;
  };

  const updateColor = () => {
    frame = 0;

    if (document.body.classList.contains("is-menu-open")) {
      const menuForeground = getComputedStyle(document.body).getPropertyValue("--menu-foreground").trim();
      switcher.style.setProperty("--language-switcher-color", menuForeground || PAPER);
      return;
    }

    switcher.style.setProperty("--language-switcher-color", foregroundUnder(switcher));
    shopLink.dataset.theme = foregroundUnder(shopLink) === PAPER ? "inverse" : "default";
  };

  const requestUpdate = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(updateColor);
  };

  const bodyObserver = new MutationObserver(requestUpdate);
  bodyObserver.observe(document.body, {
    attributes: true,
    attributeFilter: ["class", "data-menu-theme"],
  });

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate, { passive: true });
  window.addEventListener("load", () => window.requestAnimationFrame(requestUpdate), { once: true });
  shopStylesheet?.addEventListener("load", () => window.requestAnimationFrame(requestUpdate), { once: true });
  const updateWhenPositioned = () => {
    if (getComputedStyle(shopLink).position === "fixed") {
      requestUpdate();
      return;
    }
    window.requestAnimationFrame(updateWhenPositioned);
  };
  updateWhenPositioned();
}


