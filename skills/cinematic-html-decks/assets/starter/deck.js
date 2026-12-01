/* Generic cinematic scene controller. One fitted stage, one clock, and one geometric
   transition frame drive HTML, SVG and WebGL. Times here are milliseconds. */
(() => {
  'use strict';
  const WIDTH=1440, HEIGHT=810;
  const stage=document.getElementById('stage'), canvas=document.getElementById('world');
  const root=document.documentElement, deckTitle=document.title;
  const slides=Array.from(stage.querySelectorAll('.slide'));
  const previous=document.getElementById('previous'), next=document.getElementById('next');
  const count=document.getElementById('slide-count'), replay=document.getElementById('replay');
  const controls=document.getElementById('controls');
  const autoplayButton=document.getElementById('autoplay');
  const reducedQuery=matchMedia('(prefers-reduced-motion: reduce)');
  const params=new URLSearchParams(location.search), still=params.get('still')==='1';
  const heldTime=params.has('t')&&Number.isFinite(Number(params.get('t')))?Math.max(0,Number(params.get('t'))*1000):null;
  root.classList.toggle('still',still); root.classList.toggle('clean',params.get('clean')==='1');
  const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const number=(value,fallback)=>value!==undefined&&Number.isFinite(Number(value))?Number(value):fallback;
  const smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
  const arrival=n=>1-Math.pow(1-clamp(n),4);
  const rounded=n=>Math.round(n*1000)/1000;
  // Invert x once per frame; the shader receives the finished coefficients.
  function travelEase(value) {
    const x=clamp(value); if(x===0||x===1)return x;
    const curve=(t,a,b)=>3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*b+t*t*t;
    let lo=0,hi=1,t=x;
    for(let i=0;i<13;i++){if(curve(t,.45,.15)<x)lo=t;else hi=t;t=(lo+hi)/2;}
    return curve(t,0,1);
  }
  const REGISTRY={
    iris:{kind:1,duration:1660,build:.52},
    diagonal:{kind:2,duration:1500,build:.50},
    shutter:{kind:3,duration:1660,build:.54},
    ribbon:{kind:4,duration:1740,build:.51}
  };
  const defaults=['iris','shutter','diagonal','ribbon','iris'];
  const corners=[[0,0],[WIDTH,0],[WIDTH,HEIGHT],[0,HEIGHT]];
  function geometryFor(name,raw,center=[720,405],direction=1) {
    const spec=REGISTRY[name]||REGISTRY.diagonal, p=travelEase(raw);
    const normal=spec.kind===4?[.196116135,.980580676]:[.939692621,.342020143];
    const a=normal[0]*direction,b=normal[1]*direction;
    const projection=corners.map(([x,y])=>a*x+b*y);
    const c=a*center[0]+b*center[1];
    const maxRadius=Math.max(...corners.map(([x,y])=>Math.hypot(x-center[0],y-center[1])))+2;
    const frame={kind:spec.kind,raw:clamp(raw),progress:p,center,edge:0,line:[a,b,c],bandCount:5,bandEdges:[],softness:1.25};
    if(spec.kind===1)frame.edge=maxRadius*p;
    if(spec.kind===2)frame.line[2]=lerp(Math.min(...projection)-2,Math.max(...projection)+2,p);
    if(spec.kind===3)frame.bandEdges=Array.from({length:5},(_,i)=>{
      const delay=Math.abs(i-2)*.075;
      return lerp(-2,WIDTH+2,travelEase((raw-delay)/(1-.15)));
    });
    if(spec.kind===4)frame.edge=(Math.max(...projection.map(v=>Math.abs(v-c)))+2)*p;
    return frame;
  }
  function clipPolygon(points,a,b,c) {
    const result=[];
    points.forEach((point,index)=>{
      const prior=points[(index+points.length-1)%points.length];
      const d=a*point[0]+b*point[1]-c, old=a*prior[0]+b*prior[1]-c;
      if((d<=0)!==(old<=0)) {const k=old/(old-d);result.push([lerp(prior[0],point[0],k),lerp(prior[1],point[1],k)]);}
      if(d<=0)result.push(point);
    });
    return result;
  }
  const polygonPath=points=>points.length?'M'+points.map(point=>point.map(rounded).join(' ')).join('L')+'Z':'M0 0Z';
  const outerPath=`M0 0H${WIDTH}V${HEIGHT}H0Z`;
  function maskPath(frame) {
    if(frame.progress<=0)return 'M0 0Z';
    if(frame.progress>=1)return outerPath;
    const [a,b,c]=frame.line;
    if(frame.kind===1) {
      const [x,y]=frame.center,r=frame.edge;
      return `M${rounded(x-r)} ${rounded(y)}a${rounded(r)} ${rounded(r)} 0 1 0 ${rounded(2*r)} 0a${rounded(r)} ${rounded(r)} 0 1 0 ${rounded(-2*r)} 0Z`;
    }
    if(frame.kind===2)return polygonPath(clipPolygon(corners,a,b,c));
    if(frame.kind===3)return frame.bandEdges.map((edge,i)=>{
      const w=clamp(edge,0,WIDTH),left=i%2?WIDTH-w:0,top=i*HEIGHT/5;
      return `M${rounded(left)} ${top}h${rounded(w)}v${HEIGHT/5}h${rounded(-w)}Z`;
    }).join('');
    if(frame.kind===4)return polygonPath(clipPolygon(clipPolygon(corners,a,b,c+frame.edge),-a,-b,frame.edge-c));
    return outerPath;
  }
  let world=null;
  try{if(typeof window.DeckWorld==='function')world=new window.DeckWorld(canvas);}
  catch(error){console.warn('Decorative background unavailable; using the static palette.',error);}
  const meta=slides.map((slide,index)=>{
    const cues=Array.from(slide.querySelectorAll('.cue')).map(element=>({
      element,at:Math.max(0,number(element.dataset.at,0))*1000,
      duration:Math.max(.001,number(element.dataset.duration,.9))*1000,
      move:element.dataset.move||'up',kind:element.dataset.cinematic||(element.tagName==='H1'?'headline':element.tagName==='FIGURE'?'photo':'content'),last:-1,carried:false
    }));
    const paths=Array.from(slide.querySelectorAll('[data-draw-at]')).map(element=>{
      const pulse=element.cloneNode(false);
      pulse.removeAttribute('data-draw-at');pulse.removeAttribute('id');pulse.classList.add('connection-pulse');
      pulse.setAttribute('aria-hidden','true');pulse.setAttribute('pathLength','1');
      pulse.style.strokeDasharray='.07 .93';pulse.style.strokeWidth='5px';pulse.style.strokeLinecap='round';
      pulse.style.opacity='0';pulse.style.filter='drop-shadow(0 0 6px currentColor)';
      element.parentNode.appendChild(pulse);
      return {element,pulse,at:number(element.dataset.drawAt,0)*1000,duration:1100};
    });
    const anchor=(slide.dataset.anchor||slide.dataset.focus||'1040 405').trim().split(/[ ,]+/).map(Number);
    const move=REGISTRY[slide.dataset.transition]?slide.dataset.transition:defaults[index]||'diagonal';
    return {theme:slide.dataset.theme||'paper',background:getComputedStyle(slide).getPropertyValue('--ground').trim()||'#f0ede6',move,anchor:anchor.length===2&&anchor.every(Number.isFinite)?anchor:[1040,405],cues,paths,
      settle:Math.max(1000,...cues.map(cue=>cue.at+cue.duration),...paths.map(path=>path.at+path.duration))};
  });
  let active=-1,outgoing=-1,enteredAt=0,buildAt=0,transition=null,carry=[];
  let clock=0,lastFrame=null,frame=null,ready=false,printing=false,fit={scale:1,left:0,top:0};
  let playing=params.get('autoplay')==='1',playStartedAt=0;
  const motionDisabled=()=>still||reducedQuery.matches||printing;
  const clockHeld=()=>motionDisabled()||heldTime!==null;
  function cleanSlide(index) {
    if(index<0)return;
    const slide=slides[index];
    for(const key of ['clipPath','webkitClipPath','opacity','transform','zIndex'])slide.style[key]='';
    meta[index].cues.forEach(cue=>{cue.last=-1;cue.carried=false;cue.element.style.opacity='';cue.element.style.transform='';});
    meta[index].paths.forEach(path=>{path.element.style.strokeDashoffset='';path.pulse.style.opacity='0';});
  }
  function hide(index) {
    if(index<0)return;
    const slide=slides[index];slide.hidden=true;slide.inert=true;slide.setAttribute('aria-hidden','true');
    slide.classList.remove('is-active','is-entering','is-leaving','is-settled');cleanSlide(index);
  }
  function paintCues(index,elapsed,complete,offset=0) {
    for(const cue of meta[index].cues) {
      const delay=cue.kind==='photo'?offset*.12:offset;
      const p=complete||cue.carried?1:arrival((elapsed-delay-cue.at)/cue.duration);
      if(p===cue.last)continue;cue.last=p;
      cue.element.style.opacity=(cue.kind==='photo'?smooth(p*1.6):p).toFixed(4);
      if(p===1){cue.element.style.transform='none';continue;}
      const q=1-p,side=cue.move==='fan-left'?1:cue.move==='fan-right'?-1:0;
      let transform=`translate3d(0,${rounded(44*q)}px,0)`;
      if(cue.kind==='headline')transform=`perspective(1200px) translate3d(0,${rounded(70*q)}px,0) rotateX(${rounded(-12*q)}deg)`;
      else if(cue.kind==='photo'||side)transform=`perspective(1600px) translate3d(${rounded((side||1)*135*q)}px,${rounded(82*q)}px,0) rotateY(${rounded((side||-1)*18*q)}deg) rotateX(${rounded(6*q)}deg) scale(${rounded(1+.18*q)})`;
      else if(cue.move==='scale')transform=`perspective(1600px) translate3d(${rounded(60*q)}px,${rounded(65*q)}px,0) rotateX(${rounded(13*q)}deg) rotateY(${rounded(-17*q)}deg) scale(${rounded(.88+.12*p)})`;
      else if(cue.kind==='line')transform=`translate3d(${rounded(-65*q)}px,0,0)`;
      cue.element.style.transform=transform;
    }
    for(const path of meta[index].paths) {
      const age=elapsed-offset-path.at;
      path.element.style.strokeDashoffset=(1-(complete?1:arrival(age/path.duration))).toFixed(5);
      const phase=((age-path.duration-450)%3600)/3600;
      const visible=!complete&&age>path.duration+450&&phase<.5;
      path.pulse.style.opacity=visible?(Math.sin(phase*2*Math.PI)*.95).toFixed(4):'0';
      path.pulse.style.strokeDashoffset=(-clamp(phase*2)*1.1).toFixed(5);
    }
  }
  function paintDeparture(index,raw) {
    for(const cue of meta[index].cues) {
      if(cue.kind==='headline'||cue.element.matches('.lede,.eyebrow')) {
        const p=smooth(raw/(cue.kind==='headline'?.34:.40));
        cue.element.style.opacity=String(1-p);
        cue.element.style.transform=`translate3d(0,${rounded(-44*p)}px,0)`;
        cue.last=-1;
      }
    }
  }
  function stageBox(element) {
    const rect=element.getBoundingClientRect(),computed=getComputedStyle(element);
    // Bounding rectangles include CSS rotation. Keep their center, but measure
    // the unrotated border box so the carry lands on the actual target pose.
    const w=element.offsetWidth||parseFloat(computed.width)||rect.width/fit.scale;
    const h=element.offsetHeight||parseFloat(computed.height)||rect.height/fit.scale;
    let rotation=0;
    for(let node=element;node&&node!==stage;node=node.parentElement) {
      const rotate=getComputedStyle(node).rotate||'none',angle=rotate.trim().split(/\s+/).pop();
      const value=parseFloat(angle);
      if(Number.isFinite(value))rotation+=angle.endsWith('rad')?value*180/Math.PI:angle.endsWith('turn')?value*360:value;
    }
    return {x:(rect.left+rect.width/2-fit.left)/fit.scale,y:(rect.top+rect.height/2-fit.top)/fit.scale,w,h,rotation};
  }
  function carryClone(element,box) {
    const clone=element.cloneNode(true),computed=getComputedStyle(element);
    clone.removeAttribute('id');clone.removeAttribute('data-carry');clone.classList.remove('cue');
    clone.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
    clone.querySelectorAll('a,button,input').forEach(node=>{node.tabIndex=-1;});
    Object.assign(clone.style,{position:'absolute',left:'0',top:'0',right:'auto',bottom:'auto',width:`${box.w}px`,height:`${box.h}px`,margin:'0',transform:'none',transformOrigin:'0 0',rotate:'none',opacity:'1',visibility:'visible',borderRadius:computed.borderRadius,background:computed.background,color:computed.color});
    return clone;
  }
  function releaseCarry(complete=false) {
    carry.forEach(item=>{
      item.from.style.visibility=item.fromVisibility;item.to.style.visibility=item.toVisibility;item.overlay.remove();
      if(complete){const cue=meta[active].cues.find(candidate=>candidate.element===item.to);if(cue){cue.carried=true;cue.last=-1;}}
    });carry=[];
  }
  function createCarry(fromIndex,toIndex) {
    const targets=Array.from(slides[toIndex].querySelectorAll('[data-carry]'));
    const sources=Array.from(slides[fromIndex].querySelectorAll('[data-carry]'));
    for(const from of sources) {
      const to=targets.find(element=>element.dataset.carry===from.dataset.carry);if(!to)continue;
      const start=stageBox(from),end=stageBox(to);if(!start.w||!start.h||!end.w||!end.h)continue;
      const overlay=document.createElement('div'),sourceClone=carryClone(from,start),targetClone=carryClone(to,end);
      overlay.dataset.carryOverlay=from.dataset.carry;overlay.setAttribute('aria-hidden','true');
      Object.assign(overlay.style,{position:'absolute',left:'0',top:'0',pointerEvents:'none',zIndex:'20',transformOrigin:'50% 50%'});
      overlay.appendChild(sourceClone);overlay.appendChild(targetClone);stage.appendChild(overlay);
      carry.push({from,to,start,end,overlay,sourceClone,targetClone,targetCue:meta[toIndex].cues.find(cue=>cue.element===to),fromVisibility:from.style.visibility,toVisibility:to.style.visibility});
      from.style.visibility='hidden';to.style.visibility='hidden';
    }
  }
  function paintCarry(raw) {
    const k=travelEase(clamp((raw-.05)/.88));
    carry.forEach(item=>{
      const x=lerp(item.start.x,item.end.x,k),y=lerp(item.start.y,item.end.y,k)-Math.sin(k*Math.PI)*45;
      const w=lerp(item.start.w,item.end.w,k),h=lerp(item.start.h,item.end.h,k);
      const rotation=lerp(item.start.rotation,item.end.rotation,k),morph=smooth((k-.18)/.66);
      // Fade into the real target before the transition ends. This preserves
      // its native stacking order as well as its final shape, crop and type.
      // The native target is opaque underneath the fading overlay, preventing
      // another coverage dip during this last source-over handoff.
      const handoff=smooth((raw-.84)/.10);
      Object.assign(item.overlay.style,{width:`${rounded(w)}px`,height:`${rounded(h)}px`,opacity:String(1-handoff),transform:`translate3d(${rounded(x-w/2)}px,${rounded(y-h/2)}px,0) rotate(${rounded(rotation)}deg)`});
      // Keep an opaque base while the target fades over it. Complementary
      // CSS opacities would yield 1 - m + m² coverage and leak the field.
      // Final handoff resolves any differing corner shapes in the native DOM.
      Object.assign(item.sourceClone.style,{opacity:'1',transform:`scale(${w/item.start.w},${h/item.start.h})`});
      Object.assign(item.targetClone.style,{opacity:String(morph),transform:`scale(${w/item.end.w},${h/item.end.h})`});
      if(handoff>0) {
        if(item.targetCue){item.targetCue.carried=true;item.targetCue.last=-1;}
        item.to.style.visibility=item.toVisibility;item.to.style.transform='none';item.to.style.opacity='1';
      }
    });
  }
  function finishTransition() {
    releaseCarry(true);hide(outgoing);outgoing=-1;transition=null;
    if(active>=0){const slide=slides[active];slide.style.clipPath='';slide.style.webkitClipPath='';slide.style.opacity='';slide.style.transform='';slide.style.zIndex='';}
  }
  function updatePlayButton() {
    if(!autoplayButton)return;
    autoplayButton.textContent=playing?'Pause':'Play deck';autoplayButton.setAttribute('aria-pressed',String(playing));
    autoplayButton.disabled=motionDisabled()||heldTime!==null;
  }
  function setPlaying(value) {
    playing=Boolean(value)&&!clockHeld();playStartedAt=clock;updatePlayButton();schedule();
  }
  function render() {
    if(active<0)return;
    const disabled=motionDisabled(),elapsed=clock-enteredAt;
    let geometry={kind:0,progress:1,raw:1,center:meta[active].anchor,edge:0,line:[1,0,WIDTH],bandCount:5,bandEdges:[],softness:1.25};
    let fromIndex=active,fromTheme=meta[active].theme,fromAge=elapsed;
    if(transition) {
      const raw=disabled?1:clamp((clock-transition.start)/transition.spec.duration);
      fromIndex=outgoing;fromTheme=meta[outgoing].theme;fromAge=clock-transition.fromEnteredAt;
      geometry=geometryFor(transition.name,raw,transition.anchor,transition.direction);
      if(raw>=1)finishTransition();
      else {
        const path=maskPath(geometry);
        slides[active].style.clipPath=`path(evenodd, "${path}")`;
        slides[outgoing].style.clipPath=`path(evenodd, "${outerPath}${path}")`;
        paintDeparture(outgoing,raw);
      }
    }
    paintCues(active,elapsed,disabled,buildAt);
    if(transition)paintCarry(geometry.raw);
    const settled=disabled||(!transition&&elapsed>=meta[active].settle+buildAt);
    slides[active].classList.toggle('is-settled',settled);slides[active].classList.toggle('is-entering',!settled);
    canvas.style.backgroundColor=meta[active].background;
    if(world) {
      try {world.draw({time:disabled?0:clock/1000,theme:meta[active].theme,scene:active,toScene:active,fromScene:fromIndex,
        transition:geometry.progress,transitionFrame:geometry,previousTheme:fromTheme,previousScene:fromIndex,
        age:disabled?8:elapsed/1000,sceneAge:disabled?8:elapsed/1000,fromAge:disabled?8:fromAge/1000,previousSceneAge:disabled?8:fromAge/1000,still:disabled});}
      catch(error){console.warn('Decorative background stopped; using the static palette.',error);if(world.dispose)world.dispose();world=null;canvas.style.backgroundColor=meta[active].background;}
    }
    root.dataset.slide=String(active+1);root.dataset.settled=String(settled);
    root.dataset.status=document.hidden?'paused':heldTime!==null?'capture':disabled?'still':transition?'transition':settled?'settled':'building';
    root.dataset.transition=transition?transition.name:'none';root.dataset.progress=geometry.progress.toFixed(4);
    root.dataset.age=(elapsed/1000).toFixed(3);root.dataset.autoplay=String(playing);
    root.dataset.renderer=canvas.dataset.renderer||(world&&world.gl?'webgl':'css');
    root.dataset.raf=String(frame!==null);
    if(playing&&!clockHeld()&&settled&&clock-Math.max(enteredAt,playStartedAt)>Math.max(8000,meta[active].settle+buildAt+3500)) {
      if(active===slides.length-1)setPlaying(false);else go(active+1,{automatic:true});
    }
  }
  function tick(now) {
    frame=null;
    if(document.hidden||clockHeld()){lastFrame=null;root.dataset.raf='false';return;}
    if(lastFrame!==null)clock+=Math.min(50,Math.max(0,now-lastFrame));
    lastFrame=now;render();schedule();
  }
  function schedule(){if(ready&&frame===null&&!document.hidden&&!clockHeld()){frame=requestAnimationFrame(tick);root.dataset.raf='true';}}
  function stop(){if(frame!==null)cancelAnimationFrame(frame);frame=null;lastFrame=null;root.dataset.raf='false';}
  function go(index,{initial=false,fromHash=false,force=false,automatic=false,captureFrom=null}={}) {
    index=Math.round(clamp(index,0,slides.length-1));if(!Number.isFinite(index))return;
    if(!initial&&!automatic&&playing)setPlaying(false);
    if(index===active&&!force)return;
    finishTransition();
    const old=captureFrom===null?active:captureFrom,oldEnteredAt=enteredAt;
    if(old>=0&&slides[old].contains(document.activeElement)&&document.activeElement instanceof HTMLElement)document.activeElement.blur();
    if(active>=0&&active!==old&&active!==index)hide(active);
    active=index;enteredAt=clock;buildAt=0;cleanSlide(active);
    const slide=slides[active];slide.hidden=false;slide.inert=false;slide.removeAttribute('aria-hidden');slide.classList.add('is-active');
    if(old>=0&&old!==active&&(!initial||captureFrom!==null)&&!motionDisabled()) {
      outgoing=old;slides[old].hidden=false;slides[old].inert=true;slides[old].setAttribute('aria-hidden','true');
      paintCues(old,0,true);paintCues(active,0,true);
      createCarry(old,active);meta[active].cues.forEach(cue=>{cue.last=-1;});
      slides[old].classList.remove('is-active','is-entering','is-settled');slides[old].classList.add('is-leaving');
      const name=meta[active].move,spec=REGISTRY[name];buildAt=spec.duration*spec.build;
      transition={name,spec,start:clock,fromEnteredAt:oldEnteredAt,anchor:meta[active].anchor,direction:active>=old?1:-1};
      slides[active].style.zIndex='2';slides[old].style.zIndex='1';
    }else if(old!==active)hide(old);
    previous.disabled=active===0;next.disabled=active===slides.length-1;count.textContent=`${active+1} / ${slides.length}`;
    document.title=`${slide.dataset.title} — ${deckTitle}`;
    if(!fromHash){const url=`${location.pathname}${location.search}#${active+1}`;history[initial||force?'replaceState':'pushState'](null,'',url);}
    if(heldTime!==null){enteredAt=clock-heldTime;if(transition){transition.start=clock-heldTime;transition.fromEnteredAt=clock-8000;}}
    render();updatePlayButton();schedule();
  }
  function hashIndex(){const match=/^#(\d+)$/.exec(location.hash);return match?clamp(Number(match[1])-1,0,slides.length-1):0;}
  function resize() {
    const width=Math.max(1,innerWidth),height=Math.max(1,innerHeight),dpr=Math.min(2,devicePixelRatio||1);
    const scale=Math.min(width/WIDTH,height/HEIGHT),cssW=WIDTH*scale,cssH=HEIGHT*scale;
    const left=Math.round((width-cssW)*.5*dpr)/dpr,top=Math.round((height-cssH)*.5*dpr)/dpr;
    fit={scale,left,top};stage.style.transform=`translate(${left}px,${top}px) scale(${scale})`;
    Object.assign(canvas.style,{left:`${left}px`,top:`${top}px`,width:`${cssW}px`,height:`${cssH}px`});
    if(world)world.resize(cssW,cssH,dpr);render();
  }
  previous.addEventListener('click',()=>go(active-1));next.addEventListener('click',()=>go(active+1));replay.addEventListener('click',()=>go(active,{force:true}));
  if(autoplayButton)autoplayButton.addEventListener('click',()=>{if(!playing&&active===slides.length-1)go(0);setPlaying(!playing);render();});
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey)return;
    if(event.target instanceof Element) {
      if(event.target.closest('input,textarea,select,[contenteditable],[role="textbox"],[role="slider"]'))return;
      const interactive=event.target.closest('button,a,[role="button"]');
      if(interactive&&(!controls?.contains(interactive)||event.key===' '||event.key==='Enter'))return;
    }
    if(event.key.toLowerCase()==='r'){event.preventDefault();go(active,{force:true});return;}
    const destination=event.key==='Home'?0:event.key==='End'?slides.length-1:['ArrowRight','PageDown'].includes(event.key)||(event.key===' '&&!event.shiftKey)?active+1:['ArrowLeft','PageUp'].includes(event.key)||(event.key===' '&&event.shiftKey)?active-1:null;
    if(destination!==null){event.preventDefault();go(destination);}
  });
  addEventListener('hashchange',()=>{if(ready)go(hashIndex(),{fromHash:true});});
  addEventListener('resize',resize,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();root.dataset.status='paused';}else{render();schedule();}});
  reducedQuery.addEventListener('change',()=>{stop();finishTransition();if(active>=0)enteredAt=clock-meta[active].settle-buildAt;setPlaying(false);render();schedule();});
  addEventListener('beforeprint',()=>{printing=true;stop();finishTransition();slides.forEach((_,index)=>paintCues(index,0,true));render();});
  addEventListener('afterprint',()=>{printing=false;render();schedule();});
  // Stable public navigation API; browser QA can also read data-* on <html>.
  window.CinematicDeck={go:index=>go(index-1),replay:()=>go(active,{force:true}),play:()=>{setPlaying(true);render();},pause:()=>{setPlaying(false);render();},
    get state(){return {slide:active+1,age:clock-enteredAt,transition:transition?.name||false,rafActive:frame!==null,still:motionDisabled(),playing,ready,carryCount:carry.length};},
    refreshPalette(){meta.forEach((scene,index)=>{scene.background=getComputedStyle(slides[index]).getPropertyValue('--ground').trim()||'#f0ede6';});world?.refreshPalette();render();},
    geometryFor,maskPath};
  async function boot() {
    slides.forEach((_,index)=>hide(index));resize();
    const fonts=document.fonts?document.fonts.ready:Promise.resolve();
    const images=Array.from(document.images).map(img=>img.decode?img.decode().catch(()=>{img.dataset.unavailable='true';}):Promise.resolve());
    await Promise.all([fonts,...images]);ready=true;
    const destination=hashIndex();
    const specifiedFrom=params.has('from')?Number(params.get('from'))-1:destination-1;
    const captureFrom=heldTime!==null&&!motionDisabled()&&Number.isInteger(specifiedFrom)&&specifiedFrom>=0&&specifiedFrom<slides.length&&specifiedFrom!==destination?specifiedFrom:null;
    go(destination,{initial:true,captureFrom});if(clockHeld())playing=false;updatePlayButton();render();root.classList.add('ready');
  }
  boot().catch(error=>{console.error('Presentation could not initialize.',error);ready=true;go(hashIndex(),{initial:true});root.classList.add('ready');});
})();
