/* Tests renderer ownership and exact uniform transfer without a browser/GPU.
   Real shader compilation and visual agreement remain browser checks. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..');
const source=fs.readFileSync(path.join(root,'world.js'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),css=fs.readFileSync(path.join(root,'deck.css'),'utf8');
const sceneElements=[...html.matchAll(/<section\b([^>]+)>/g)].map(match=>({dataset:Object.fromEntries([...match[1].matchAll(/data-([a-z-]+)="([^"]*)"/g)].map(attr=>[attr[1],attr[2]]))}));
const tokens=Object.fromEntries([...css.matchAll(/(--theme-[a-z-]+):([^;]+);/g)].map(match=>[match[1],match[2].trim()]));
function makeEnvironment({fallback=false}={}){
  const uniforms={},listeners={},calls={draw:0,deleted:0,shader:[]};
  const gl={VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,DEPTH_TEST:5,BLEND:6,CULL_FACE:7,TRIANGLES:8,
    createShader:type=>({type}),shaderSource:(shader,code)=>calls.shader.push({type:shader.type,code}),compileShader(){},getShaderParameter:()=>true,getShaderInfoLog:()=>'',deleteShader(){},
    createProgram:()=>({}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,getProgramInfoLog:()=>'',deleteProgram(){calls.deleted++;},
    getUniformLocation:(_,name)=>name,disable(){},viewport(){},useProgram(){},
    uniform1f:(name,value)=>uniforms[name]=value,uniform2f:(name,...values)=>uniforms[name]=values,
    uniform3fv:(name,value)=>uniforms[name]=Array.from(value),uniform4fv:(name,value)=>uniforms[name]=Array.from(value),uniform1fv:(name,value)=>uniforms[name]=Array.from(value),
    drawArrays(){calls.draw++;}};
  const canvas={dataset:{},style:{},hidden:false,parentElement:{style:{}},width:1,height:1,getContext:()=>fallback?null:gl,
    addEventListener:(name,fn)=>listeners[name]=fn,removeEventListener:name=>delete listeners[name]};
  const colorContext={fillStyle:'#000000',clearRect(){},fillRect(){},getImageData(){
    const hex=/^#([\da-f]{6})$/i.exec(this.fillStyle),rgb=/^rgb\((\d+),(\d+),(\d+)\)$/.exec(this.fillStyle);
    const values=hex?[0,2,4].map(at=>parseInt(hex[1].slice(at,at+2),16)):rgb?rgb.slice(1).map(Number):[0,0,0];return{data:[...values,255]};}};
  const context={console,Float32Array,Math,Number,Object,Array,Boolean,TypeError,
    document:{querySelectorAll:()=>sceneElements,createElement:()=>({getContext:()=>colorContext})},
    getComputedStyle:element=>({getPropertyValue:name=>tokens[`--theme-${element.dataset.theme}-${({'--ground':'ground','--ink':'ink','--accent':'accent','--field-strength':'strength'})[name]}`]||''})};
  context.window=context;vm.runInNewContext(source,context,{filename:'world.js'});
  return {world:new context.DeckWorld(canvas),canvas,gl,uniforms,listeners,calls};
}
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<.00001,`${actual} != ${expected}`);
const env=makeEnvironment();assert.equal(env.canvas.dataset.renderer,'webgl');assert.equal(env.world.scenes.length,5);
env.world.resize(1440,810,3);assert.equal(env.canvas.width,2880);assert.equal(env.canvas.height,1620);
for(const kind of [1,2,3,4]){
  const geometry={kind,progress:.63,center:[1040,405],edge:570,line:[.6,.8,580],bandEdges:[-2,200,720,1100,1442],softness:1.25};
  env.world.draw({time:2,fromScene:0,toScene:1,age:.75,fromAge:8,transitionFrame:geometry});
  assert.equal(env.uniforms.u_transition[0],kind);close(env.uniforms.u_transition[1],.63);assert.equal(env.uniforms.u_transition[2],570);
  assert.deepEqual(env.uniforms.u_center,[1040,405]);env.uniforms.u_line.forEach((value,index)=>close(value,[.6,.8,580][index]));
  assert.deepEqual(env.uniforms['u_bands[0]'],[0,200,720,1100,1440]);assert.deepEqual(env.uniforms.u_ages,[8,.75]);
}
// Snapshot geometry for restoration rather than retaining a caller-owned array.
const geometry={kind:2,progress:.4,line:[1,0,550],center:[720,405],edge:0};
env.world.draw({fromScene:1,toScene:2,age:.6,time:3,transitionFrame:geometry});geometry.line[2]=9999;
let prevented=false;env.listeners.webglcontextlost({preventDefault(){prevented=true;}});assert.equal(prevented,true);assert.equal(env.canvas.dataset.renderer,'css');assert.equal(env.canvas.hidden,true);
env.listeners.webglcontextrestored();assert.equal(env.canvas.dataset.renderer,'webgl');assert.equal(env.uniforms.u_line[2],550);
env.world.draw({toScene:3,time:50,age:0,fromAge:0,still:true,transitionFrame:{kind:4,progress:.2}});assert.equal(env.uniforms.u_time,0);assert.equal(env.uniforms.u_transition[1],1);assert.deepEqual(env.uniforms.u_ages,[8,8]);
// CSS palette changes are picked up explicitly, including a valid zero field.
tokens['--theme-paper-ground']='#123456';tokens['--theme-paper-strength']='0';env.world.refreshPalette();env.world.draw({toScene:0});
env.uniforms.u_ground_b.forEach((value,index)=>close(value,[18/255,52/255,86/255][index]));assert.equal(env.uniforms.u_strength[1],0);
const draws=env.calls.draw;env.world.dispose();env.world.draw({toScene:1});assert.equal(env.calls.draw,draws);assert.equal(Object.keys(env.listeners).length,0);assert.ok(env.calls.deleted>0);
const failed=makeEnvironment({fallback:true});assert.equal(failed.canvas.dataset.renderer,'css');assert.equal(failed.canvas.hidden,true);failed.world.draw({toScene:0});assert.match(failed.canvas.parentElement.style.backgroundColor,/^rgb\(/);
console.log('PASS: markup-driven scenes, CSS palette refresh/zero strength, four exact geometry uniforms, DPR cap, still clock, context restoration snapshot, fallback and disposal.');
