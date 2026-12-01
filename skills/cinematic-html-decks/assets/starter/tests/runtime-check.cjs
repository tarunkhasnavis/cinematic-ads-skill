/* Browser-independent controller checks. The tiny DOM models lifecycle and
   geometry ownership; visual layout and WebGL compilation need browser QA. */
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../deck.js'),'utf8');
const markup=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
class Classes {
  constructor(value=''){this.values=new Set(value.split(/\s+/).filter(Boolean));}
  add(...names){names.forEach(name=>this.values.add(name));}
  remove(...names){names.forEach(name=>this.values.delete(name));}
  contains(name){return this.values.has(name);}
  toggle(name,force=!this.contains(name)){force?this.add(name):this.remove(name);return force;}
}
class Element {
  constructor(tag='div',classes=''){this.tagName=tag.toUpperCase();this.classList=new Classes(classes);this.dataset={};this.style={};this.children=[];this.listeners={};this.attrs={};this.hidden=false;this.inert=false;}
  appendChild(child){this.children.push(child);child.parentNode=this;child.parentElement=this;return child;}
  remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(child=>child!==this);}
  setAttribute(name,value){this.attrs[name]=String(value);}
  removeAttribute(name){delete this.attrs[name];}
  addEventListener(name,fn){(this.listeners[name]??=[]).push(fn);}
  dispatch(name,event={}){(this.listeners[name]||[]).forEach(fn=>fn(event));}
  matches(selector){return selector.split(',').some(value=>value.startsWith('.')?this.classList.contains(value.slice(1)):value==='[data-carry]'?'carry'in this.dataset:value==='[data-draw-at]'?'drawAt'in this.dataset:value==='[id]'?Boolean(this.attrs.id):this.tagName===value.toUpperCase());}
  closest(selector){return this.matches(selector)?this:this.parentNode?.closest(selector)||null;}
  querySelectorAll(selector){return this.children.flatMap(child=>[...(child.matches(selector)?[child]:[]),...child.querySelectorAll(selector)]);}
  contains(element){return element===this||this.children.some(child=>child.contains(element));}
  cloneNode(deep){const clone=new Element(this.tagName,[...this.classList.values].join(' '));clone.dataset={...this.dataset};clone.style={...this.style};clone.attrs={...this.attrs};if(deep)this.children.forEach(child=>clone.appendChild(child.cloneNode(true)));return clone;}
  getBoundingClientRect(){return this.fixtureRect||{left:800,top:200,width:300,height:400};}
  blur(){}
}
async function create(search='',hash='#1',reduced=false){
  const root=new Element('html'),stage=new Element(),canvas=new Element('canvas'),elements={stage,world:canvas};
  elements.controls=new Element('nav');
  for(const id of ['previous','next','replay','slide-count','autoplay'])elements[id]=elements.controls.appendChild(new Element('button'));
  [...markup.matchAll(/<section\b([^>]+)>/g)].forEach((match,index)=>{
    const slide=new Element('section','slide');
    for(const attr of match[1].matchAll(/data-([a-z-]+)="([^"]*)"/g))slide.dataset[attr[1].replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())]=attr[2];
    const headline=slide.appendChild(new Element('h1','cue'));headline.dataset={cinematic:'headline',at:'.12'};
    const photo=slide.appendChild(new Element('figure','cue'));photo.dataset={cinematic:'photo',at:'.3'};
    photo.dataset.carry='coast';
    const poses={0:[884,145,490,580,8],1:[674,270,207,239,-4],2:[78,366,596,334,-2],3:[852,190,480,485,-8],4:[854,238,448,225,0]};
    if(poses[index]){
      const [x,y,w,h,rotation]=poses[index],angle=rotation*Math.PI/180;
      const boundW=Math.abs(w*Math.cos(angle))+Math.abs(h*Math.sin(angle)),boundH=Math.abs(w*Math.sin(angle))+Math.abs(h*Math.cos(angle));
      Object.assign(photo,{offsetWidth:w,offsetHeight:h,fixtureRotate:`${rotation}deg`,fixtureRect:{left:x+w/2-boundW/2,top:y+h/2-boundH/2,width:boundW,height:boundH}});
    }
    if(index===1){const svg=slide.appendChild(new Element('svg'));const line=svg.appendChild(new Element('path'));line.dataset.drawAt='.6';}
    stage.appendChild(slide);
  });
  canvas.parentElement=root;
  const document=new Element();Object.assign(document,{documentElement:root,title:'Starter test',hidden:false,activeElement:null,images:[],getElementById:id=>elements[id],createElement:tag=>new Element(tag)});
  const windowEvents=new Element(),media=new Element();media.matches=reduced;
  const location={search,hash,pathname:'/index.html'},historyCalls=[],raf=new Map();let seq=0,now=0;
  const history={pushState(...args){historyCalls.push(['push',args[2]]);location.hash=args[2].split('#')[1]?`#${args[2].split('#')[1]}`:'';},replaceState(...args){historyCalls.push(['replace',args[2]]);location.hash=`#${args[2].split('#')[1]}`;}};
  class World {constructor(){this.gl={};this.lastFrame=null;}resize(){}draw(frame){this.lastFrame=frame;canvas.dataset.lastKind=String(frame.transitionFrame.kind);}}
  const context={document,location,history,Element,HTMLElement:Element,URLSearchParams,console,Promise,Math,Number,Array,Boolean,String,innerWidth:1440,innerHeight:810,devicePixelRatio:1,
    matchMedia:()=>media,addEventListener:windowEvents.addEventListener.bind(windowEvents),getComputedStyle:element=>({color:'#173d33',borderRadius:'20px',background:'transparent',rotate:element.fixtureRotate||'none',getPropertyValue:name=>({'--ground':'#f0ede6','--ink':'#222a30','--accent':'#af5737','--field-strength':'.17'})[name]||''}),
    requestAnimationFrame:fn=>{const id=++seq;raf.set(id,fn);return id;},cancelAnimationFrame:id=>raf.delete(id),DeckWorld:World};
  context.window=context;vm.runInNewContext(source,context,{filename:'deck.js'});await Promise.resolve();await Promise.resolve();await Promise.resolve();
  const advance=ms=>{for(let elapsed=0;elapsed<ms;elapsed+=25){now+=25;const callbacks=[...raf.values()];raf.clear();callbacks.forEach(fn=>fn(now));}};
  return {deck:context.CinematicDeck,root,stage,slides:stage.querySelectorAll('.slide'),elements,media,document,location,historyCalls,raf,advance,events:windowEvents};
}
function assertClean(env){assert.equal(env.stage.querySelectorAll('[data-carry]').filter(node=>node.style.visibility==='hidden').length,0);assert.equal(env.stage.children.filter(node=>node.dataset.carryOverlay).length,0);env.slides.forEach(slide=>assert.ok(!slide.style.clipPath));}
(async()=>{
  const normal=await create();assert.equal(normal.deck.state.ready,true);assert.equal(normal.deck.state.slide,1);assert.equal(normal.raf.size,1);
  normal.advance(4000);assert.equal(normal.root.dataset.status,'settled');
  normal.deck.go(3);normal.advance(2100);normal.deck.go(4);
  assert.equal(normal.deck.state.carryCount,1);assert.equal(normal.slides.filter(slide=>!slide.hidden).length,2);
  normal.advance(250);normal.deck.go(5);normal.deck.go(3);normal.deck.go(2);
  assert.equal(normal.slides.filter(slide=>!slide.hidden).length,2);assert.equal(normal.slides.filter(slide=>!slide.inert).length,1);assert.equal(normal.deck.state.slide,2);
  normal.advance(5000);assertClean(normal);assert.equal(normal.slides.filter(slide=>!slide.hidden).length,1);
  normal.deck.go(5);normal.advance(250);normal.deck.replay();assertClean(normal);assert.equal(normal.slides.filter(slide=>!slide.hidden).length,1);
  const writes=normal.historyCalls.length;normal.location.hash='#3';normal.events.dispatch('hashchange');assert.equal(normal.deck.state.slide,3);assert.equal(normal.historyCalls.length,writes);
  normal.advance(250);normal.document.hidden=true;normal.document.dispatch('visibilitychange');const paused=normal.deck.state.age;normal.advance(4000);assert.equal(normal.raf.size,0);assert.equal(normal.deck.state.age,paused);
  normal.document.hidden=false;normal.document.dispatch('visibilitychange');normal.advance(100);assert.equal(normal.raf.size,1);
  normal.media.matches=true;normal.media.dispatch('change');assert.equal(normal.raf.size,0);assert.equal(normal.root.dataset.status,'still');assertClean(normal);
  normal.slides[2].querySelectorAll('.cue').forEach(cue=>assert.equal(Number(cue.style.opacity),1));
  normal.media.matches=false;normal.media.dispatch('change');assert.equal(normal.raf.size,1);
  const staticDeck=await create('?still=1','#4');assert.equal(staticDeck.deck.state.slide,4);assert.equal(staticDeck.raf.size,0);assert.equal(staticDeck.root.dataset.status,'still');assertClean(staticDeck);
  const held=await create('?from=2&t=.75&clean=1','#3');assert.equal(held.deck.state.slide,3);assert.equal(held.deck.state.transition,'diagonal');assert.equal(held.deck.state.age,750);assert.equal(held.raf.size,0);assert.equal(held.slides.filter(slide=>!slide.hidden).length,2);assert.ok(held.slides[2].style.clipPath.startsWith('path(evenodd,'));
  const midCarry=await create('?from=1&t=.75','#2');
  const midOverlay=midCarry.stage.children.find(node=>node.dataset.carryOverlay);
  const sourceAlpha=Number(midOverlay.children[0].style.opacity),targetAlpha=Number(midOverlay.children[1].style.opacity);
  assert.equal(sourceAlpha,1);assert.ok(targetAlpha>0&&targetAlpha<1);assert.equal(sourceAlpha+targetAlpha*(1-sourceAlpha),1);
  const handoffCarry=await create('?from=3&t=1.55','#4');
  const handoffOverlay=handoffCarry.stage.children.find(node=>node.dataset.carryOverlay);
  const overlayAlpha=Number(handoffOverlay.style.opacity),nativeAlpha=Number(handoffCarry.slides[3].querySelectorAll('[data-carry]')[0].style.opacity);
  assert.ok(overlayAlpha>0&&overlayAlpha<1);assert.equal(nativeAlpha,1);assert.equal(overlayAlpha+nativeAlpha*(1-overlayAlpha),1);
  const lateCarry=await create('?from=3&t=1.68','#4');
  const overlay=lateCarry.stage.children.find(node=>node.dataset.carryOverlay);
  assert.equal(overlay.style.width,'480px');assert.equal(overlay.style.height,'485px');
  assert.equal(overlay.style.transform,'translate3d(852px,190px,0) rotate(-8deg)');
  assert.equal(overlay.style.opacity,'0');assert.equal(lateCarry.slides[3].querySelectorAll('[data-carry]')[0].style.opacity,'1');
  normal.deck.go(5);normal.advance(3500);
  const press=(key,target=normal.elements.autoplay)=>{let prevented=false;normal.document.dispatch('keydown',{key,target,preventDefault(){prevented=true;}});return prevented;};
  assert.equal(press('ArrowLeft'),true);assert.equal(normal.deck.state.slide,4);
  normal.advance(500);assert.equal(press('r'),true);assert.equal(normal.deck.state.age,0);assert.equal(normal.deck.state.transition,false);assertClean(normal);
  assert.equal(press('Home'),true);assert.equal(normal.deck.state.slide,1);
  assert.equal(press('End'),true);assert.equal(normal.deck.state.slide,5);
  assert.equal(press(' '),false);assert.equal(normal.deck.state.slide,5);assert.equal(press('Enter'),false);
  assert.equal(press('ArrowLeft',new Element('input')),false);assert.equal(normal.deck.state.slide,5);
  const implicit=await create('?t=.7','#5');assert.equal(implicit.deck.state.transition,'iris');assert.equal(implicit.raf.size,0);
  const autoplay=await create('?autoplay=1','#4');assert.equal(autoplay.deck.state.playing,true);autoplay.advance(20000);assert.equal(autoplay.deck.state.slide,5);assert.equal(autoplay.deck.state.playing,false);assert.equal(autoplay.raf.size,1);
  autoplay.deck.play();autoplay.deck.go(2);assert.equal(autoplay.deck.state.playing,false);
  for(const name of ['iris','diagonal','shutter','ribbon'])for(const progress of [0,.1,.5,.9,1]){
    const geometry=normal.deck.geometryFor(name,progress,[1040,405],1);
    assert.ok(Number.isFinite(geometry.edge));assert.ok(geometry.line.every(Number.isFinite));assert.ok(!normal.deck.maskPath(geometry).includes('NaN'));assert.equal(geometry.progress===0,progress===0);assert.equal(geometry.progress===1,progress===1);
    if(name==='shutter')assert.equal(geometry.bandEdges.length,5);
  }
  assert.equal(normal.deck.geometryFor('shutter',.5).kind,3);
  console.log('PASS: rapid navigation, carry cleanup and rotated landing/opaque source-over coverage, replay, hash history, hidden pause, reduced/still/capture, autoplay single-clock, focused controls and four geometric masks.');
})().catch(error=>{console.error(error);process.exitCode=1;});
