// Protect the name, including new UI text, from browser translation.
// Animation stages remain whole: their glyph measurements and physics are untouched.
export function initBrandNameProtection() {
  const excluded = 'script,style,textarea,option,title,[translate="no"],.notranslate,#letters,.news-wordmark,.news-letter-stage';
  const protect = node => {
    if (node.nodeType === Node.TEXT_NODE) {
      const parent = node.parentElement;
      if (!parent || parent.closest(excluded) || !/(?<!\w)effepinna(?!\w)/iu.test(node.nodeValue)) return;
      if (/^\s*effepinna\s*$/iu.test(node.nodeValue) && parent.childNodes.length === 1) {
        parent.setAttribute('translate', 'no');
        parent.classList.add('notranslate');
        return;
      }
      // Text inside SVG uses SVG elements; do not insert HTML spans into it.
      if (parent.closest('svg')) {
        parent.setAttribute('translate', 'no');
        parent.classList.add('notranslate');
        return;
      }
      const fragment = document.createDocumentFragment();
      let start = 0;
      for (const match of node.nodeValue.matchAll(/(?<!\w)effepinna(?!\w)/giu)) {
        fragment.append(document.createTextNode(node.nodeValue.slice(start, match.index)));
        const name = document.createElement('span');
        name.setAttribute('translate', 'no'); name.className = 'notranslate';
        name.textContent = match[0]; fragment.append(name);
        start = match.index + match[0].length;
      }
      fragment.append(document.createTextNode(node.nodeValue.slice(start)));
      node.replaceWith(fragment);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches(excluded)) return;
    [...node.childNodes].forEach(protect);
  };
  protect(document.documentElement);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') protect(record.target);
      else record.addedNodes.forEach(protect);
    }
  });
  observer.observe(document.documentElement, {subtree: true, childList: true, characterData: true});
}


