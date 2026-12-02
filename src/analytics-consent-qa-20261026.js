import { pages } from './analytics-pages.js';

// Basic Consent Mode: the Google library is not requested before acceptance.
const ID = 'G-PPGXVP30FV';
const KEY = 'effepinna:analytics-consent:v1';
const DAYS = 180;
const DISABLE = `ga-disable-${ID}`;
const PREFIX = 'effepinna';
window[DISABLE] = true;
// Explicit browser opt-out for Fabio and QA. Never infer internal users by IP.
// Activate once per browser/origin with ?effepinna_qa=on; use off to reset.
const QA_KEY = 'effepinna:analytics-qa:v1';
let qaMemory = null;
try {
  const qaAction = new URLSearchParams(location.search).get('effepinna_qa');
  if (qaAction === 'on' || qaAction === 'off') {
    qaMemory = qaAction === 'on';
    if (qaMemory) localStorage.setItem(QA_KEY, 'on');
    else localStorage.removeItem(QA_KEY);
  }
} catch { /* Explicit on still blocks this page if storage is unavailable. */ }
function isQA() {
  try { return localStorage.getItem(QA_KEY) === 'on' || qaMemory === true; }
  catch { return qaMemory === true; }
}
const language = document.documentElement.lang.slice(0, 2);
const lang = ['it', 'en', 'es'].includes(language) ? language : 'it';
const copy = {
  it: { title: 'Privacy e cookie', text: 'Effepinna studio usa Google Analytics per capire quali pagine vengono visitate. È facoltativo: si carica solo se accetti. Puoi cambiare scelta in qualsiasi momento.', accept: 'Accetta', reject: 'Rifiuta', preferences: 'Preferenze cookie', policy: 'Informativa privacy e cookie', close: 'Chiudi', accepted: 'Analytics è attivo.', denied: 'Analytics è disattivato.', unknown: 'Analytics è disattivato fino alla tua scelta.' },
  en: { title: 'Privacy and cookies', text: 'Effepinna studio uses Google Analytics to understand which pages are visited. It is optional and loads only if you accept. You can change your choice at any time.', accept: 'Accept', reject: 'Reject', preferences: 'Cookie preferences', policy: 'Privacy and cookie information', close: 'Close', accepted: 'Analytics is enabled.', denied: 'Analytics is disabled.', unknown: 'Analytics is disabled until you choose.' },
  es: { title: 'Privacidad y cookies', text: 'Effepinna studio utiliza Google Analytics para conocer qué páginas se visitan. Es opcional y se carga solo si aceptas. Puedes cambiar tu elección en cualquier momento.', accept: 'Aceptar', reject: 'Rechazar', preferences: 'Preferencias de cookies', policy: 'Información de privacidad y cookies', close: 'Cerrar', accepted: 'Analytics está activado.', denied: 'Analytics está desactivado.', unknown: 'Analytics está desactivado hasta que elijas.' },
}[lang];
const siteRoot = new URL('../', import.meta.url);
const policyURL = new URL(`${lang === 'it' ? '' : `${lang}/`}privacy.html`, siteRoot);
let memoryChoice = null;
let memoryOnly = false;
let ui, panel, status, closeButton, preferenceButton;
let libraryPromise;
let sent = false;
let expirationTimer;

function validChoice(saved) {
  if (saved?.version !== 1 || !['accepted', 'denied'].includes(saved.status) || !Number.isFinite(saved.expires) || saved.expires <= Date.now() || saved.expires > Date.now() + DAYS * 86400000 + 60000) return null;
  return saved;
}

function readChoice() {
  if (memoryOnly) return validChoice(memoryChoice);
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    return validChoice(saved);
  } catch { return validChoice(memoryChoice); }
}

function clearCookies() {
  // Only cookies created with this integration's prefix; never cart/currency data.
  const names = document.cookie.split(';').map(c => c.trim().split('=')[0]).filter(n => /^effepinna_ga(?:_|$)/.test(n));
  const host = location.hostname.split('.');
  const domains = ['', ...host.map((_, i) => host.slice(i).join('.'))];
  for (const name of names) for (const domain of domains) {
    document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${domain ? `; Domain=${domain}` : ''}${location.protocol === 'https:' ? '; Secure' : ''}`;
  }
}

function sanitizedPage() {
  let pathname = location.pathname;
  if (pathname.endsWith('/index.html')) pathname = pathname.slice(0, -10);
  const title = pages[pathname];
  if (!title) return null; // Unknown/private paths, cart and 404 are not measured.
  let referrer = '';
  try { if (document.referrer) referrer = new URL(document.referrer).origin + '/'; } catch { /* empty */ }
  return { page_location: location.origin + pathname, page_title: title, page_referrer: referrer };
}

function gtag(...args) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(arguments);
}

function loadLibrary() {
  if (libraryPromise) return libraryPromise;
  gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  libraryPromise = new Promise(resolve => {
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'origin';
    script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
    script.onload = () => resolve(true);
    script.onerror = () => { script.remove(); libraryPromise = undefined; resolve(false); };
    document.head.append(script);
  });
  return libraryPromise;
}

async function enable() {
  // Local previews and copies must never send data to the production property.
  if (isQA() || !['effepinnastudio.com', 'www.effepinnastudio.com'].includes(location.hostname)) return;
  const metadata = sanitizedPage();
  if (!metadata) return;
  if (!await loadLibrary() || isQA() || readChoice()?.status !== 'accepted') return;
  if (!window[DISABLE] && sent) return;
  window[DISABLE] = false;
  gtag('consent', 'update', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  if (sent) return;
  // Fixed public-page metadata, never the live URL query, fragment or form values.
  gtag('set', metadata);
  gtag('js', new Date());
  gtag('config', ID, { ...metadata, send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, cookie_prefix: PREFIX, cookie_expires: DAYS * 86400, cookie_update: false, cookie_flags: 'SameSite=Lax;Secure' });
  gtag('event', 'page_view', metadata);
  sent = true;
}

function synchronize() {
  const choice = readChoice();
  clearTimeout(expirationTimer);
  if (choice) expirationTimer = setTimeout(synchronize, Math.min(choice.expires - Date.now() + 1, 2147483647));
  if (!isQA() && choice?.status === 'accepted') enable();
  else {
    window[DISABLE] = true;
    clearCookies();
    // ga-disable is set first, so revocation does not send a consent ping.
    if (libraryPromise) gtag('consent', 'update', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  }
  if (status) status.textContent = isQA() ? copy.denied : copy[choice?.status || 'unknown'];
  if (panel && !choice) showPanel(false);
}

function choose(value) {
  if (value === 'denied') window[DISABLE] = true;
  memoryChoice = { version: 1, status: value, expires: Date.now() + DAYS * 86400000 };
  try { localStorage.setItem(KEY, JSON.stringify(memoryChoice)); memoryOnly = false; } catch { memoryOnly = true; }
  synchronize();
  panel.hidden = true;
  preferenceButton.hidden = false;
  preferenceButton.focus({ preventScroll: true });
}

function showPanel(focus = true) {
  const choice = readChoice();
  status.textContent = isQA() ? copy.denied : copy[choice?.status || 'unknown'];
  closeButton.hidden = !choice;
  panel.hidden = false;
  preferenceButton.hidden = true;
  if (focus) panel.querySelector('button').focus({ preventScroll: true });
}

function mount() {
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = new URL('analytics-consent.css?v=20261009-ga4-01', import.meta.url).href;
  document.head.append(style);
  ui = document.createElement('div');
  ui.className = 'effe-consent';
  panel = document.createElement('section');
  panel.className = 'effe-consent-panel';
  panel.setAttribute('aria-labelledby', 'effe-consent-title');
  panel.innerHTML = `<div class="effe-consent-copy"><h2 id="effe-consent-title">${copy.title}</h2><p>${copy.text}</p><p class="effe-consent-status" aria-live="polite"></p><a href="${policyURL.href}">${copy.policy} ↗</a></div><div class="effe-consent-actions"><button type="button" data-choice="accepted">${copy.accept}</button><button type="button" data-choice="denied">${copy.reject}</button><button type="button" class="effe-consent-close">${copy.close}</button></div>`;
  status = panel.querySelector('.effe-consent-status');
  closeButton = panel.querySelector('.effe-consent-close');
  panel.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', () => choose(button.dataset.choice)));
  preferenceButton = document.createElement('button');
  preferenceButton.type = 'button';
  preferenceButton.className = 'effe-consent-preferences';
  preferenceButton.textContent = copy.preferences;
  preferenceButton.addEventListener('click', () => showPanel());
  closeButton.addEventListener('click', () => { panel.hidden = true; preferenceButton.hidden = false; preferenceButton.focus({ preventScroll: true }); });
  panel.addEventListener('keydown', event => { if (event.key === 'Escape' && readChoice()) closeButton.click(); });
  ui.append(panel, preferenceButton);
  document.body.append(ui);
  if (readChoice()) { panel.hidden = true; preferenceButton.hidden = false; }
  else showPanel(false);
  synchronize();
}

window.addEventListener('storage', event => { if (event.key === QA_KEY || event.key === null) qaMemory = null; if (event.key === KEY || event.key === QA_KEY || event.key === null) { memoryChoice = null; memoryOnly = false; synchronize(); } });
window.addEventListener('pageshow', synchronize);
document.addEventListener('visibilitychange', () => { if (!document.hidden) synchronize(); });
synchronize();
// Do not interfere with the site's existing loader or its inert elements.
if (window.EffepinnaLoading?.finished) window.EffepinnaLoading.finished.then(mount);
else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
else mount();


