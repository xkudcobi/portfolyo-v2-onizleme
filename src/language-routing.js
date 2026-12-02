import { translatedPages } from './translation-pages.js?v=20261009-02';

const pages = new Set(translatedPages);
const siteRoot = new URL('../', import.meta.url);
const labels = {
  it: { it: 'Italiano, lingua corrente', en: 'Inglese', es: 'Spagnolo' },
  en: { it: 'Italian', en: 'English, current language', es: 'Spanish' },
  es: { it: 'Italiano', en: 'Inglés', es: 'Español, idioma actual' },
};

export function languageURL(language, value = location.href) {
  if (!['it', 'en', 'es'].includes(language)) return null;
  const url = new URL(value, location.href);
  if (url.origin !== siteRoot.origin || !url.pathname.startsWith(siteRoot.pathname)) return null;
  let path = url.pathname.slice(siteRoot.pathname.length).replace(/^(?:en|es)\//u, '');
  if (!path || path.endsWith('/')) path += 'index.html';
  // Pages hosts detail URLs without .html; keep the reviewed page inventory authoritative.
  if (!pages.has(path) && pages.has(path + '.html')) path += '.html';
  if (!pages.has(path) && pages.has(path + '/index.html')) path += '/index.html';
  // A real 404 is served at the missing address, not at /404.html.
  if (!pages.has(path) && document.body?.classList.contains('error404-page')) path = '404.html';
  if (!pages.has(path)) return null;
  url.pathname = siteRoot.pathname + (language === 'it' ? '' : language + '/') + path;
  return url;
}

export function initLanguageRouting() {
  const switcher = document.querySelector('.menu-languages');
  const current = document.documentElement.lang;
  if (!switcher || !languageURL(current) || switcher.dataset.languageRouting) return;
  switcher.dataset.languageRouting = 'ready';
  for (const control of switcher.querySelectorAll('[lang]')) {
    const language = control.lang;
    const name = labels[current]?.[language];
    if (name) {
      control.title = name;
      control.setAttribute('aria-label', name);
    }
    if (control.tagName !== 'BUTTON') continue;
    control.disabled = false;
    control.addEventListener('click', () => {
      const destination = languageURL(language);
      if (!destination) return;
      const form = document.querySelector('#catalog-product-form');
      if (form) {
        const values = new FormData(form);
        for (const key of ['color', 'size', 'quantity']) {
          if (values.has(key)) destination.searchParams.set(key, values.get(key));
        }
      }
      location.assign(destination.href);
    });
  }
}

initLanguageRouting();


