#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { PNG } from 'pngjs';
import { PACKAGE_ROOT } from './local-page.mjs';
const run=promisify(execFile);
const ffmpeg=()=>process.env.FFMPEG_PATH||'ffmpeg',ffprobe=()=>process.env.FFPROBE_PATH||'ffprobe';
async function decoded(args,width,height){const {stdout}=await run(ffmpeg(),['-v','error',...args,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{encoding:'buffer',maxBuffer:width*height*4+100000});assert.equal(stdout.length,width*height*3);return stdout}

export async function verifyFile(videoPath){
  const manifestPath=videoPath.replace(/\.mp4$/,'.json');
  const manifest=JSON.parse(await fs.readFile(manifestPath,'utf8'));
  const {stdout}=await run(ffprobe(),['-v','error','-show_format','-show_streams','-of','json',videoPath]);
  const probe=JSON.parse(stdout),video=probe.streams.find(s=>s.codec_type==='video'),audio=probe.streams.find(s=>s.codec_type==='audio');
  assert.ok(video,'Video stream missing');assert.equal(video.codec_name,'h264');assert.equal(video.pix_fmt,'yuv420p');assert.equal(video.width,manifest.width);assert.equal(video.height,manifest.height);
  assert.equal(video.avg_frame_rate,`${manifest.fps}/1`);assert.equal(video.r_frame_rate,`${manifest.fps}/1`);assert.equal(video.sample_aspect_ratio,'1:1');assert.equal(video.field_order,'progressive');assert.equal(Number(video.nb_frames),Math.round(manifest.duration*manifest.fps));
  assert.ok(Math.abs(Number(probe.format.duration)-manifest.duration)<.1,'Container duration differs from requested timeline');
  if(manifest.audio==='silent-aac'){assert.ok(audio,'Expected optional silent audio');assert.equal(audio.codec_name,'aac');assert.equal(audio.profile,'LC');assert.equal(audio.channels,2);assert.equal(Number(audio.sample_rate),48000)}else assert.equal(audio,undefined,'Unexpected audio stream');
  const bytes=await fs.readFile(videoPath),moov=bytes.indexOf(Buffer.from('moov')),mdat=bytes.indexOf(Buffer.from('mdat'));
  assert.ok(moov>0&&mdat>moov,'MP4 faststart metadata is missing');
  const errors=[];
  for(const sample of [manifest.samples[1],manifest.samples.at(-1)]){
    const [actual,expected]=await Promise.all([
      decoded(['-ss',String(sample.time),'-i',videoPath],manifest.width,manifest.height),
      decoded(['-i',path.join(path.dirname(videoPath),sample.file)],manifest.width,manifest.height),
    ]);
    let delta=0,count=0;for(let i=0;i<actual.length;i+=13){delta+=Math.abs(actual[i]-expected[i]);count++}
    const mean=delta/count;assert.ok(mean<12,`Decoded frame at ${sample.time}s differs from source PNG: ${mean.toFixed(2)}`);
    const png=new PNG({width:manifest.width,height:manifest.height});
    for(let pixel=0;pixel<manifest.width*manifest.height;pixel++){png.data[pixel*4]=actual[pixel*3];png.data[pixel*4+1]=actual[pixel*3+1];png.data[pixel*4+2]=actual[pixel*3+2];png.data[pixel*4+3]=255}
    const decodedFile=path.basename(videoPath,'.mp4')+`-decoded-${sample.time}s.png`;
    await fs.writeFile(path.join(path.dirname(videoPath),decodedFile),PNG.sync.write(png));
    errors.push({time:sample.time,file:decodedFile,meanChannelError:Number(mean.toFixed(3))});
  }
  const report={file:path.basename(videoPath),passed:true,width:video.width,height:video.height,fps:manifest.fps,frames:Number(video.nb_frames),duration:Number(probe.format.duration),codec:video.codec_name,pixelFormat:video.pix_fmt,audio:audio?.codec_name||'none',bytes:bytes.length,faststart:true,decodedFrames:errors};
  if(manifest.preset==='x-square'&&bytes.length>=30_000_000)throw new Error('X export exceeded the chosen under-30MB target. Reduce bitrate or duration.');
  await fs.writeFile(videoPath.replace(/\.mp4$/,'.verification.json'),JSON.stringify(report,null,2)+'\n');
  return report;
}
async function main(){
  const args=process.argv.slice(2);let files;
  if(args.length===1&&args[0]==='--all')files=(await fs.readdir(path.join(PACKAGE_ROOT,'exports'))).filter(f=>f.endsWith('.mp4')&&!f.includes('.partial.')).map(f=>path.join(PACKAGE_ROOT,'exports',f));
  else if(args.length===1&&!args[0].startsWith('--')&&args[0].endsWith('.mp4'))files=[path.resolve(args[0])];
  else throw new Error('Usage: npm run verify -- --all OR npm run verify -- exports/index-x-square.mp4');
  if(!files.length)throw new Error('No exported MP4s found.');
  for(const file of files){const result=await verifyFile(file);console.log(`PASS ${result.file}: ${result.width}×${result.height}, ${result.fps}fps, ${result.duration}s, ${result.codec}/${result.pixelFormat}, ${result.audio}, ${(result.bytes/1e6).toFixed(2)}MB; decoded frames match.`)}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{console.error(error.stack||error);process.exitCode=1});
