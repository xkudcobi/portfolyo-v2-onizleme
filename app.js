const { projects } = window.PORTFOLIO;
const grid = document.querySelector('#project-grid');
const dialog = document.querySelector('#project-dialog');
const escape = (value) => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const webProjects = ['photobooth', 'goldbeans', 'baraka-mimarlik', 'junk', 'bizz'];
grid.innerHTML = projects.map((p, i) => `<article class="project-card" data-category="${webProjects.includes(p.slug) ? 'web' : 'product'}"><button data-project="${escape(p.slug)}" aria-label="${escape(p.title)} projesini incele"><div class="project-art ${escape(p.slug)}">${p.slug === 'bizz' ? '<img src="assets/bizz.png" alt="bızz proje görünümü" loading="lazy">' : `<span class="art-number">${String(i+1).padStart(2,'0')} / ${escape(p.year)}</span><span class="wordmark">${escape(p.title)}</span><span class="art-note">${escape(p.kind)}</span>`}</div><div class="project-meta"><span>${escape(p.kind)}</span><span>${escape(p.year)} ↗</span></div><h3>${escape(p.title)}</h3><p>${escape(p.summary)}</p></button></article>`).join('');
let lastProjectButton;
grid.addEventListener('click', event => {
  const button = event.target.closest('[data-project]');
  if (!button) return;
  const p = projects.find(p => p.slug === button.dataset.project);
  lastProjectButton = button;
  document.querySelector('#project-detail').innerHTML = `<div class="tags">${escape(p.kind)} · ${escape(p.year)}</div><h2 id="detail-title">${escape(p.title)}</h2><p>${escape(p.lede)}</p><div class="tags">${p.stack.map(escape).join(' / ')}</div><div class="detail-links">${p.links.filter(l => /^https?:\/\//.test(l.href)).map(l => `<a href="${escape(l.href)}" target="_blank" rel="noopener noreferrer">${escape(l.label)} ↗</a>`).join('')}</div>${p.slug === 'bizz' ? '<img src="assets/bizz.png" alt="bızz proje kapağı">' : ''}${p.sections.map(s => `<section><h3>${escape(s.heading)}</h3>${s.body.map(t => `<p>${escape(t)}</p>`).join('')}</section>`).join('')}${p.draft ? '<p>Bu proje metni taslak aşamasındadır.</p>' : ''}`;
  dialog.showModal();
  dialog.scrollTop = 0;
  document.body.classList.add('locked');
});
document.querySelector('.close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if (e.target === dialog) { const r = dialog.getBoundingClientRect(); if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close(); } });
dialog.addEventListener('close', () => {document.body.classList.remove('locked');lastProjectButton?.focus();});
document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('[data-filter]').forEach(b => {b.classList.toggle('active', b === button);b.setAttribute('aria-pressed',String(b === button));});
  document.querySelectorAll('.project-card').forEach(card => {card.hidden = button.dataset.filter !== 'all' && card.dataset.category !== button.dataset.filter;});
}));
const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('#menu');
function toggleMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
  menu.classList.toggle('open', open);menu.inert = !open;
  document.querySelector('main').inert = open;
  document.body.classList.toggle('locked', open);
  if(open) menu.querySelector('a').focus(); else menuButton.focus();
}
menuButton.addEventListener('click', () => toggleMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => toggleMenu(false)));
document.addEventListener('keydown', e => {
  if(menuButton.getAttribute('aria-expanded') !== 'true') return;
  if(e.key === 'Escape') toggleMenu(false);
  if(e.key === 'Tab') {
    const nodes = [...menu.querySelectorAll('a'), menuButton];
    const current = nodes.indexOf(document.activeElement);
    e.preventDefault();nodes[(current + (e.shiftKey ? -1 : 1) + nodes.length) % nodes.length].focus();
  }
});
function clock() {document.querySelector('#clock').textContent = new Intl.DateTimeFormat('tr-TR', {timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'}).format(new Date());}
clock();setInterval(clock, 30000);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const letters = [...document.querySelectorAll('.letters span')].map(el => ({el,x:0,y:0,vx:0,vy:0,angle:0,drag:false}));
let frame;
function paint(l) {l.el.style.transform = `translate(${l.x}px, ${l.y}px) rotate(${l.angle}deg)`;}
function animate() {
  let moving = false;
  for(const l of letters) {
    if(l.drag) continue;
    if(Math.abs(l.vx)+Math.abs(l.vy)>.15 || Math.abs(l.x)+Math.abs(l.y)>.5) {
      l.vx=(l.vx-l.x*.012)*.89;l.vy=(l.vy-l.y*.012)*.89;
      l.x+=l.vx;l.y+=l.vy;l.angle=l.x*.035;paint(l);moving=true;
    } else {l.x=0;l.y=0;l.angle=0;paint(l);}
  }
  frame=moving ? requestAnimationFrame(animate) : null;
}
letters.forEach(l => {
  let px,py;
  l.el.addEventListener('pointerdown', e => {if(e.button!==0)return;l.drag=true;px=e.clientX;py=e.clientY;l.vx=0;l.vy=0;l.el.setPointerCapture(e.pointerId);l.el.style.zIndex=3;});
  l.el.addEventListener('pointermove', e => {if(!l.drag)return;const dx=e.clientX-px,dy=e.clientY-py;l.vx=dx*.6;l.vy=dy*.6;l.x=Math.max(-innerWidth*.2,Math.min(innerWidth*.2,l.x+dx));l.y=Math.max(-130,Math.min(130,l.y+dy));l.angle=l.x*.035;px=e.clientX;py=e.clientY;paint(l);});
  function release(){if(!l.drag)return;l.drag=false;l.el.style.zIndex='';if(reduced.matches){l.x=l.y=l.angle=0;paint(l);}else if(!frame)frame=requestAnimationFrame(animate);}
  l.el.addEventListener('pointerup',release);l.el.addEventListener('pointercancel',release);l.el.addEventListener('lostpointercapture',release);
});
document.querySelector('.reset').addEventListener('click', () => {cancelAnimationFrame(frame);frame=null;letters.forEach(l => {l.x=l.y=l.vx=l.vy=l.angle=0;l.drag=false;paint(l);});});
