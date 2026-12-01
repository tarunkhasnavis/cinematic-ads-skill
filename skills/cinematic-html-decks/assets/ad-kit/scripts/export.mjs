#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { PRESETS, PRESET_NAMES, parseExportArgs } from './presets.mjs';
import { PACKAGE_ROOT, openAd } from './local-page.mjs';
import { comparePixels, equivalentPixels, SEEK_TOLERANCE } from './pixels.mjs';
const run=promisify(execFile);
export const ffmpeg=()=>process.env.FFMPEG_PATH||'ffmpeg';
const sha=data=>createHash('sha256').update(data).digest('hex');

export async function encodeAd(ad, destination, { silentAudio=false }={}) {
  const {width,height,fps,bitrate}=ad.spec;
  const frames=Math.round(ad.duration*fps);
  if(Math.abs(frames/fps-ad.duration)>1e-6)throw new Error('Duration must be a whole number of frames at the preset frame rate.');
  const temporary=destination.replace(/\.mp4$/,'.partial.mp4');
  const args=['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','png','-framerate',String(fps),'-i','pipe:0'];
  if(silentAudio)args.push('-f','lavfi','-i','anullsrc=r=48000:cl=stereo');
  args.push('-map','0:v:0');
  if(silentAudio)args.push('-map','1:a:0','-c:a','aac','-profile:a','aac_low','-b:a','128k','-ar','48000');
  else args.push('-an');
  args.push('-c:v','libx264','-preset','medium','-profile:v','high','-bf','0','-vf','scale=out_color_matrix=bt709:out_range=tv,setsar=1','-pix_fmt','yuv420p',
    '-r',String(fps),'-fps_mode','cfr','-b:v',bitrate,'-maxrate','10M','-bufsize','16M','-g',String(fps*2),
    '-frames:v',String(frames),'-t',String(ad.duration),'-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv',
    '-movflags','+faststart','-use_editlist','0','-avoid_negative_ts','disabled',temporary);
  const child=spawn(ffmpeg(),args,{stdio:['pipe','ignore','pipe']});
  let stderr='';child.stderr.on('data',data=>stderr=(stderr+data).slice(-8000));
  child.stdin.on('error',()=>{});
  const closed=new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',code=>code===0?resolve():reject(new Error(`FFmpeg failed (${code}): ${stderr}`)))});
  closed.catch(()=>{});
  try{
    for(let frame=0;frame<frames;frame++){
      const png=await ad.render(frame/fps);
      await new Promise((resolve,reject)=>child.stdin.write(png,error=>error?reject(error):resolve()));
      if(frame%(fps*3)===0)console.log(`  ${frame/fps}/${ad.duration}s`);
    }
    child.stdin.end();await closed;
    await fs.rename(temporary,destination);
    return {frames,bytes:(await fs.stat(destination)).size};
  }catch(error){child.stdin.destroy();child.kill('SIGTERM');await closed.catch(()=>{});await fs.rm(temporary,{force:true});throw error}
}

export async function exportPreset(html,preset,out,{silentAudio=false,stillsOnly=false,browser}={}){
  const ad=await openAd(html,preset,{browser});
  try{
    await fs.mkdir(out,{recursive:true});
    const base=String(ad.name||path.basename(html,path.extname(html))).replace(/[^a-z0-9_-]+/gi,'-')+'-'+preset;
    const times=[0,Math.min(2,ad.duration*.2),ad.duration*.5,Math.max(0,ad.duration-1)];
    const samples=[];
    for(const time of times){
      const png=await ad.render(time);
      const name=`${base}-${String(Math.round(time*1000)).padStart(5,'0')}ms.png`;
      await fs.writeFile(path.join(out,name),png);
      samples.push({time,file:name,sha256:sha(png)});
    }
    // Seeking backwards must reproduce the same frame, rather than depend on accumulated simulation state.
    const repeated=await ad.render(times[1]);
    const original=await fs.readFile(path.join(out,samples[1].file));
    const seekDifference=comparePixels(original,repeated);
    if(!equivalentPixels(original,repeated))throw new Error(`Non-deterministic render at ${times[1]}s. Drive every animation from the supplied time. Pixel mean/max difference: ${seekDifference.mean}/${seekDifference.max}`);
    const poster=`${base}-poster.png`;
    await fs.writeFile(path.join(out,poster),repeated);
    let video;
    if(!stillsOnly){console.log(`Rendering ${preset}: ${ad.spec.width}×${ad.spec.height}, ${ad.duration}s`);video=await encodeAd(ad,path.join(out,`${base}.mp4`),{silentAudio})}
    const manifest={version:1,preset,...ad.spec,duration:ad.duration,audio:silentAudio?'silent-aac':'none',video:stillsOnly?null:`${base}.mp4`,poster,samples,
      source:path.basename(html),network:'local assets only',deterministicSeek:true,seekTolerance:SEEK_TOLERANCE,seekPixelDifference:seekDifference,...video};
    await fs.writeFile(path.join(out,`${base}.json`),JSON.stringify(manifest,null,2)+'\n');
    ad.checkErrors();console.log(`Saved ${base}${stillsOnly?' stills':'.mp4'}`);return manifest;
  }finally{await ad.close()}
}

async function main(){
  const args=process.argv.slice(2),options=parseExportArgs(args);
  if(options.help){console.log('npm run export -- [--html examples/index.html] [--preset x-square|meta-feed|meta-vertical|all] [--out exports] [--silent-audio] [--stills-only]\nOnly trusted local HTML is executed; remote requests are blocked. Install Chromium with npx playwright install chromium and provide ffmpeg on PATH.');return}
  const html=path.resolve(args.includes('--html')?process.cwd():PACKAGE_ROOT,options.html);
  const out=path.resolve(args.includes('--out')?process.cwd():PACKAGE_ROOT,options.out);
  if(!options.stillsOnly)await run(ffmpeg(),['-version']);
  const browser=await chromium.launch({headless:true});
  try{for(const preset of options.preset==='all'?PRESET_NAMES:[options.preset])await exportPreset(html,preset,out,{...options,browser})}
  finally{await browser.close()}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{console.error(error.stack||error);process.exitCode=1});
