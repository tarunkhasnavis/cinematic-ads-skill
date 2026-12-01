const SIZES = {'x-square':[1080,1080],'meta-feed':[1080,1350],'meta-vertical':[1080,1920]};
const stage=document.querySelector('#stage'), viewport=document.querySelector('#viewport');
const field=document.querySelector('#field'), ctx=field.getContext('2d');
const cool=document.querySelector('.edit-a'), warm=document.querySelector('.edit-b');
const query=new URLSearchParams(location.search), button=document.querySelector('#playback');
const duration=12;
let preset=SIZES[query.get('preset')]?query.get('preset'):'x-square';
let frame=0, playing=false, age=0, previous=0;
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
const ready=Promise.all([document.fonts.ready,...[...document.images].map(img=>img.decode())]).then(async()=>{
  // Rasterize each original SVG once at its intrinsic resolution. Moving masks
  // then sample a stable texture instead of making SVG raster-cache choices
  // depend on which region happened to be visible in an earlier frame.
  const textures=new Map();
  await Promise.all([...document.images].map(async img=>{
    const source=img.src;
    if(!textures.has(source)){
      const surface=document.createElement('canvas');surface.width=img.naturalWidth;surface.height=img.naturalHeight;
      surface.getContext('2d').drawImage(img,0,0);textures.set(source,surface.toDataURL('image/png'));
    }
    img.src=textures.get(source);await img.decode();
  }));
});
function fit(width,height){
  const scale=Math.min(innerWidth/width,innerHeight/height);
  stage.style.width=`${width}px`;stage.style.height=`${height}px`;stage.style.transform=`scale(${scale})`;
  viewport.style.width=`${width*scale}px`;viewport.style.height=`${height*scale}px`;
}
function drawField(t,width,height){
  if(field.width!==width||field.height!==height){field.width=width;field.height=height}
  ctx.clearRect(0,0,width,height);
  const cx=width*.77,cy=height*.82;
  ctx.save();ctx.translate(cx,cy);ctx.scale(1,.75);ctx.lineWidth=1.25;
  for(let i=0;i<28;i++){
    const radius=70+i*45+t*2.5;
    ctx.beginPath();
    for(let j=0;j<=160;j++){
      const theta=j/160*Math.PI*2;
      const r=radius+Math.sin(theta*3+t*.16)*19+Math.cos(theta*2-t*.1)*13;
      const x=Math.cos(theta)*r,y=Math.sin(theta)*r;
      j?ctx.lineTo(x,y):ctx.moveTo(x,y);
    }
    const wave=Math.exp(-Math.pow((radius-(180+t*40))/160,2));
    ctx.strokeStyle=`rgba(65,91,72,${.045+wave*.065})`;ctx.stroke();
  }
  ctx.restore();
}
function render(time, options={}){
  const t=clamp(Number.isFinite(time)?time:0,0,duration);
  const nextPreset=SIZES[options.preset]?options.preset:preset;
  preset=nextPreset;
  const [width,height]=SIZES[preset];
  if(options.width&&options.width!==width||options.height&&options.height!==height)throw new Error('This example needs its authored preset dimensions.');
  stage.dataset.preset=preset;stage.dataset.time=t.toFixed(3);fit(width,height);
  drawField(t,width,height);
  const enter=smooth(t/1.2),select=smooth((t-7)/1.5);
  const split=(50+Math.sin(clamp((t-1.8)/5)*Math.PI*2)*27)*(1-select);
  // Use the same whole-pixel edge for the clipped image and handle. This also
  // avoids history-dependent subpixel clipping in browser SVG raster caches.
  const comparisonWidth=preset==='meta-feed'?688:597;
  stage.style.setProperty('--split',`${Math.round(comparisonWidth*split/100)}px`);
  stage.style.setProperty('--selected',String(select));
  stage.style.setProperty('--selection-color',`rgba(61,94,67,${select})`);
  const spread=preset==='x-square'?1:0.4;
  cool.style.transform=`translateY(${(1-enter)*30}px) rotate(${-2*spread+Math.sin(t*.4)*.35*(1-select)}deg) scale(${1-select*.035})`;
  warm.style.transform=`translateY(${(1-enter)*52-select*8}px) rotate(${2*spread*(1-select)}deg) scale(${1+select*.025})`;
  cool.style.opacity=String(.5+enter*.5-select*.12);
  warm.style.opacity=String(.5+enter*.5);
  warm.style.borderColor=`rgba(61,94,67,${.15+select*.6})`;
  document.querySelector('.divider').style.opacity=String(1-select);
  return {time:t,preset,width,height};
}
window.CinematicAd={name:'stillroom',duration,ready,render};
function stop(){playing=false;cancelAnimationFrame(frame);frame=0;button.textContent='Play';button.setAttribute('aria-label','Play preview')}
function tick(now){if(!playing)return;if(previous)age+=Math.min((now-previous)/1000,.1);previous=now;render(Math.min(age,duration));if(age>=duration){stop();return}frame=requestAnimationFrame(tick)}
function play(){if(playing)return;if(age>=duration)age=0;playing=true;previous=0;button.textContent='Pause';button.setAttribute('aria-label','Pause preview');frame=requestAnimationFrame(tick)}
button.addEventListener('click',()=>playing?stop():play());
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('resize',()=>render(age));
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
reduce.addEventListener('change',()=>{if(reduce.matches){stop();age=duration;render(age)}});
await ready;
if(query.has('export')){document.documentElement.dataset.export='true';render(0)}
else if(query.has('t')){document.documentElement.dataset.held='true';age=clamp(Number(query.get('t'))||0,0,duration);render(age)}
else if(reduce.matches){age=duration;render(age)}
else{render(0);play()}
