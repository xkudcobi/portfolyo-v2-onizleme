// Authored copy is translated before animation; this handles generated UI states.
(() => {
  const configuration = window.EffepinnaTranslation;
  if (!configuration || !['en', 'es'].includes(configuration.language)) return;
  const messages = configuration.messages || {};
  const pages = new Set(configuration.pages || []);
  const unreviewed = new Set();
  const attributes = ['aria-label', 'aria-roledescription', 'alt', 'title', 'placeholder',
    'data-label', 'data-gallery-label', 'data-gallery-alt', 'data-video-title'];
  const photoKeys = ['Vista frontale', 'Vista in prospettiva', 'Vista laterale',
    'Altra prospettiva', 'Altra vista', 'Fronte', 'Retro', 'Indossata · fronte',
    'Indossata · altra vista', 'Dettaglio'];
  const photoSources = new Map(photoKeys.map(key => [key.toLowerCase(), key]));
  const patterns = [
    [/^Lettera (.), trascina o usa le frecce$/u, 'Lettera {letter}, trascina o usa le frecce', ['letter']],
    [/^Ingrandisci immagine (\d+) di (\d+): (.+)$/u,
      'Ingrandisci immagine {index} di {total}: {label}', ['index', 'total', 'label']],
    [/^Immagine (\d+) di (\d+)$/u, 'Immagine {index} di {total}', ['index', 'total']],
    [/^Prezzi in (EUR|USD) · Catalogo Fourthwall aggiornato al (.+)$/u,
      'Prezzi in {currency} · Catalogo Fourthwall aggiornato al {date}', ['currency', 'date']],
    [/^Prezzi in (EUR|USD) forniti da Fourthwall$/u,
      'Prezzi in {currency} forniti da Fourthwall', ['currency']],
    [/^Da (.+\b(?:EUR|USD))$/u, 'Da {amount}', ['amount']],
    [/^Vista (\d+)$/iu, 'Vista {index}', ['index']],
    [/^Riproduci (.+)$/u, 'Riproduci {title}', ['title']],
    [/^Quantità (.+)$/u, 'Quantità {product}', ['product']],
    [/^Rimuovi (.+)$/u, 'Rimuovi {product}', ['product']],
    [/^Mostra:? (.+)$/u, 'Mostra {view}', ['view']],
    [/^Ingrandisci (.+)$/u, 'Ingrandisci {product}', ['product']],
  ];

  function translate(value) {
    if (typeof value !== 'string' || !value.trim()) return value;
    const key = value.trim();
    if (/^effepinna$/iu.test(key)) return value;
    let translated;
    if (Object.hasOwn(messages, key)) translated = messages[key];
    else {
      for (const [pattern, source, names] of patterns) {
        const match = key.match(pattern);
        const template = messages[source];
        if (!match || typeof template !== 'string') continue;
        translated = template;
        names.forEach((name, index) => {
          const content = match[index + 1];
          let replacement = ['title', 'label', 'view'].includes(name) ? translate(content) : content;
          if (name === 'label') replacement = replacement.replace(/^(?:Mostra:?|Show:?|Mostrar:?)\s+/u, '');
          if (name === 'view' && (photoSources.has(content.toLowerCase()) || /^vista \d+$/iu.test(content))) {
            replacement = replacement.charAt(0).toLowerCase() + replacement.slice(1);
          }
          translated = translated.replace(`{${name}}`, () => replacement);
        });
        break;
      }
      // Gallery captions combine a photo label with an unchanged variant colour/name.
      if (translated === undefined && photoSources.has(key.toLowerCase())) {
        translated = messages[photoSources.get(key.toLowerCase())];
      }
      if (translated === undefined && key.includes(' · ')) {
        const parts = key.split(' · ');
        const result = [];
        for (let index = 0; index < parts.length; index += 1) {
          const pair = parts.slice(index, index + 2).join(' · ');
          if (index + 1 < parts.length && photoSources.has(pair.toLowerCase())) {
            result.push(translate(pair)); index += 1;
          } else result.push(translate(parts[index]));
        }
        const combined = result.join(' · ');
        if (combined !== key) translated = combined;
      }
    }
    if (typeof translated !== 'string') {
      if (/^(?:Riproduci |Pausa |Riprendi |Lettera |Immagine |Ingrandisci |Mostra |Prezzi in |Verifica |Quantità |Rimuovi |Vista )/u.test(key)) {
        unreviewed.add(key);
      }
      return value;
    }
    return value.slice(0, value.indexOf(key)) + translated + value.slice(value.indexOf(key) + key.length);
  }

  let siteRoot;
  try {
    siteRoot = configuration.siteRoot ? new URL(configuration.siteRoot, document.baseURI) : null;
    if (siteRoot && !siteRoot.pathname.endsWith('/')) siteRoot.pathname += '/';
  } catch { siteRoot = null; }

  function localizeURL(value) {
    if (!value) return value;
    // An Italian asset base must not move same-document links out of the current language.
    if (value.startsWith('#')) {
      try { return new URL(value, location.href).href; } catch { return value; }
    }
    if (!siteRoot) return value;
    let url;
    try { url = new URL(value, document.baseURI); } catch { return value; }
    if (url.origin !== location.origin || !url.pathname.startsWith(siteRoot.pathname)) return value;
    let relative = url.pathname.slice(siteRoot.pathname.length);
    // Explicit language links are kept as authored; same-page switches are not overridden.
    if (/^(?:en|es)\//u.test(relative)) {
      if (url.pathname === location.pathname && url.hash && !url.search && location.search) {
        url.search = location.search;
        return url.href;
      }
      return value;
    }
    if (!relative || relative.endsWith('/')) relative += 'index.html';
    if (!pages.has(relative) && pages.has(relative + '.html')) relative += '.html';
    if (!pages.has(relative) && pages.has(relative + '/index.html')) relative += '/index.html';
    if (!pages.has(relative)) return value;
    url.pathname = siteRoot.pathname + configuration.language + '/' + relative;
    return url.href;
  }

  function translateAttributes(element) {
    for (const attribute of attributes) {
      const value = element.getAttribute(attribute);
      if (!value) continue;
      const translated = translate(value);
      if (translated !== value) element.setAttribute(attribute, translated);
    }
    const photoLabels = element.getAttribute('data-photo-labels');
    if (photoLabels) {
      try {
        const labels = JSON.parse(photoLabels);
        if (Array.isArray(labels) && labels.every(label => typeof label === 'string')) {
          const translated = labels.map(translate);
          if (translated.some((label, index) => label !== labels[index])) {
            element.setAttribute('data-photo-labels', JSON.stringify(translated));
          }
        }
      } catch { /* Invalid author data remains untouched. */ }
    }
    if (element.matches('.product-mobile-slide img')) {
      const alt = element.getAttribute('alt');
      const description = alt?.replace(/^(?:Mostra:?|Show:?|Mostrar:?)\s+/u, '');
      if (description !== alt) element.setAttribute('alt', description);
    }
    if (element.matches('a[href],area[href]') && !element.hasAttribute('download')
        && !element.closest('.menu-languages,.site-language-switcher,[data-language-switcher]')) {
      const href = element.getAttribute('href');
      const translated = localizeURL(href);
      if (translated !== href) element.setAttribute('href', translated);
    }
  }

  function walk(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      // Animation glyphs are parts of a name, never standalone Italian words.
      if (node.parentElement?.closest('script,style,textarea,[translate="no"],.notranslate,#letters,.phys-letter,.news-wordmark,.news-letter-stage')) return;
      const value = translate(node.nodeValue);
      if (value !== node.nodeValue) node.nodeValue = value;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches('script,style')) return;
    translateAttributes(node);
    node.childNodes.forEach(walk);
  }
  const observer = new MutationObserver(records => {
    const added = new Set();
    for (const record of records) {
      if (record.type === 'childList') record.addedNodes.forEach(node => added.add(node));
      else if (record.type === 'characterData') walk(record.target);
      else translateAttributes(record.target);
    }
    added.forEach(walk);
  });
  observer.observe(document.documentElement, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: [...attributes, 'data-photo-labels', 'href'],
  });
  walk(document.documentElement);
  // Read-only helpers let checks exercise real mappings without duplicating them.
  window.EffepinnaLocalize = Object.freeze({ translate, localizeURL, unreviewed });
})();


