// One owner for each pair: hover/focus changes widths, never typography.
const query=matchMedia('(min-width:761px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
const pairs=[...document.querySelectorAll('.project-pair')];
pairs.forEach((pair,index)=>{
 const cards=[...pair.querySelectorAll('.project-tile')],rest=index%2?.57:.45;
 if(cards.length!==2)return;
 let value=rest,target=rest,frame=0,previous=0;
 const tick=time=>{frame=0;const dt=previous?Math.min((time-previous)/1000,.05):.016;previous=time;value+=(target-value)*(1-Math.exp(-dt/.18));if(Math.abs(target-value)<.0001)value=target;pair.style.setProperty('--pair-left',`${value*100}%`);if(value!==target)frame=requestAnimationFrame(tick);};
 const size=()=>{
  cancelAnimationFrame(frame);frame=0;value=target=rest;
  pair.style.removeProperty('height');pair.style.removeProperty('--pair-left');
  if(innerWidth>760)pair.style.height=`${pair.offsetHeight}px`;
 };
 document.fonts.ready.then(size);addEventListener('resize',size);
 const set=side=>{target=query.matches?(side===0?.59:side===1?.41:rest):rest;if(!frame)frame=requestAnimationFrame(tick);};
 cards.forEach((card,i)=>{card.addEventListener('pointerenter',()=>set(i));card.addEventListener('focusin',()=>set(i));});
 pair.addEventListener('pointerleave',()=>{const focused=cards.findIndex(card=>card.contains(document.activeElement));set(focused);});
 pair.addEventListener('focusout',event=>{if(!pair.contains(event.relatedTarget))set(-1);});
 query.addEventListener('change',()=>{cancelAnimationFrame(frame);frame=0;value=target=rest;pair.style.removeProperty('--pair-left');});
});
// Complete entrances at rest and keep revealed tiles visible on scroll reversals.
if(window.gsap){const motion=matchMedia('(prefers-reduced-motion:no-preference)'),animations=new Map();
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){animations.get(e.target)?.play();observer.unobserve(e.target);}}),{rootMargin:'0px 0px -8% 0px'});
 const sync=()=>{observer.disconnect();animations.forEach(a=>a.revert());animations.clear();if(!motion.matches)return;document.querySelectorAll('.project-media,.project-copy > *,.work-outro-copy :is(h2,h3,p)').forEach(e=>{if(e.closest('[data-project-static]'))return;animations.set(e,gsap.fromTo(e,{opacity:0,y:18},{opacity:1,y:0,duration:.65,ease:'power2.out',paused:true}));observer.observe(e);});};
 document.querySelector('.project-archive')?.addEventListener('focusin',event=>{animations.forEach((a,e)=>{if(event.target.closest('.project-tile')?.contains(e))a.pause().progress(1);});});
 motion.addEventListener('change',sync);sync();}


