// Independent rigid letters: this does not change the header/footer ragdolls.
// Ink-sized SVGs and compound circles follow the glyphs, including counters.
export function initNewsLetters() {
  const host = document.querySelector('.editorial-2026 .home-blog, .editorial-2026 [data-letter-physics]');
  const word = host?.querySelector('.news-wordmark');
  if (!word) return () => {};
  word.setAttribute('translate', 'no');
  word.classList.add('notranslate');
  const ns = 'http://www.w3.org/2000/svg';
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const stage = document.createElement('div');
  stage.className = 'news-letter-stage notranslate';
  stage.setAttribute('translate', 'no');
  stage.setAttribute('role', 'group');
  stage.setAttribute('aria-label', 'Effepinna: lettere da trascinare. Frecce per spostare, spazio per lanciare, Home per ripristinare.');
  host.append(stage);
  let bodies = [], frame = 0, previous = 0, visible = false, active = false, accumulator = 0;
  let drag = null, width = 0, height = 0, disposed = false, ready = false, settled = 0, near = false;
  const limit = (v,a,b) => Math.max(a,Math.min(b,v));
  const paint = () => bodies.forEach(b => {b.el.style.transform = `translate(${b.x-b.w/2}px,${b.y-b.h/2}px) rotate(${b.angle}rad)`;});
  function walls(b) {
    const pad=4,floor=height-24,c=Math.cos(b.angle),s=Math.sin(b.angle);
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,footX=0;
    for(const p of b.shape){const x=p.x*c-p.y*s,y=p.x*s+p.y*c;left=Math.min(left,x-b.radius);right=Math.max(right,x+b.radius);top=Math.min(top,y-b.radius);if(y+b.radius>bottom){bottom=y+b.radius;footX=x;}}
    if(b.x+left<pad){b.x=pad-left;b.vx=Math.abs(b.vx)*.2;}
    if(b.x+right>width-pad){b.x=width-pad-right;b.vx=-Math.abs(b.vx)*.2;}
    if(b.y+top<pad){b.y=pad-top;b.vy=Math.abs(b.vy)*.2;}
    if(b.y+bottom>floor){
      b.y=floor-bottom;
      const speed=b.vy+b.spin*footX;
      if(speed>0){const impulse=speed*(speed>70?1.14:1)/(1/b.mass+footX*footX/b.inertia);b.vy-=impulse/b.mass;b.spin-=impulse*footX/b.inertia;}
      b.vx*=.9;b.spin*=.96;
      if(Math.abs(b.vx)<1)b.vx=0;
      if(Math.abs(b.spin)<.008)b.spin=0;
    }
  }
  function collisions() {
    const grid=new Map(),contacts=new Map(),cell=Math.max(...bodies.map(b=>b.radius*2));
    for(const b of bodies) {
      const c=Math.cos(b.angle),s=Math.sin(b.angle);
      for(const local of b.shape) {
        const p={b,x:b.x+local.x*c-local.y*s,y:b.y+local.x*s+local.y*c},gx=Math.floor(p.x/cell),gy=Math.floor(p.y/cell);
        for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++) {
          const neighbours=grid.get(`${gx+dx},${gy+dy}`);if(!neighbours)continue;
          for(const q of neighbours) {
            if(q.b===b)continue;
            const x=p.x-q.x,y=p.y-q.y,d=Math.hypot(x,y),depth=b.radius+q.b.radius-d;
            if(depth<=0)continue;
            const key=`${q.b.index}:${b.index}`,old=contacts.get(key);
            if(!old||depth>old.depth)contacts.set(key,{a:q.b,b,depth,nx:d>.001?x/d:1,ny:d>.001?y/d:0,x:(p.x+q.x)/2,y:(p.y+q.y)/2});
          }
        }
        const key=`${gx},${gy}`;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(p);
      }
    }
    for(const {a,b,depth,nx,ny,x,y} of contacts.values()) {
      const ax=x-a.x,ay=y-a.y,bx=x-b.x,by=y-b.y;
      const rvx=b.vx-b.spin*by-a.vx+a.spin*ay,rvy=b.vy+b.spin*bx-a.vy-a.spin*ax;
      const velocity=rvx*nx+rvy*ny;
      if(velocity < -18 || depth > Math.min(a.radius,b.radius)*.8){a.sleeping=b.sleeping=false;a.still=b.still=0;}
      const ia=a.sleeping?0:1/a.mass,ib=b.sleeping?0:1/b.mass,ja=a.sleeping?0:1/a.inertia,jb=b.sleeping?0:1/b.inertia,total=ia+ib;
      if(!total)continue;
      const correction=Math.max(0,depth-.25)*.7/total;
      a.x-=nx*correction*ia;a.y-=ny*correction*ia;b.x+=nx*correction*ib;b.y+=ny*correction*ib;
      if(velocity>=0)continue;
      const ra=ax*ny-ay*nx,rb=bx*ny-by*nx;
      const impulse=-(1+.16)*velocity/(total+ra*ra*ja+rb*rb*jb);
      a.vx-=impulse*nx*ia;a.vy-=impulse*ny*ia;b.vx+=impulse*nx*ib;b.vy+=impulse*ny*ib;
      a.spin-=impulse*ra*ja;b.spin+=impulse*rb*jb;
      const tx=-ny,ty=nx,ta=ax*ty-ay*tx,tb=bx*ty-by*tx;
      const friction=limit(-(rvx*tx+rvy*ty)/(total+ta*ta*ja+tb*tb*jb),-impulse*.3,impulse*.3);
      a.vx-=friction*tx*ia;a.vy-=friction*ty*ia;b.vx+=friction*tx*ib;b.vy+=friction*ty*ib;
      a.spin-=friction*ta*ja;b.spin+=friction*tb*jb;
      a.spin=limit(a.spin,-5,5);b.spin=limit(b.spin,-5,5);
    }
  }
  function tick(time) {
    frame=0;
    if(!visible||document.hidden||!motion.matches||!active)return;
    const dt=Math.min((time-previous)/1000||1/60,1/30);previous=time;accumulator+=dt;
    const positions=bodies.map(b=>[b.x,b.y,b.angle]);
    // Substeps keep fast throws from passing through neighbouring letters.
    while(accumulator>=1/120) {
      const h=1/120;accumulator-=h;
      for(const b of bodies) {
        if(b.sleeping)continue;
        if(drag?.body===b) {
          const c=Math.cos(b.angle),s=Math.sin(b.angle),ax=drag.dx*c-drag.dy*s,ay=drag.dx*s+drag.dy*c;
          const fx=(drag.x-b.x-ax)*140-(b.vx-b.spin*ay)*20,fy=(drag.y-b.y-ay)*140-(b.vy+b.spin*ax)*20;
          b.vx+=fx*h;b.vy+=fy*h;b.spin+=(ax*fy-ay*fx)*b.mass/b.inertia*h;
        } else b.vy+=900*h;
        b.vx=limit(b.vx*Math.exp(-.45*h),-1600,1600);b.vy=limit(b.vy,-1600,1600);b.spin=limit(b.spin*Math.exp(-.65*h),-5,5);
        b.x+=b.vx*h;b.y+=b.vy*h;b.angle+=b.spin*h;walls(b);
      }
      for(let pass=0;pass<2;pass++) {
        collisions();
        bodies.forEach(walls);
      }
    }
    paint();
    bodies.forEach((b,i)=>{
      const movement=Math.hypot(b.x-positions[i][0],b.y-positions[i][1])+Math.abs(b.angle-positions[i][2])*b.w;
      b.still=drag?.body===b||movement>.3?0:b.still+1;
      if(b.still>45){b.sleeping=true;b.vx=b.vy=b.spin=0;}
    });
    const moving=bodies.some(b=>!b.sleeping);
    settled=drag||moving?0:settled+1;
    if(settled<36)frame=requestAnimationFrame(tick);else {active=false;bodies.forEach(b=>{b.vx=b.vy=b.spin=0;});}
  }
  const wake=()=>{if(active&&visible&&!document.hidden&&motion.matches&&!frame){previous=performance.now();frame=requestAnimationFrame(tick);}};
  function release(event) {
    if(!drag||event&&event.pointerId!==drag.id)return;
    drag.body.el.classList.remove('is-dragging');
    if(drag.body.el.hasPointerCapture(drag.id))drag.body.el.releasePointerCapture(drag.id);
    drag=null;wake();
  }
  function rebuild() {
    if(!near&&!bodies.length)return;
    if(disposed||!ready)return;
    release();cancelAnimationFrame(frame);frame=0;active=false;settled=0;
    accumulator=0;word.classList.remove('has-letter-physics');stage.replaceChildren();bodies=[];
    if(!motion.matches)return;
    const rect=host.getBoundingClientRect(),style=getComputedStyle(word);
    width=host.clientWidth;height=host.clientHeight;
    const context=document.createElement('canvas').getContext('2d');
    context.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const node=word.firstChild,range=document.createRange();
    [...node.textContent].forEach((ch,index)=>{
      range.setStart(node,index);range.setEnd(node,index+1);
      const r=range.getBoundingClientRect();
      const button=document.createElement('button');button.type='button';button.className='news-letter';
      button.draggable=false;
      button.setAttribute('aria-label',`Lettera ${ch}, trascina o usa le frecce`);
      const svg=document.createElementNS(ns,'svg'),text=document.createElementNS(ns,'text');
      svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
      text.textContent=ch;text.setAttribute('x','0');text.setAttribute('y','0');text.setAttribute('fill','currentColor');
      text.style.fontFamily=style.fontFamily;text.style.fontWeight=style.fontWeight;text.style.fontSize=style.fontSize;
      svg.append(text);button.append(svg);stage.append(button);
      const metrics=context.measureText(ch),gutter=1;
      const ink={x:-metrics.actualBoundingBoxLeft,y:-metrics.actualBoundingBoxAscent,width:metrics.actualBoundingBoxLeft+metrics.actualBoundingBoxRight,height:metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent};
      const ascent=metrics.fontBoundingBoxAscent||parseFloat(style.fontSize)*.8;
      const w=ink.width+gutter*2,h=ink.height+gutter*2;
      svg.setAttribute('viewBox',`${ink.x-gutter} ${ink.y-gutter} ${w} ${h}`);
      button.style.width=`${w}px`;button.style.height=`${h}px`;
      const raster=document.createElement('canvas');raster.width=Math.ceil(w);raster.height=Math.ceil(h);
      const rasterContext=raster.getContext('2d',{willReadFrequently:true});rasterContext.font=context.font;rasterContext.fillText(ch,-ink.x+gutter,-ink.y+gutter);
      const alpha=rasterContext.getImageData(0,0,raster.width,raster.height).data,step=Math.max(3,parseFloat(style.fontSize)/22),shape=[];
      for(let y=step/2;y<h;y+=step)for(let x=step/2;x<w;x+=step)if(alpha[(Math.floor(y)*raster.width+Math.floor(x))*4+3]>120)shape.push({x:x-w/2,y:y-h/2});
      if(!shape.length)shape.push({x:0,y:0});
      const mass=Math.max(.4,shape.length*step*step/12000);
      const inertia=Math.max(1,mass*shape.reduce((sum,p)=>sum+p.x*p.x+p.y*p.y,0)/shape.length);
      const body={el:button,index,w,h,shape,radius:step*.56,mass,inertia,x:r.x-rect.x+ink.x+ink.width/2,y:r.y-rect.y+ascent+ink.y+ink.height/2,vx:0,vy:0,angle:0,spin:0,sleeping:false,still:0};
      button.dataset.shapeParts=shape.length;
      bodies.push(body);walls(body);
      button.addEventListener('pointerdown',event=>{
        if(event.button!==0||drag)return;
        event.preventDefault();button.classList.add('is-pointer-active');button.setPointerCapture(event.pointerId);
        const box=host.getBoundingClientRect();
        const dx=event.clientX-box.left-body.x,dy=event.clientY-box.top-body.y,c=Math.cos(body.angle),s=Math.sin(body.angle);
        drag={body,id:event.pointerId,dx:dx*c+dy*s,dy:-dx*s+dy*c,x:event.clientX-box.left,y:event.clientY-box.top};
        body.sleeping=false;body.still=0;body.vx=body.vy=0;button.classList.add('is-dragging');active=true;settled=0;wake();
      });
      button.addEventListener('pointermove',event=>{
        if(drag?.body!==body||drag.id!==event.pointerId)return;
        const box=host.getBoundingClientRect();
        drag.x=limit(event.clientX-box.left,0,width);drag.y=limit(event.clientY-box.top,0,height-24);wake();
      });
      button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);
      button.addEventListener('lostpointercapture',()=>{if(drag?.body===body){drag=null;wake();}});
      button.addEventListener('blur',()=>button.classList.remove('is-pointer-active'));
      button.addEventListener('keydown',event=>{
        button.classList.remove('is-pointer-active');
        const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
        if(event.key==='Home'){event.preventDefault();rebuild();stage.querySelectorAll('button')[index]?.focus({preventScroll:true});return;}
        if(event.key===' '){event.preventDefault();body.vy=-600;body.spin=.5;}
        else if(directions[event.key]){event.preventDefault();const [x,y]=directions[event.key];body.x+=x*24;body.y+=y*24;body.vx=x*180;body.vy=y*180;}
        else return;
        body.sleeping=false;body.still=0;active=true;settled=0;walls(body);paint();wake();
      });
    });
    word.classList.add('has-letter-physics');paint();
  }
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;wake();},{rootMargin:'150px'});
  observer.observe(host);
  // Build collision rasters before arrival, rather than during the opening hero.
  const preparation=new IntersectionObserver(entries=>{
    near=entries[0].isIntersecting;
    if(near&&ready&&!bodies.length)rebuild();
  },{rootMargin:'800px'});
  preparation.observe(host);
  let resizeTimer;
  const resize=()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(rebuild,120);};
  const sizes=new ResizeObserver(resize);sizes.observe(host);
  motion.addEventListener('change',rebuild);document.addEventListener('visibilitychange',wake);
  document.fonts.ready.then(()=>{ready=true;rebuild();});
  return ()=>{disposed=true;release();cancelAnimationFrame(frame);clearTimeout(resizeTimer);observer.disconnect();preparation.disconnect();sizes.disconnect();motion.removeEventListener('change',rebuild);document.removeEventListener('visibilitychange',wake);stage.remove();word.classList.remove('has-letter-physics');};
}


