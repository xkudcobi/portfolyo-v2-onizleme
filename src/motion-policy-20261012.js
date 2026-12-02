(() => {
  if (window.EffepinnaMotionPolicy) return;
  const nativeMatchMedia = window.matchMedia.bind(window);
  const nativeMotionQuery = nativeMatchMedia('(prefers-reduced-motion: reduce)');
  const nativeReduced = nativeMotionQuery.matches;
  const normalize = query => String(query)
    .replace(/\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/gi, '(min-width: 0px)')
    .replace(/\(\s*prefers-reduced-motion(?:\s*:\s*reduce)?\s*\)/gi, '(max-width: 0px)');
  // Site-authored motion stays enabled. Other media features retain native behavior.
  window.matchMedia = query => nativeMatchMedia(normalize(query));
  const policy = { nativeReduced, nativeMotionQuery, cssRulesUpdated: 0 };
  window.EffepinnaMotionPolicy = policy;
  function media(list) {
    if (!list || typeof list.mediaText !== 'string' || !list.mediaText.includes('prefers-reduced-motion')) return;
    list.mediaText = normalize(list.mediaText);
    policy.cssRulesUpdated++;
  }
  function sheet(stylesheet) {
    if (!stylesheet) return;
    try {
      media(stylesheet.media);
      for (const rule of stylesheet.cssRules) {
        if (rule.media) media(rule.media);
        if (rule.styleSheet) sheet(rule.styleSheet);
        if (rule.cssRules) rules(rule.cssRules);
      }
    } catch (_) {
      // Cross-origin stylesheets belong to external components, not this site.
    }
  }
  function rules(list) {
    for (const rule of list) {
      if (rule.media) media(rule.media);
      if (rule.styleSheet) sheet(rule.styleSheet);
      if (rule.cssRules) rules(rule.cssRules);
    }
  }
  function apply() {
    for (const stylesheet of document.styleSheets) sheet(stylesheet);
  }
  // A stylesheet load precedes deferred animation controllers. Inline styles
  // and later same-origin styles are handled as they enter the document.
  document.addEventListener('load', event => {
    if (event.target?.tagName === 'LINK' || event.target?.tagName === 'STYLE') sheet(event.target.sheet);
  }, true);
  new MutationObserver(records => {
    if (records.some(record => record.target?.nodeName === 'STYLE' || [...record.addedNodes].some(node => node.nodeName === 'STYLE' || node.nodeName === 'LINK'))) apply();
  }).observe(document.head, { childList: true, subtree: true, characterData: true });
  document.addEventListener('DOMContentLoaded', apply, { once: true });
  window.addEventListener('pageshow', apply);
  apply();
})();


