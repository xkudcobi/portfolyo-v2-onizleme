import { initLanguageSwitcher } from "./language-switcher.js?v=20261009-brand-01";
import { initNewsBulge } from "./news-bulge.js?v=20261005-responsive-02";
import { initRadialNavigation } from "./radial-navigation.js?v=20261005-03";
import { createRagdollTouchSurface } from './ragdoll-touch.js?v=20261008-02';

import {
  CHARACTER_SIZE as SOURCE_SIZE,
  CHARACTER_POINTS as SOURCE_POINTS,
  CHARACTER_PARTS,
  CHARACTER_FACES,
  characterDistance
} from './character-rig.js';

initLanguageSwitcher();

const HEAD_IDLE_SRC = CHARACTER_FACES.idleAnimation;
const HEAD_HIT_SRC = CHARACTER_FACES.impact;
const PARTS = {...CHARACTER_PARTS, head: {...CHARACTER_PARTS.head, src: HEAD_IDLE_SRC}};
const CONSTRAINTS = [
  ["neck", "pelvis", 0.995],
  ["shoulderL", "shoulderR", 0.995],
  ["shoulderL", "neck", 0.985],
  ["shoulderR", "neck", 0.985],
  ["shoulderL", "pelvis", 0.86],
  ["shoulderR", "pelvis", 0.86],
  ["shoulderL", "hipL", 0.92],
  ["shoulderR", "hipR", 0.92],
  ["hipL", "hipR", 0.995],
  ["hipL", "pelvis", 0.99],
  ["hipR", "pelvis", 0.99],
  ["headTop", "headCenter", 0.995],
  ["headCenter", "neck", 0.995],
  ["headTop", "neck", 0.72],
  ["shoulderL", "elbowL", 0.99],
  ["elbowL", "wristL", 0.99],
  ["wristL", "handL", 0.96],
  ["shoulderR", "elbowR", 0.99],
  ["elbowR", "wristR", 0.99],
  ["wristR", "handR", 0.96],
  ["hipL", "kneeL", 0.99],
  ["kneeL", "ankleL", 0.99],
  ["ankleL", "footL", 0.96],
  ["hipR", "kneeR", 0.99],
  ["kneeR", "ankleR", 0.99],
  ["ankleR", "footR", 0.96],
].map(([a, b, stiff]) => ({a, b, length: characterDistance(a, b), stiff}));

const canvas=document.getElementById("stage");
const ctx=canvas.getContext("2d");
const lettersLayer=document.getElementById("letters");
const hero=document.querySelector(".hero");
const objectLayer=document.getElementById("objectLayer");
const headElement=document.getElementById("ragdollHead");
const ragdollCursorHint=document.getElementById("ragdollCursorHint");
const ragdollControls=document.querySelector(".home-opening .controls");
const fineHoverPointer=window.matchMedia("(hover: hover) and (pointer: fine)");
const OBJECT_SOURCES=[
  {src:"assets/personal/object-brief.svg"},
  {src:"assets/personal/object-cubo1.svg"},
  {src:"assets/personal/object-cubo2.svg"},
  {src:"assets/personal/object-document.svg"},
  {src:"assets/personal/object-feedback.svg"},
  {src:"assets/personal/object-feedback2.svg"},
  {src:"assets/personal/object-feedback3.svg"},
  {src:"assets/personal/object-mail.svg"},
  {src:"assets/personal/object-palma.svg"},
  {src:"assets/personal/object-pizza.svg"},
  {src:"assets/personal/object-portatile.svg"},
  {src:"assets/personal/object-sedia1.svg"},
  {src:"assets/personal/object-sedia2.svg"},
  {src:"assets/personal/object-tavolo.svg"},
  {src:"assets/personal/object-tv-animata-prova2.svg"},
  {src:"assets/personal/object-keyboard.svg",size:0.8,desktopSize:0.5},
  {src:"assets/personal/object-vignelli-canon.svg",size:0.5,desktopSize:0.29},
  {src:"assets/personal/object-graphic-tablet.svg",size:0.7,desktopSize:0.4},
  {src:"assets/personal/object-tablet-pen.svg",size:0.38,desktopSize:0.32}
];
if(headElement)headElement.src=HEAD_IDLE_SRC;

const coarsePointer=window.matchMedia('(any-pointer: coarse)');
let DPR=Math.min(window.devicePixelRatio||1,coarsePointer.matches?1.5:2);
let pts={}, scale=1, offset={x:0,y:0}, active=false, dragging=null, draggingObject=null, dragOffset={x:0,y:0}, objectDragOffset={x:0,y:0};
let pointer={x:0,y:0,down:false}, letters=[], sprites={}, spriteMasks={}, settleCounter=0;
let headHitSprite=null, headHitUntil=0, headCurrentSrc=HEAD_IDLE_SRC;
let ragdollHint={
  x:0,
  y:0,
  targetX:0,
  targetY:0,
  hasPosition:false,
  pointerInside:false,
  pointerEligible:false,
  visible:false,
  suppressedUntilExit:false,
  lastFrameTime:0,
  nextHitTestTime:0
};
let objectSprites=OBJECT_SOURCES.map(({src,size=1,desktopSize=size})=>({
  src,
  size,
  desktopSize,
  im:null,
  isAnimated:/\.gif(?:\?|$)/i.test(src),
  fallbackWidth:src.includes("tv-animata-prova2")?200:null,
  fallbackHeight:src.includes("tv-animata-prova2")?184:null
})), fallingObjects=[], nextObjectIndex=0;
let bounds={w:window.innerWidth,h:window.innerHeight};

function measureBounds(){
  bounds.w=hero?.clientWidth||window.innerWidth;
  bounds.h=hero?.clientHeight||window.innerHeight;
}

function localPointer(event){
  const rect=canvas.getBoundingClientRect();
  return {x:event.clientX-rect.left,y:event.clientY-rect.top};
}

function resize(){
  const previous={...bounds,scale,offset:{...offset},dpr:DPR};
  DPR=Math.min(window.devicePixelRatio||1,coarsePointer.matches?1.5:2);
  measureBounds();
  if(Object.keys(pts).length&&previous.w===bounds.w&&previous.h===bounds.h&&previous.dpr===DPR)return;
  canvas.width=Math.floor(bounds.w*DPR);
  canvas.height=Math.floor(bounds.h*DPR);
  canvas.style.width=bounds.w+"px";
  canvas.style.height=bounds.h+"px";
  ctx.setTransform(DPR,0,0,DPR,0,0);
  if(!Object.keys(pts).length){resetAll();return;}
  // Safari's address bar resizes the viewport while scrolling. Preserve the pose.
  computePlacement();
  const ratio=scale/previous.scale;
  for(const p of Object.values(pts)){
    for(const key of ['x','oldX'])p[key]=offset.x+(p[key]-previous.offset.x)*ratio;
    for(const key of ['y','oldY'])p[key]=offset.y+(p[key]-previous.offset.y)*ratio;
  }
  for(const item of fallingObjects){
    for(const key of ['x','oldX'])item[key]*=bounds.w/previous.w;
    for(const key of ['y','oldY'])item[key]*=bounds.h/previous.h;
  }
  refreshLetterMetrics();draw();syncHeroLoop();
}

function computePlacement(){
  const mobileLayout=bounds.w<=760;
  scale=mobileLayout
    ?Math.min(bounds.h*0.67/SOURCE_SIZE.h,bounds.w*0.45/SOURCE_SIZE.visualWidth,0.90)
    :Math.min(bounds.h*0.60/SOURCE_SIZE.h,bounds.w*0.27/SOURCE_SIZE.visualWidth,0.90);
  offset.x=bounds.w*(mobileLayout?0.54:0.50)-(SOURCE_SIZE.w*0.5)*scale;
  offset.y=bounds.h*0.50-(SOURCE_SIZE.h*0.5)*scale;
}
function sourceToWorld(p){return {x:offset.x+p[0]*scale,y:offset.y+p[1]*scale};}

function resetPoints(){
  pts={};
  for(const [name,p] of Object.entries(SOURCE_POINTS)){
    const w=sourceToWorld(p);
    pts[name]={x:w.x,y:w.y,oldX:w.x,oldY:w.y,pinned:false};
  }
}

function wordmarkFontSize(){
  const rootStyle=getComputedStyle(document.documentElement);
  return parseFloat(rootStyle.fontSize)*parseFloat(getComputedStyle(hero).getPropertyValue("--type-wordmark"));
}

function refreshLetterMetrics(){
  const font=wordmarkFontSize();
  const rest=wordmarkRestPosition(font);
  for(const letter of letters){
    const ratio=font/letter.visualH;
    const previousRest={x:letter.restX,y:letter.restY};
    letter.el.style.fontSize=font+"px";
    const width=parseFloat(getComputedStyle(letter.el).width);
    const nextRest={x:rest.x+width/2,y:rest.y};
    // Reflow the resting wordmark; carry only the physical displacement/velocity.
    // Scaling absolute coordinates by viewport width squeezes or spaces glyphs.
    for(const key of ['x','oldX'])letter[key]=nextRest.x+(letter[key]-previousRest.x)*ratio;
    for(const key of ['y','oldY'])letter[key]=nextRest.y+(letter[key]-previousRest.y)*ratio;
    letter.restX=nextRest.x;
    letter.restY=nextRest.y;
    letter.w=Math.max(width*0.86,font*0.34);
    letter.visualW=width;
    letter.h=font*0.70;
    letter.visualH=font;
    rest.x+=width;
  }
  syncWordmarkRoles();
  syncLetters();
}

function syncWordmarkRoles(){
  const left=document.body.classList.contains("editorial-2026")
    ?parseFloat(getComputedStyle(hero.querySelector(".hero-signature")).left)
    :bounds.w<=760?Math.max(8,bounds.w*0.018):Math.max(28,bounds.w*0.018);
  hero.style.setProperty("--wordmark-left",left+"px");
  hero.style.setProperty("--wordmark-width",letters.reduce((width,letter)=>width+letter.visualW,0)+"px");
}

function wordmarkRestPosition(font){
  const mobileLayout=bounds.w<=760;
  const x=document.body.classList.contains("editorial-2026")
    ?parseFloat(getComputedStyle(hero.querySelector(".hero-signature")).left)
    :mobileLayout?Math.max(8,bounds.w*0.018):Math.max(28,bounds.w*0.018);
  const y=mobileLayout
    ?bounds.h-Math.max(20,bounds.h*0.03)-font*0.36-20
    :bounds.h-Math.max(44,bounds.h*0.065)-font*0.36;
  return {x,y};
}

function resetLetters(){
  lettersLayer.setAttribute('translate','no');
  lettersLayer.classList.add('notranslate');
  lettersLayer.innerHTML="";
  letters=[];
  const text="kudret";
  const font=wordmarkFontSize();
  let {x,y}=wordmarkRestPosition(font);
  for(const ch of text){
    const el=document.createElement("div");
    el.className="phys-letter notranslate";
    el.setAttribute('translate','no');
    el.textContent=ch;
    el.style.fontSize=font+"px";
    lettersLayer.appendChild(el);
    const r=el.getBoundingClientRect();
    letters.push({
      el,x:x+r.width/2,y,oldX:x+r.width/2,oldY:y,
      restX:x+r.width/2,restY:y,
      w:Math.max(r.width*0.86,font*0.34),
      visualW:r.width,h:font*0.70,visualH:font,
      angle:0,av:0
    });
    x+=r.width;
  }
  syncWordmarkRoles();
  syncLetters();
}
function syncLetters(){
  for(const l of letters){
    l.el.style.transform=`translate(${l.x-l.visualW/2}px, ${l.y-l.visualH/2}px) rotate(${l.angle}rad)`;
  }
}

function loadImage(src){
  return new Promise(resolve=>{
    const im=new Image();
    im.onload=()=>resolve(im);
    im.onerror=()=>resolve(null);
    im.src=src;
  });
}

function loadSprites(){
  const partLoads=Promise.all(Object.entries(PARTS).map(([name,part])=>loadImage(part.src).then(im=>{
    if(!im)return;
    sprites[name]=im;
      const mask=document.createElement("canvas");
      mask.width=im.width;
      mask.height=im.height;
      const maskCtx=mask.getContext("2d");
      maskCtx.drawImage(im,0,0);
      spriteMasks[name]=maskCtx;
  })));
  const headHitLoad=loadImage(HEAD_HIT_SRC).then(im=>{
    headHitSprite=im;
  });
  return Promise.all([partLoads,headHitLoad]);
}

function loadObjectSprites(){
  return Promise.all(objectSprites.map(sprite=>loadImage(sprite.src).then(im=>{
    sprite.im=im;
  })));
}
let objectAssetsTask;
const prepareObjectSprites=()=>objectAssetsTask||=loadObjectSprites();

function triggerHeadHit(){
  if(!headHitSprite)return;
  headHitUntil=Math.max(headHitUntil,performance.now()+500);
}

function syncHeadElement(){
  const part=PARTS.head;
  const im=sprites.head;
  if(!headElement||!im)return;

  const hitActive=performance.now()<headHitUntil&&headHitSprite;
  const desiredSrc=hitActive?HEAD_HIT_SRC:HEAD_IDLE_SRC;
  if(headCurrentSrc!==desiredSrc){
    headCurrentSrc=desiredSrc;
    headElement.src=desiredSrc;
  }

  const A=pts[part.pointA], B=pts[part.pointB];
  const [ax,ay]=part.anchorA, [bx,by]=part.anchorB;
  const srcAng=Math.atan2(by-ay,bx-ax);
  const dstAng=Math.atan2(B.y-A.y,B.x-A.x);
  const srcLen=Math.hypot(bx-ax,by-ay)||1;
  const dstLen=Math.hypot(B.x-A.x,B.y-A.y)||1;
  const s=dstLen/srcLen;

  headElement.style.width=`${im.width}px`;
  headElement.style.height=`${im.height}px`;
  headElement.style.transform=`translate(${A.x}px, ${A.y}px) rotate(${dstAng-srcAng}rad) scale(${s}) translate(${-ax}px, ${-ay}px)`;
}

function resetAll(){
  finishDrag();
  computePlacement();
  resetPoints();
  resetLetters();
  for(const o of fallingObjects){
    if(o.el)o.el.remove();
  }
  fallingObjects=[];
  active=false;
  settleCounter=0;
  dragging=null;
  draggingObject=null;
  pointer.down=false;
  draw();
  syncHeroLoop();
}
function activate(){
  if(active)return;
  active=true;
  settleCounter=0;
  for(const p of Object.values(pts)){p.oldX=p.x;p.oldY=p.y;}
  syncHeroLoop();
}

function revealRagdollControls(){
  if(!ragdollControls?.classList.contains("is-waiting"))return;
  ragdollControls.classList.remove("is-waiting");
  ragdollControls.removeAttribute("aria-hidden");
  ragdollControls.removeAttribute("inert");
}
function nearestPoint(x,y){
  let best=null,bestD=1e15;
  for(const [name,p] of Object.entries(pts)){
    const d=(p.x-x)*(p.x-x)+(p.y-y)*(p.y-y);
    if(d<bestD){bestD=d;best=name;}
  }
  return bestD<120*120?best:null;
}

function pointHitsPart(x,y,name){
  const part=PARTS[name], im=sprites[name];
  if(!im)return false;
  const A=pts[part.pointA], B=pts[part.pointB];
  const [ax,ay]=part.anchorA, [bx,by]=part.anchorB;
  const srcAng=Math.atan2(by-ay,bx-ax);
  const dstAng=Math.atan2(B.y-A.y,B.x-A.x);
  const srcLen=Math.hypot(bx-ax,by-ay)||1;
  const dstLen=Math.hypot(B.x-A.x,B.y-A.y)||1;
  const s=dstLen/srcLen;
  const angle=dstAng-srcAng;
  const cos=Math.cos(-angle), sin=Math.sin(-angle);
  const dx=x-A.x, dy=y-A.y;
  const localX=(dx*cos-dy*sin)/s+ax;
  const localY=(dx*sin+dy*cos)/s+ay;
  if(localX<0||localX>im.width||localY<0||localY>im.height)return false;
  const mask=spriteMasks[name];
  if(!mask)return true;
  return mask.getImageData(Math.floor(localX),Math.floor(localY),1,1).data[3]>8;
}

function hitRagdoll(x,y){
  return Object.keys(PARTS)
    .sort((a,b)=>PARTS[b].z-PARTS[a].z)
    .some(name=>pointHitsPart(x,y,name));
}

function hitObject(x,y){
  for(let i=fallingObjects.length-1;i>=0;i--){
    const o=fallingObjects[i];
    const cos=Math.cos(-o.angle), sin=Math.sin(-o.angle);
    const dx=x-o.x, dy=y-o.y;
    const localX=dx*cos-dy*sin;
    const localY=dx*sin+dy*cos;
    if(Math.abs(localX)<=o.w/2&&Math.abs(localY)<=o.h/2)return o;
  }
  return null;
}

function setRagdollHintVisible(visible){
  if(!ragdollCursorHint||ragdollHint.visible===visible)return;
  ragdollHint.visible=visible;
  ragdollCursorHint.classList.toggle("is-visible",visible);
}

function pointerHitsRagdoll(){
  return ragdollHint.pointerInside
    &&ragdollHint.pointerEligible
    &&fineHoverPointer.matches
    &&!hitObject(pointer.x,pointer.y)
    &&hitRagdoll(pointer.x,pointer.y);
}

function refreshRagdollHintHit(){
  const overRagdoll=pointerHitsRagdoll();
  if(ragdollHint.suppressedUntilExit){
    if(!pointer.down&&!overRagdoll)ragdollHint.suppressedUntilExit=false;
    setRagdollHintVisible(false);
    return;
  }
  setRagdollHintVisible(!pointer.down&&overRagdoll);
}

function updateRagdollHintPointer(event){
  const p=localPointer(event);
  pointer.x=p.x;
  pointer.y=p.y;
  ragdollHint.targetX=p.x;
  ragdollHint.targetY=p.y;
  ragdollHint.pointerEligible=event.pointerType==="mouse";
  const rect=canvas.getBoundingClientRect();
  ragdollHint.pointerInside=event.clientX>=rect.left
    &&event.clientX<=rect.right
    &&event.clientY>=rect.top
    &&event.clientY<=rect.bottom;
  if(!ragdollHint.hasPosition){
    ragdollHint.x=p.x;
    ragdollHint.y=p.y;
    ragdollHint.hasPosition=true;
  }
  refreshRagdollHintHit();
  if(heroReady)syncHeroLoop();
}

function suppressRagdollHintUntilExit(){
  ragdollHint.suppressedUntilExit=true;
  setRagdollHintVisible(false);
}

function updateRagdollHintFrame(){
  if(!ragdollCursorHint||!ragdollHint.hasPosition)return;
  const now=performance.now();
  const dt=ragdollHint.lastFrameTime?Math.min((now-ragdollHint.lastFrameTime)/1000,.05):1/60;
  ragdollHint.lastFrameTime=now;
  const follow=1-Math.exp(-dt*28);
  ragdollHint.x+=(ragdollHint.targetX-ragdollHint.x)*follow;
  ragdollHint.y+=(ragdollHint.targetY-ragdollHint.y)*follow;
  ragdollCursorHint.style.setProperty("--ragdoll-hint-x",`${ragdollHint.x}px`);
  ragdollCursorHint.style.setProperty("--ragdoll-hint-y",`${ragdollHint.y}px`);

  if(now>=ragdollHint.nextHitTestTime){
    ragdollHint.nextHitTestTime=now+50;
    refreshRagdollHintHit();
  }
}

function startDragAt(event){
  if(pointer.down||event.isPrimary===false||(event.pointerType==='mouse'&&event.button!==0))return;
  const p=localPointer(event);
  pointer.x=p.x;
  pointer.y=p.y;
  const touchTarget=event.target.closest?.('[data-ragdoll-point-a]');
  const objectTarget=touchTarget?null:hitObject(pointer.x,pointer.y);
  if(objectTarget){
    pointer.down=true;
    draggingObject=objectTarget;
    dragging=null;
    objectDragOffset.x=objectTarget.x-pointer.x;
    objectDragOffset.y=objectTarget.y-pointer.y;
    objectTarget.av*=0.2;
    captureDrag(event);
    return;
  }
  let target=null;
  if(touchTarget){
    const a=touchTarget.dataset.ragdollPointA,b=touchTarget.dataset.ragdollPointB;
    target=Math.hypot(pts[a].x-pointer.x,pts[a].y-pointer.y)<Math.hypot(pts[b].x-pointer.x,pts[b].y-pointer.y)?a:b;
  }else if(hitRagdoll(pointer.x,pointer.y))target=nearestPoint(pointer.x,pointer.y);
  if(!target){
    pointer.down=false;
    dragging=null;
    draggingObject=null;
    return;
  }
  revealRagdollControls();
  prepareObjectSprites();
  suppressRagdollHintUntilExit();
  activate();
  pointer.down=true;
  dragging=target;
  dragOffset.x=pts[target].x-pointer.x;
  dragOffset.y=pts[target].y-pointer.y;
  captureDrag(event);
}

let dragPointerId=null;
function captureDrag(event){
  event.preventDefault();
  dragPointerId=event.pointerId;
  canvas.setPointerCapture(event.pointerId);
  hero.dataset.grabState='grabbing';
  syncHeroLoop();
}

function integrate(){
  if(!active)return;
  const gravity=0.45,damping=0.989,wallBounce=-0.25;
  const m=10,floor=bounds.h-m;
  for(const [name,p] of Object.entries(pts)){
    let vx=(p.x-p.oldX)*damping;
    let vy=(p.y-p.oldY)*damping;
    p.oldX=p.x;p.oldY=p.y;
    p.x+=vx;p.y+=vy+gravity;
    let hitBoundary=false;

    if(p.x<m){p.x=m;p.oldX=p.x+vx*wallBounce;hitBoundary=true;}
    if(p.x>bounds.w-m){p.x=bounds.w-m;p.oldX=p.x+vx*wallBounce;hitBoundary=true;}
    if(p.y<m){p.y=m;p.oldY=p.y+vy*wallBounce;hitBoundary=true;}
    if(p.y>floor){
      p.y=floor;
      const groundedVX=vx*0.18;
      p.oldY=p.y;
      p.oldX=Math.abs(groundedVX)<0.02?p.x:(p.x-groundedVX);
      hitBoundary=true;
    }
    if(hitBoundary&&(dragging||Math.hypot(vx,vy)>2.4))triggerHeadHit();
  }

  if(dragging&&pointer.down){
    const p=pts[dragging];
    const x=pointer.x+dragOffset.x;
    const y=pointer.y+dragOffset.y;
    p.x=x;p.y=y;
    p.oldX=x;p.oldY=y;
    settleCounter=0;
  }
}

function satisfy(list,iterations=1){
  for(let iter=0;iter<iterations;iter++){
    for(const c of list){
      const a=pts[c.a], b=pts[c.b];
      let dx=b.x-a.x, dy=b.y-a.y;
      const d=Math.sqrt(dx*dx+dy*dy)||0.0001;
      const target=c.length*scale;
      const diff=(d-target)/d;
      const force=diff*0.5*(c.stiff??1);
      const ox=dx*force, oy=dy*force;
      if(!a.pinned){a.x+=ox;a.y+=oy;}
      if(!b.pinned){b.x-=ox;b.y-=oy;}
    }
  }
}

function applySoftGroundLock(){
  if(!active||dragging)return;
  const floor=bounds.h-10;
  const values=Object.values(pts);
  let contacts=0,avgSpeed=0;
  for(const p of values){
    const vx=p.x-p.oldX,vy=p.y-p.oldY;
    avgSpeed+=Math.hypot(vx,vy);
    if(p.y>=floor-1.5)contacts++;
  }
  avgSpeed/=values.length||1;

  // Keeps dead-weight fall, but removes endless side sliding after contact.
  if(contacts>0){
    const horizontalFriction=contacts>=2?0.72:0.84;
    const verticalDamping=contacts>=2?0.92:0.98;
    for(const p of values){
      let vx=(p.x-p.oldX)*horizontalFriction;
      let vy=(p.y-p.oldY)*verticalDamping;
      if(Math.abs(vx)<0.02)vx=0;
      if(Math.abs(vy)<0.02)vy=0;
      if(p.y>floor){p.y=floor;if(vy>0)vy=0;}
      p.oldX=p.x-vx;
      p.oldY=p.y-vy;
    }
  }

  if(contacts&&avgSpeed<0.16)settleCounter++;
  else settleCounter=0;

  if(settleCounter>16){
    for(const p of values){if(p.y>floor)p.y=floor;p.oldX=p.x;p.oldY=p.y;}
    active=false;
    settleCounter=0;
  }
}


function enforceUprightHead(){
  const neck=pts.neck, hc=pts.headCenter, ht=pts.headTop;
  if(!neck||!hc||!ht)return;
  const centerOffset=(SOURCE_POINTS.neck[1]-SOURCE_POINTS.headCenter[1])*scale;
  const topOffset=(SOURCE_POINTS.neck[1]-SOURCE_POINTS.headTop[1])*scale;
  const lock=dragging ? 0.18 : 0.30;
  const targetX = neck.x;
  const targetCY = neck.y-centerOffset;
  const targetTY = neck.y-topOffset;
  hc.x += (targetX-hc.x)*lock;
  ht.x += (targetX-ht.x)*(lock+0.05);
  hc.y += (targetCY-hc.y)*lock;
  ht.y += (targetTY-ht.y)*(lock+0.05);
  hc.oldX += (hc.x-hc.oldX)*0.18;
  ht.oldX += (ht.x-ht.oldX)*0.18;
  hc.oldY += (hc.y-hc.oldY)*0.18;
  ht.oldY += (ht.y-ht.oldY)*0.18;
}

function updateLetters(){
  for(const l of letters){
    const vx=(l.x-l.oldX)*0.965, vy=(l.y-l.oldY)*0.965;
    l.oldX=l.x;l.oldY=l.y;
    l.x+=vx;l.y+=vy;
    l.av=Math.max(-0.055,Math.min(0.055,l.av));
    l.angle+=l.av;l.av*=0.88;
    const pad=4;
    if(l.x<l.w/2+pad){l.x=l.w/2+pad;l.oldX=l.x+vx*-0.3;}
    if(l.x>bounds.w-l.w/2-pad){l.x=bounds.w-l.w/2-pad;l.oldX=l.x+vx*-0.3;}
    if(l.y<l.h/2+pad){l.y=l.h/2+pad;l.oldY=l.y+vy*-0.3;}
    if(l.y>bounds.h-l.h/2-pad){l.y=bounds.h-l.h/2-pad;l.oldY=l.y+vy*-0.3;}
  }
}

function collideLetters(){
  if(!active)return;
  const hitPoints=["headCenter","shoulderL","shoulderR","elbowL","elbowR","wristL","wristR","handL","handR","pelvis","kneeL","kneeR","ankleL","ankleR","footL","footR"];
  for(const l of letters){
    for(const name of hitPoints){
      const p=pts[name];
      const dx=p.x-l.x, dy=p.y-l.y;
      const hw=l.w/2+26, hh=l.h/2+26;
      if(Math.abs(dx)<hw&&Math.abs(dy)<hh){
        const impactSpeed=Math.hypot(p.x-p.oldX,p.y-p.oldY);
        if(dragging||impactSpeed>1.1)triggerHeadHit();
        const nx=dx/hw, ny=dy/hh;
        const push=10;
        l.x-=nx*push;
        l.y-=ny*push*0.55;
        l.av+=nx*0.035;
        p.x+=nx*push*0.22;
        p.y+=ny*push*0.10;
      }
    }
  }
}



function collideLetterPairs(){
  if(letters.length<2)return;
  for(let i=0;i<letters.length;i++){
    for(let j=i+1;j<letters.length;j++){
      const a=letters[i], b=letters[j];
      let dx=b.x-a.x, dy=b.y-a.y;
      const minDX=(a.w+b.w)*0.48;
      const minDY=(a.h+b.h)*0.42;
      if(Math.abs(dx)<minDX && Math.abs(dy)<minDY){
        if(dx===0 && dy===0){ dx=0.01; dy=0.01; }
        const ox=minDX-Math.abs(dx);
        const oy=minDY-Math.abs(dy);
        if(ox<oy){
          const sx=Math.sign(dx)||1;
          const push=ox*0.5;
          a.x-=sx*push; b.x+=sx*push;
          a.av-=sx*0.008; b.av+=sx*0.008;
          const avxA=(a.x-a.oldX), avxB=(b.x-b.oldX);
          const mix=(avxA+avxB)*0.5;
          a.oldX=a.x-(mix-sx*0.35);
          b.oldX=b.x-(mix+sx*0.35);
        }else{
          const sy=Math.sign(dy)||1;
          const push=oy*0.5;
          a.y-=sy*push; b.y+=sy*push;
          const avyA=(a.y-a.oldY), avyB=(b.y-b.oldY);
          const mix=(avyA+avyB)*0.5;
          a.oldY=a.y-(mix-sy*0.25);
          b.oldY=b.y-(mix+sy*0.25);
        }
      }
    }
  }
}

function dropObject(){
  if(!objectSprites.length)return;
  let sprite=null;
  for(let tries=0;tries<objectSprites.length;tries++){
    const candidate=objectSprites[nextObjectIndex%objectSprites.length];
    nextObjectIndex++;
    if(candidate.im||candidate.isAnimated){
      sprite=candidate;
      break;
    }
  }
  if(!sprite)return;
  const mobileObjects=bounds.w<760;
  const responsiveScale=mobileObjects?0.9:1;
  const naturalWidth=sprite.im?.width||sprite.fallbackWidth||96;
  const naturalHeight=sprite.im?.height||sprite.fallbackHeight||96;
  const maxNatural=Math.max(naturalWidth,naturalHeight)||1;
  const maxAllowed=Math.min(bounds.w*(mobileObjects?0.38:0.22),bounds.h*0.44,mobileObjects?200:420);
  const objectSize=sprite.desktopSize;
  const sizeScale=Math.min(responsiveScale,maxAllowed/maxNatural)*objectSize;
  const w=naturalWidth*sizeScale;
  const h=naturalHeight*sizeScale;
  const x=Math.max(w,bounds.w*(0.22+Math.random()*0.56));
  const y=-h-Math.random()*70;
  const object={
    sprite,
    x,
    y,
    oldX:x-(Math.random()*8-4),
    oldY:y-(10+Math.random()*12),
    w,
    h,
    radius:Math.max(w,h)*0.42,
    angle:(Math.random()-.5)*0.45,
    av:(Math.random()-.5)*0.035
  };
  if(sprite.isAnimated&&objectLayer){
    const el=document.createElement("img");
    el.className="falling-object-gif";
    el.src=sprite.src;
    el.alt="";
    el.draggable=false;
    el.style.width=`${w}px`;
    object.el=el;
    objectLayer.appendChild(el);
  }
  fallingObjects.push(object);
  syncHeroLoop();
  if(fallingObjects.length>28){
    const removed=fallingObjects.shift();
    if(removed?.el)removed.el.remove();
  }
}

function updateObjects(){
  if(!fallingObjects.length)return;
  const gravity=0.52,damping=0.988;
  const floor=bounds.h-8;
  const maxSpin=0.045;

  for(const o of fallingObjects){
    if(o===draggingObject&&pointer.down){
      const targetX=pointer.x+objectDragOffset.x;
      const targetY=pointer.y+objectDragOffset.y;
      o.oldX=o.x;
      o.oldY=o.y;
      o.x=Math.max(o.radius,Math.min(bounds.w-o.radius,targetX));
      o.y=Math.max(o.radius*.4,Math.min(floor-o.radius,targetY));
      o.av*=0.72;
      continue;
    }
    const vx=(o.x-o.oldX)*damping;
    const vy=(o.y-o.oldY)*damping;
    o.oldX=o.x;
    o.oldY=o.y;
    o.x+=vx;
    o.y+=vy+gravity;
    o.angle+=o.av;
    o.av=Math.max(-maxSpin,Math.min(maxSpin,o.av*0.965));

    if(o.x<o.radius){o.x=o.radius;o.oldX=o.x+vx*-.30;o.av+=Math.sign(vy)*.004;}
    if(o.x>bounds.w-o.radius){o.x=bounds.w-o.radius;o.oldX=o.x+vx*-.30;o.av-=Math.sign(vy)*.004;}
    if(o.y<o.radius*.4){o.y=o.radius*.4;o.oldY=o.y+vy*-.22;o.av*=0.82;}
    if(o.y>floor-o.radius){
      o.y=floor-o.radius;
      o.oldY=o.y+vy*-.22;
      o.oldX=o.x-vx*.62;
      o.av+=Math.max(-0.006,Math.min(0.006,vx*.0015));
      if(Math.hypot(vx,vy)<1.2)o.av*=0.62;
    }
  }

  for(let i=0;i<fallingObjects.length;i++){
    for(let j=i+1;j<fallingObjects.length;j++){
      const a=fallingObjects[i], b=fallingObjects[j];
      let dx=b.x-a.x, dy=b.y-a.y;
      const d=Math.hypot(dx,dy)||0.0001;
      const min=a.radius+b.radius;
      if(d<min){
        const nx=dx/d, ny=dy/d;
        const push=(min-d)*0.5;
        a.x-=nx*push; a.y-=ny*push;
        b.x+=nx*push; b.y+=ny*push;
        const relativeSpeed=Math.hypot((a.x-a.oldX)-(b.x-b.oldX),(a.y-a.oldY)-(b.y-b.oldY));
        const spinKick=Math.min(0.008,relativeSpeed*0.0015);
        a.av=Math.max(-maxSpin,Math.min(maxSpin,a.av-nx*spinKick));
        b.av=Math.max(-maxSpin,Math.min(maxSpin,b.av+nx*spinKick));
        if(relativeSpeed<1.4){a.av*=0.74;b.av*=0.74;}
      }
    }
  }

  const hitPoints=["headCenter","headTop","neck","shoulderL","shoulderR","elbowL","elbowR","wristL","wristR","handL","handR","pelvis","kneeL","kneeR","ankleL","ankleR","footL","footR"];
  for(const o of fallingObjects){
    for(const name of hitPoints){
      const p=pts[name];
      if(!p)continue;
      let dx=p.x-o.x, dy=p.y-o.y;
      const d=Math.hypot(dx,dy)||0.0001;
      const min=o.radius+10;
      if(d<min){
        const nx=dx/d, ny=dy/d;
        const push=min-d;
        const impact=Math.hypot(o.x-o.oldX,o.y-o.oldY);
        o.x-=nx*push*.68;
        o.y-=ny*push*.68;
        p.x+=nx*push*.24;
        p.y+=ny*push*.24;
        o.oldX+=nx*push*.08;
        o.oldY+=ny*push*.08;
        o.av=Math.max(-maxSpin,Math.min(maxSpin,o.av-nx*.007));
        if(impact>1.6)triggerHeadHit();
        active=true;
      }
    }
  }

  for(const o of fallingObjects){
    for(const l of letters){
      const dx=o.x-l.x, dy=o.y-l.y;
      const hw=l.w/2+o.radius, hh=l.h/2+o.radius;
      if(Math.abs(dx)<hw&&Math.abs(dy)<hh){
        const overlapX=hw-Math.abs(dx);
        const overlapY=hh-Math.abs(dy);
        if(overlapX<overlapY){
          const sx=Math.sign(dx)||1;
          o.x+=sx*overlapX*.72;
          l.x-=sx*overlapX*.18;
          l.av-=sx*.018;
          o.av=Math.max(-maxSpin,Math.min(maxSpin,o.av+sx*.008));
        }else{
          const sy=Math.sign(dy)||1;
          o.y+=sy*overlapY*.72;
          l.y-=sy*overlapY*.12;
          o.oldY=o.y+(o.y-o.oldY)*-.24;
          o.av*=0.82;
        }
      }
    }
  }

  fallingObjects=fallingObjects.filter(o=>{
    const keep=o.y<bounds.h+Math.max(260,o.h*3);
    if(!keep&&o.el)o.el.remove();
    return keep;
  });
}

function drawPart(name){
  if(name==="head")return;
  const part=PARTS[name];
  const im=sprites[name];
  if(!im)return;
  const A=pts[part.pointA], B=pts[part.pointB];
  const [ax,ay]=part.anchorA, [bx,by]=part.anchorB;
  const srcAng=Math.atan2(by-ay,bx-ax);
  const dstAng=Math.atan2(B.y-A.y,B.x-A.x);
  const srcLen=Math.hypot(bx-ax,by-ay)||1;
  const dstLen=Math.hypot(B.x-A.x,B.y-A.y)||1;
  const s=dstLen/srcLen;

  ctx.save();
  ctx.translate(A.x,A.y);
  ctx.rotate(dstAng-srcAng);
  ctx.scale(s,s);
  ctx.drawImage(im,-ax,-ay);
  ctx.restore();
}

function drawObjects(){
  for(const o of fallingObjects){
    if(o.el)continue;
    const im=o.sprite.im;
    ctx.save();
    ctx.translate(o.x,o.y);
    ctx.rotate(o.angle);
    ctx.drawImage(im,-o.w/2,-o.h/2,o.w,o.h);
    ctx.restore();
  }
}

function syncObjectElements(){
  for(const o of fallingObjects){
    if(!o.el)continue;
    o.el.style.width=`${o.w}px`;
    o.el.style.transform=`translate(${o.x-o.w/2}px, ${o.y-o.h/2}px) rotate(${o.angle}rad)`;
  }
}

function draw(){
  ctx.clearRect(0,0,bounds.w,bounds.h);
  const sorted=Object.keys(PARTS).sort((a,b)=>PARTS[a].z-PARTS[b].z);
  for(const name of sorted)drawPart(name);
  drawObjects();
  syncObjectElements();
  syncHeadElement();
  heroTouch.update(pts,scale);
}
let heroFrame=null;
let heroReady=false;
let heroVisible=true;
let heroLastTime=0,heroAccumulator=0;
const touchRadii={head:90,torso:125,upperArmL:48,upperArmR:48,foreArmL:38,foreArmR:38,handL:38,handR:38,thighL:65,thighR:65,shinL:50,shinR:50,footL:48,footR:48};
const heroTouch=createRagdollTouchSurface(hero,Object.entries(PARTS).map(([name,part])=>({a:part.pointA,b:part.pointB,radius:touchRadii[name]})),startDragAt);

function heroNeedsFrame(){
  return active||pointer.down||performance.now()<headHitUntil||fallingObjects.some(o=>Math.hypot(o.x-o.oldX,o.y-o.oldY)>0.02||Math.abs(o.av)>0.001)
    ||letters.some(l=>Math.hypot(l.x-l.oldX,l.y-l.oldY)>0.02||Math.abs(l.av)>0.001)
    ||ragdollHint.visible&&(Math.abs(ragdollHint.x-ragdollHint.targetX)+Math.abs(ragdollHint.y-ragdollHint.targetY)>0.5);
}

function step(time){
  heroFrame=null;
  if(!heroReady||!heroVisible||document.hidden||document.body.classList.contains('is-loader-active'))return;
  heroAccumulator+=heroLastTime?Math.min(50,time-heroLastTime):1000/60;
  heroLastTime=time;
  let simulated=false;
  while(heroAccumulator>=1000/60){
    if(active){
      integrate();
      for(let i=0;i<8;i++)satisfy(CONSTRAINTS,1);
      enforceUprightHead();
      for(let i=0;i<2;i++)satisfy(CONSTRAINTS,1);
      applySoftGroundLock();collideLetters();
    }
    updateObjects();updateLetters();collideLetterPairs();
    heroAccumulator-=1000/60;simulated=true;
  }
  if(simulated){syncLetters();draw();}
  updateRagdollHintFrame();
  if(heroNeedsFrame())heroFrame=requestAnimationFrame(step);
  else heroLastTime=heroAccumulator=0;
}

function syncHeroLoop(){
  const shouldRun=heroReady&&heroVisible&&!document.hidden&&!document.body.classList.contains('is-loader-active')&&heroNeedsFrame();
  if(shouldRun&&!heroFrame)heroFrame=requestAnimationFrame(step);
  if(!shouldRun&&heroFrame){
    cancelAnimationFrame(heroFrame);
    heroFrame=null;
    heroLastTime=heroAccumulator=0;
  }
}

const heroLoopTarget=document.querySelector(".hero");
if(heroLoopTarget&&"IntersectionObserver" in window){
  const heroObserver=new IntersectionObserver(entries=>{
    heroVisible=entries[0].isIntersecting;
    syncHeroLoop();
  },{rootMargin:"15% 0px"});
  heroObserver.observe(heroLoopTarget);
}
document.addEventListener("visibilitychange",syncHeroLoop);
window.addEventListener('effepinna:content-ready',syncHeroLoop);

function finishDrag(event){
  if(event?.pointerId!==undefined&&event.pointerId!==dragPointerId)return;
  if(dragPointerId!==null){
    const releasedPointerId=dragPointerId;
    dragPointerId=null;
    if(canvas.hasPointerCapture(releasedPointerId))canvas.releasePointerCapture(releasedPointerId);
  }
  hero.dataset.grabState='idle';
  const releasedObject=draggingObject;
  pointer.down=false;
  dragging=null;
  draggingObject=null;
  if(releasedObject){
    releasedObject.av*=0.58;
    return;
  }
  if(active){
    settleCounter=0;
    for(const p of Object.values(pts)){
      const vx=p.x-p.oldX,vy=p.y-p.oldY;
      p.oldX=p.x-vx*0.12;
      p.oldY=p.y-vy*0.62;
    }
  }
}

canvas.addEventListener("pointerdown",startDragAt);
canvas.style.touchAction='pan-y';
window.addEventListener("pointermove",event=>{
  if(pointer.down&&event.pointerId!==dragPointerId)return;
  if(pointer.down)event.preventDefault();
  updateRagdollHintPointer(event);
},{passive:false});
window.addEventListener("pointerup",finishDrag);
window.addEventListener("pointercancel",finishDrag);
canvas.addEventListener('lostpointercapture',finishDrag);
window.addEventListener('blur',()=>finishDrag());
window.addEventListener('pagehide',()=>finishDrag());

document.getElementById("resetBtn").onclick=resetAll;
document.getElementById("objectBtn").onclick=()=>prepareObjectSprites().then(dropObject);
window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(k==="r")resetAll();});
window.addEventListener("resize",resize);

const wordmarkFontReady=document.fonts.load('700 1rem "Instrument Sans"','effepinna').catch(()=>[]);
wordmarkFontReady.then(refreshLetterMetrics);
const initialFontReady=Promise.race([wordmarkFontReady,new Promise(resolve=>setTimeout(resolve,1800))]);
const openingHeroReady=Promise.all([loadSprites(),initialFontReady]).then(()=>{
  resize();
  heroReady=true;
  draw();
  syncHeroLoop();
});
window.EffepinnaLoading?.track(openingHeroReady);

const gsapInstance=window.gsap;
const ScrollTriggerPlugin=window.ScrollTrigger;
if(gsapInstance&&ScrollTriggerPlugin){
  gsapInstance.registerPlugin(ScrollTriggerPlugin);
}

initRadialNavigation();

function initWorkStacking(){
  const work=document.querySelector(".work");
  if(!work)return;
  work.classList.remove("is-gsap-stacked");
}

initWorkStacking();

function initWorkBulge(){
  if(document.body.classList.contains("editorial-2026")){
    const section=document.querySelector('.home-blog');
    if(!section)return;
    const eligible=matchMedia('(min-width: 761px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let near=false,loading=false,started=false;
    const prepare=()=>{
      if(!near||!eligible.matches||loading||started)return;
      const start=()=>{loading=false;started=true;initNewsBulge();};
      if(window.THREE){start();return;}
      loading=true;
      const script=document.createElement('script');
      script.src=new URL('../vendor/three.min.js',import.meta.url).href;
      script.async=true;script.onload=start;script.onerror=()=>{loading=false;script.remove();};
      document.head.append(script);
    };
    new IntersectionObserver(entries=>{near=entries[0].isIntersecting;prepare();},{rootMargin:'1600px'}).observe(section);
    eligible.addEventListener('change',prepare);
    return;
  }
  const THREE=window.THREE;
  const interactionQuery=window.matchMedia("(min-width: 761px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  if(!THREE)return;

  const medias=[...document.querySelectorAll(document.body.classList.contains("editorial-2026") ? ".home-blog__featured-media, .home-blog__thumbnail" : ".work-media, .home-blog__featured-media")];
  if(!medias.length)return;

  const vertexShader=`
    uniform vec2 uMouse;
    uniform vec2 uPlaneSize;
    uniform float uCameraDistance;
    uniform float uHover;
    varying vec2 vUv;
    void main(){
      vUv=uv;
      vec3 pos=position;
      vec2 delta=(uv-uMouse)*uPlaneSize/min(uPlaneSize.x,uPlaneSize.y);
      float influence=1.0-smoothstep(0.0,0.7,length(delta));
      pos.z+=uCameraDistance*0.13*influence*uHover;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.0);
    }
  `;

  const fragmentShader=`
    uniform sampler2D uTexture;
    uniform vec2 uPlaneSize;
    uniform vec2 uImageSize;
    uniform float uFitCover;
    varying vec2 vUv;

    vec2 containUv(vec2 uv){
      float planeAspect=uPlaneSize.x/uPlaneSize.y;
      float imageAspect=uImageSize.x/uImageSize.y;
      if(uFitCover>0.5){
        if(planeAspect>imageAspect)uv.y=(uv.y-0.5)*imageAspect/planeAspect+0.5;
        else uv.x=(uv.x-0.5)*planeAspect/imageAspect+0.5;
        return uv;
      }
      if(planeAspect>imageAspect){
        float contentWidth=imageAspect/planeAspect;
        uv.x=(uv.x-(1.0-contentWidth)*0.5)/contentWidth;
      }else{
        float contentHeight=planeAspect/imageAspect;
        uv.y=(uv.y-(1.0-contentHeight)*0.5)/contentHeight;
      }
      return uv;
    }

    void main(){
      vec2 uv=containUv(vUv);
      if(uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0){
        gl_FragColor=vec4(0.0);
        return;
      }
      gl_FragColor=texture2D(uTexture,uv);
    }
  `;

  let cleanups=[];
  const visibleSections=new Set();

  function start(){
    if(!interactionQuery.matches||cleanups.length)return;
    medias.forEach(media=>{
    const image=media.querySelector("img");
    if(!image)return;

    // Display complete frames in 2D to avoid clipping of pinned WebGL layers.
    const canvas=document.createElement("canvas");
    const displayContext=canvas.getContext("2d");
    if(!displayContext)return;
    const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
    renderer.setClearColor(0x000000,0);
    canvas.className="work-bulge-canvas";
    media.appendChild(canvas);

    const scene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(45,1,1,10000);
    const uniforms={
      uTexture:{value:null},
      uPlaneSize:{value:new THREE.Vector2(1,1)},
      uImageSize:{value:new THREE.Vector2(1,1)},
      uFitCover:{value:0},
      uMouse:{value:new THREE.Vector2(.5,.5)},
      uHover:{value:0},
      uCameraDistance:{value:1}
    };
    const mesh=new THREE.Mesh(
      new THREE.PlaneBufferGeometry(1,1,96,96),
      new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true})
    );
    scene.add(mesh);

    let targetHover=0;
    let currentHover=0;
    const targetMouse=new THREE.Vector2(.5,.5);
    let frame=null;
    let resizeFrame=null;
    let lastFrameTime=0;
    let ready=false;
    let texture=null;
    const row=media.closest(".work-row");

    function createTexture(){
      if(ready)return;
      texture=new THREE.Texture(image);
      texture.needsUpdate=true;
      texture.minFilter=THREE.LinearFilter;
      texture.magFilter=THREE.LinearFilter;
      uniforms.uTexture.value=texture;
      uniforms.uImageSize.value.set(image.naturalWidth,image.naturalHeight);
      resizeBulge();
      drawBulgeFrame();
      ready=true;
      media.classList.add("has-bulge");
      row?.classList.add("has-work-bulge");
    }

    function resizeBulge(){
      const rect=image.getBoundingClientRect();
      // Entrance transforms must not resize the shader's untransformed image.
      const width=Math.max(1,Math.round(image.offsetWidth||rect.width));
      const height=Math.max(1,Math.round(image.offsetHeight||rect.height));
      const gutterX=Math.ceil(width*0.12);
      const gutterY=Math.ceil(height*0.12);
      const canvasWidth=width+gutterX*2;
      const canvasHeight=height+gutterY*2;
      // Size the display to the image, never to a text-stretched grid cell.
      canvas.style.width=`${canvasWidth}px`;
      canvas.style.height=`${canvasHeight}px`;
      canvas.style.setProperty("--bulge-gutter-x",`${gutterX}px`);
      canvas.style.setProperty("--bulge-gutter-y",`${gutterY}px`);
      const dpr=Math.min(window.devicePixelRatio||1,2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(canvasWidth,canvasHeight,false);
      canvas.width=renderer.domElement.width;
      canvas.height=renderer.domElement.height;
      const distance=canvasHeight/(2*Math.tan(THREE.MathUtils.degToRad(22.5)));
      camera.aspect=canvasWidth/canvasHeight;
      camera.position.z=distance;
      camera.far=distance*4;
      camera.updateProjectionMatrix();
      uniforms.uCameraDistance.value=distance;
      uniforms.uPlaneSize.value.set(width,height);
      uniforms.uFitCover.value=getComputedStyle(image).objectFit==="cover"?1:0;
      mesh.scale.set(width,height,1);
    }

    function requestBulgeResize(){
      if(resizeFrame)cancelAnimationFrame(resizeFrame);
      resizeFrame=requestAnimationFrame(()=>{
        resizeFrame=null;
        resizeBulge();
        requestBulgeRender();
      });
    }

    function drawBulgeFrame(){
      renderer.render(scene,camera);
      displayContext.clearRect(0,0,canvas.width,canvas.height);
      displayContext.drawImage(renderer.domElement,0,0);
    }

    function renderBulge(time){
      const dt=Math.min(Math.max((time-lastFrameTime)/1000,0.001),0.05);
      lastFrameTime=time;
      const hoverTau=targetHover?0.13:0.22;
      currentHover+=(targetHover-currentHover)*(1-Math.exp(-dt/hoverTau));
      uniforms.uMouse.value.lerp(targetMouse,1-Math.exp(-dt/0.1));
      const settled=Math.abs(targetHover-currentHover)<0.0001
        &&uniforms.uMouse.value.distanceToSquared(targetMouse)<0.000001;
      if(settled){
        currentHover=targetHover;
        uniforms.uMouse.value.copy(targetMouse);
      }
      uniforms.uHover.value=currentHover;
      drawBulgeFrame();
      if(!settled){
        frame=requestAnimationFrame(renderBulge);
      }else{
        frame=null;
      }
    }

    function requestBulgeRender(){
      if(!frame&&ready){
        lastFrameTime=performance.now();
        frame=requestAnimationFrame(renderBulge);
      }
    }

    function updatePointer(event){
      const rect=image.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width;
      const y=1-(event.clientY-rect.top)/rect.height;
      targetMouse.set(Math.min(Math.max(x,0),1),Math.min(Math.max(y,0),1));
    }

    function onPointerEnter(event){
      updatePointer(event);
      if(currentHover<0.001)uniforms.uMouse.value.copy(targetMouse);
      targetHover=1;
      requestBulgeRender();
    }

    function onPointerLeave(){
      targetHover=0;
      requestBulgeRender();
    }

    function onPointerMove(event){
      updatePointer(event);
      requestBulgeRender();
    }

    const interactionTarget=media.querySelector(".work-media-link")||media;
    interactionTarget.addEventListener("pointerenter",onPointerEnter);
    interactionTarget.addEventListener("pointerleave",onPointerLeave);
    interactionTarget.addEventListener("pointermove",onPointerMove);
    window.addEventListener("resize",requestBulgeResize);
    let mediaResizeObserver=null;
    if("ResizeObserver" in window){
      mediaResizeObserver=new ResizeObserver(requestBulgeResize);
      mediaResizeObserver.observe(media);
    }
    if(image.complete&&image.naturalWidth)createTexture();
    else image.addEventListener("load",createTexture,{once:true});

    cleanups.push(()=>{
      if(frame)cancelAnimationFrame(frame);
      if(resizeFrame)cancelAnimationFrame(resizeFrame);
      image.removeEventListener("load",createTexture);
      interactionTarget.removeEventListener("pointerenter",onPointerEnter);
      interactionTarget.removeEventListener("pointerleave",onPointerLeave);
      interactionTarget.removeEventListener("pointermove",onPointerMove);
      window.removeEventListener("resize",requestBulgeResize);
      mediaResizeObserver?.disconnect();
      texture?.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      media.classList.remove("has-bulge");
      row?.classList.remove("has-work-bulge");
    });
    });
  }

  function stop(){
    cleanups.forEach(cleanup=>cleanup());
    cleanups=[];
  }

  interactionQuery.addEventListener("change",()=>{
    if(interactionQuery.matches&&visibleSections.size)start();
    else stop();
  });
  window.addEventListener("pagehide",stop);
  window.addEventListener("pageshow",()=>{if(visibleSections.size)start();});
  const effectSections=[...document.querySelectorAll(document.body.classList.contains("editorial-2026") ? ".home-blog" : ".work, .home-blog")];
  if(effectSections.length&&"IntersectionObserver" in window){
    const effectObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting)visibleSections.add(entry.target);
        else visibleSections.delete(entry.target);
      });
      if(visibleSections.size)start();
      else stop();
    },{rootMargin:"20% 0px"});
    effectSections.forEach(section=>effectObserver.observe(section));
  }else{
    visibleSections.add(document.body);
    start();
  }
}

initWorkBulge();

let scrollIdleTimer=null;
window.addEventListener("scroll",()=>{
  document.documentElement.classList.add("is-scrolling");
  if(scrollIdleTimer)clearTimeout(scrollIdleTimer);
  scrollIdleTimer=setTimeout(()=>{
    document.documentElement.classList.remove("is-scrolling");
    scrollIdleTimer=null;
  },140);
},{passive:true});

const audiencesSection=document.querySelector(".audiences");
if(audiencesSection){
  const paintCanvas=audiencesSection.querySelector(".audiences-paint");
  const paintCtx=paintCanvas?.getContext("2d");
  const canPaint=paintCanvas&&paintCtx&&window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  let paintWidth=0;
  let paintHeight=0;
  let paintDpr=1;
  let strokeCount=0;
  let lastPaintX=null;
  let lastPaintY=null;

  const resizeAudiencesPaint=()=>{
    if(!canPaint)return;
    const rect=audiencesSection.getBoundingClientRect();
    paintDpr=Math.min(window.devicePixelRatio||1,2);
    paintWidth=Math.max(1,Math.round(rect.width));
    paintHeight=Math.max(1,Math.round(rect.height));
    paintCanvas.width=Math.round(paintWidth*paintDpr);
    paintCanvas.height=Math.round(paintHeight*paintDpr);
    paintCanvas.style.width=`${paintWidth}px`;
    paintCanvas.style.height=`${paintHeight}px`;
    paintCtx.setTransform(paintDpr,0,0,paintDpr,0,0);
    paintCtx.clearRect(0,0,paintWidth,paintHeight);
    lastPaintX=null;
    lastPaintY=null;
  };

  const paintAudienceAt=event=>{
    if(!canPaint)return;
    const rect=paintCanvas.getBoundingClientRect();
    const x=event.clientX-rect.left;
    const y=event.clientY-rect.top;
    if(x<0||y<0||x>rect.width||y>rect.height)return;
    if(lastPaintX!==null){
      const dx=x-lastPaintX;
      const dy=y-lastPaintY;
      if(Math.hypot(dx,dy)<18)return;
    }
    lastPaintX=x;
    lastPaintY=y;

    strokeCount+=1;
    const wave=Math.sin(strokeCount*.82);
    const radius=Math.min(paintWidth,paintHeight)*(0.1+(wave+1)*.026);
    const rotation=strokeCount*.43;
    const scaleX=1.25+Math.cos(strokeCount*.37)*.28;
    const scaleY=.72+Math.sin(strokeCount*.51)*.18;
    const pixel=paintCtx.getImageData(
      Math.min(Math.max(Math.round(x),0),paintCanvas.width-1),
      Math.min(Math.max(Math.round(y),0),paintCanvas.height-1),
      1,
      1
    ).data;
    const saturated=pixel[3]>95&&pixel[0]>180;

    if(saturated){
      paintCtx.save();
      paintCtx.globalCompositeOperation="destination-out";
      paintCtx.filter="blur(18px)";
      paintCtx.fillStyle="rgba(0,0,0,.34)";
      paintCtx.beginPath();
      paintCtx.ellipse(x,y,radius*1.36,radius*.9,rotation,0,Math.PI*2);
      paintCtx.fill();
      paintCtx.restore();
      paintCtx.filter="none";
    }

    paintCtx.globalCompositeOperation="source-over";
    paintCtx.filter="blur(16px)";
    const gradient=paintCtx.createRadialGradient(x,y,0,x,y,radius);
    gradient.addColorStop(0,"rgba(238,44,61,.18)");
    gradient.addColorStop(.48,"rgba(238,44,61,.09)");
    gradient.addColorStop(1,"rgba(238,44,61,0)");
    paintCtx.fillStyle=gradient;
    paintCtx.beginPath();
    paintCtx.ellipse(x,y,radius*scaleX,radius*scaleY,rotation,0,Math.PI*2);
    paintCtx.fill();

    paintCtx.filter="blur(8px)";
    const core=paintCtx.createRadialGradient(x,y,0,x,y,radius*.45);
    core.addColorStop(0,"rgba(238,44,61,.2)");
    core.addColorStop(1,"rgba(238,44,61,0)");
    paintCtx.fillStyle=core;
    paintCtx.beginPath();
    paintCtx.ellipse(x,y,radius*.55,radius*.34,rotation+.4,0,Math.PI*2);
    paintCtx.fill();
    paintCtx.filter="none";
  };

  resizeAudiencesPaint();
  if(canPaint){
    audiencesSection.addEventListener("pointerleave",()=>{
      lastPaintX=null;
      lastPaintY=null;
    });
    audiencesSection.addEventListener("pointermove",paintAudienceAt,{passive:true});
    window.addEventListener("resize",()=>{
      resizeAudiencesPaint();
    });
    if("ResizeObserver" in window){
      const audiencesResizeObserver=new ResizeObserver(resizeAudiencesPaint);
      audiencesResizeObserver.observe(audiencesSection);
    }
  }

  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){
    audiencesSection.style.setProperty("--audiences-progress","1");
  }else{
    let audiencesTicking=false;
    const updateAudiencesScroll=()=>{
      audiencesTicking=false;
      const rect=audiencesSection.getBoundingClientRect();
      const viewport=window.innerHeight||document.documentElement.clientHeight;
      const start=viewport*.92;
      const end=viewport*.34;
      const progress=Math.min(Math.max((start-rect.top)/(start-end),0),1);
      const eased=progress<.5 ? 2*progress*progress : 1-Math.pow(-2*progress+2,2)/2;
      audiencesSection.style.setProperty("--audiences-progress",eased.toFixed(4));
    };
    const requestAudiencesScroll=()=>{
      if(!audiencesTicking){
        audiencesTicking=true;
        requestAnimationFrame(updateAudiencesScroll);
      }
    };
    updateAudiencesScroll();
    window.addEventListener("scroll",requestAudiencesScroll,{passive:true});
    window.addEventListener("resize",requestAudiencesScroll);
  }
}

function initHomeBlogLoop(){
  const gallery=document.querySelector(".home-blog__gallery");
  if(!gallery||!gsapInstance)return;
  const columns=[...gallery.querySelectorAll(".home-blog__column")];
  let mediaContext=null;

  const start=()=>{
    if(mediaContext)return;
    mediaContext=gsapInstance.matchMedia();
    mediaContext.add("(prefers-reduced-motion: no-preference)",()=>{
      let visible=false;
      let tweens=[];
      const originals=columns.map(column=>[...column.children]);
      columns.forEach((column,index)=>{
        column.classList.add("is-looping");
        originals[index].forEach(image=>{
          const copy=image.cloneNode(true);
          copy.dataset.loopCopy="";
          copy.loading="eager";
          column.append(copy);
        });
      });
      const syncPlayback=()=>{
        tweens.forEach(tween=>tween.paused(!visible||document.hidden));
      };
      const resize=()=>{
        const initialPhases=[.82,.18,.54];
        const phases=columns.map((_,index)=>tweens[index]?.progress()??initialPhases[index%initialPhases.length]);
        tweens.forEach(tween=>tween.kill());
        const speed=window.innerWidth<=760?12:18;
        tweens=columns.map((column,index)=>{
          const gap=parseFloat(getComputedStyle(column).rowGap)||0;
          const count=originals[index].length;
          const sample=originals[index][0];
          const sourceWidth=Number(sample.getAttribute("width"))||sample.naturalWidth||16;
          const sourceHeight=Number(sample.getAttribute("height"))||sample.naturalHeight||9;
          const tileHeight=Math.round(column.clientWidth*(sourceHeight/sourceWidth));
          column.style.setProperty("--loop-tile-height",`${tileHeight}px`);
          // Repeat one complete set, including its trailing gap, for a seamless wrap.
          const cycle=(tileHeight+gap)*count;
          const movesDown=index%2===0;
          return gsapInstance.fromTo(column,{y:movesDown?-cycle:0},{
            y:movesDown?0:-cycle,
            duration:cycle/speed,
            ease:"none",
            repeat:-1,
            paused:true
          }).progress(phases[index]);
        });
        syncPlayback();
      };
      const visibilityObserver=new IntersectionObserver(entries=>{
        visible=entries[0].isIntersecting;
        syncPlayback();
      });
      const resizeObserver=new ResizeObserver(resize);
      resize();
      visibilityObserver.observe(gallery);
      resizeObserver.observe(gallery);
      document.addEventListener("visibilitychange",syncPlayback);
      return ()=>{
        visibilityObserver.disconnect();
        resizeObserver.disconnect();
        document.removeEventListener("visibilitychange",syncPlayback);
        tweens.forEach(tween=>tween.kill());
        columns.forEach(column=>{
          column.querySelectorAll("[data-loop-copy]").forEach(copy=>copy.remove());
          column.classList.remove("is-looping");
          column.style.removeProperty("--loop-tile-height");
          gsapInstance.set(column,{clearProps:"transform"});
        });
      };
    });
  };
  const stop=()=>{
    mediaContext?.revert();
    mediaContext=null;
  };
  window.addEventListener("pagehide",stop);
  window.addEventListener("pageshow",start);
  start();
}
initHomeBlogLoop();

function initHomeElasticRules(){
  if(!document.body.classList.contains("home-page")||!gsapInstance)return;
  let mediaContext=null;
  const start=()=>{
    if(mediaContext)return;
    mediaContext=gsapInstance.matchMedia();
    mediaContext.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",()=>{
      const namespace="http://www.w3.org/2000/svg";
      const targets=[...document.querySelectorAll(document.body.classList.contains("editorial-2026") ? ".editorial-no-old-rules" : ".work-year")]
        .map(host=>({host,edge:"top"}));
      const audiencesTitle=document.querySelector("#audiences-title");
      if(audiencesTitle)targets.push({host:audiencesTitle,edge:"bottom"});
      const blogHeader=document.querySelector(".home-blog__header");
      if(blogHeader)targets.push({host:blogHeader,edge:"bottom"});
      document.querySelectorAll(".home-blog__article").forEach(host=>targets.push({host,edge:"top"}));
      const lastArticle=document.querySelector(".home-blog__article:last-child");
      if(lastArticle)targets.push({host:lastArticle,edge:"bottom"});
      const heroAside=document.body.classList.contains("editorial-2026") ? null : document.querySelector(".home-opening .hero-aside");
      if(heroAside)targets.push({host:heroAside,edge:"bottom"});
      const rules=targets.map(({host,edge})=>{
        const line=document.createElement("span");
        line.className=`elastic-rule elastic-rule--${edge}`;
        line.setAttribute("aria-hidden","true");
        const svg=document.createElementNS(namespace,"svg");
        svg.setAttribute("viewBox","0 0 100 96");
        svg.setAttribute("preserveAspectRatio","none");
        svg.setAttribute("focusable","false");
        const path=document.createElementNS(namespace,"path");
        path.setAttribute("d","M 0 48 Q 50 48 100 48");
        svg.append(path);
        line.append(svg);
        host.append(line);
        host.classList.add("elastic-rule-host",`has-elastic-${edge}`);
        const work=host.classList.contains("work-year");
        return {host,edge,line,path,scope:host.closest(".work-row, .audiences, .home-blog, .home-opening"),
          x:.5,xTarget:.5,bend:0,target:0,amplitude:0,time:0,
          min:work?-54:edge==="bottom"?-40:-80,max:work?14:edge==="bottom"?80:40};
      });
      let active=null;
      let lastY=0;
      let ticking=false;
      const moving=new Set();
      const draw=rule=>rule.path.setAttribute("d",`M 0 48 Q ${rule.x*100} ${48+rule.bend} 100 48`);
      const tick=(_,delta)=>{
        const dt=Math.min(delta/1000,.05);
        moving.forEach(rule=>{
          if(rule===active){
            const blend=1-Math.exp(-dt/.055);
            rule.bend+=(rule.target-rule.bend)*blend;
            rule.x+=(rule.xTarget-rule.x)*blend;
            if(Math.abs(rule.target-rule.bend)<.05&&Math.abs(rule.xTarget-rule.x)<.0001){
              rule.bend=rule.target;
              rule.x=rule.xTarget;
              moving.delete(rule);
            }
          }else{
            rule.time+=dt;
            rule.bend=rule.amplitude*Math.cos(rule.time*16)*Math.exp(-rule.time*4.8);
            if(rule.time>1.5||Math.abs(rule.amplitude)*Math.exp(-rule.time*4.8)<.08){
              rule.bend=0;
              moving.delete(rule);
            }
          }
          draw(rule);
        });
        if(!moving.size){
          gsapInstance.ticker.remove(tick);
          ticking=false;
        }
      };
      const wake=rule=>{
        moving.add(rule);
        if(!ticking){
          ticking=true;
          gsapInstance.ticker.add(tick);
        }
      };
      const release=()=>{
        if(!active)return;
        active.amplitude=active.bend;
        active.time=0;
        wake(active);
        active=null;
      };
      const move=event=>{
        if(event.pointerType!=="mouse")return;
        if(document.body.classList.contains("is-menu-open")){release();return;}
        const hit=document.elementFromPoint(event.clientX,event.clientY);
        const inRange=(rule,range)=>{
          const rect=rule.line.getBoundingClientRect();
          return rect.width>0&&event.clientX>=rect.left&&event.clientX<=rect.right&&
            Math.abs(event.clientY-rect.top)<=range&&rule.scope?.contains(hit);
        };
        if(active&&!inRange(active,56))release();
        if(!active){
          active=rules.find(rule=>inRange(rule,11))||null;
          if(!active)return;
          active.target=active.bend;
          lastY=event.clientY;
        }
        const rect=active.line.getBoundingClientRect();
        active.xTarget=(event.clientX-rect.left)/rect.width;
        active.target=Math.max(active.min,Math.min(active.max,active.target+(event.clientY-lastY)*1.8));
        lastY=event.clientY;
        wake(active);
      };
      const reset=()=>{
        active=null;
        moving.clear();
        gsapInstance.ticker.remove(tick);
        ticking=false;
        rules.forEach(rule=>{rule.bend=0;rule.target=0;draw(rule);});
      };
      const visibility=()=>{if(document.hidden)reset();};
      window.addEventListener("pointermove",move,{passive:true});
      window.addEventListener("scroll",release,{passive:true});
      window.addEventListener("blur",release);
      document.documentElement.addEventListener("pointerleave",release);
      document.addEventListener("visibilitychange",visibility);
      return ()=>{
        reset();
        window.removeEventListener("pointermove",move);
        window.removeEventListener("scroll",release);
        window.removeEventListener("blur",release);
        document.documentElement.removeEventListener("pointerleave",release);
        document.removeEventListener("visibilitychange",visibility);
        rules.forEach(({host,edge,line})=>{
          line.remove();
          host.classList.remove("elastic-rule-host",`has-elastic-${edge}`);
        });
      };
    });
  };
  const stop=()=>{mediaContext?.revert();mediaContext=null;};
  window.addEventListener("pagehide",stop);
  window.addEventListener("pageshow",start);
  start();
}
initHomeElasticRules();

const footerMap=document.querySelector(".footer-map");
if(footerMap){
  const shapes=[...footerMap.querySelectorAll(".footer-map-shape")];
  if(shapes.length>1&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
    let activeMap=0;
    window.setInterval(()=>{
      shapes[activeMap].classList.remove("is-active");
      activeMap=(activeMap+1)%shapes.length;
      shapes[activeMap].classList.add("is-active");
    },2600);
  }
}



