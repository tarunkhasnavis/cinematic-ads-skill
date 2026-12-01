import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {exportPreset} from '../scripts/export.mjs';
import {verifyFile} from '../scripts/verify.mjs';
test('portable encoder produces decodable H.264 with optional silent AAC',async()=>{
  const temp=await fs.mkdtemp(path.join(os.tmpdir(),'cinematic-encode-test-'));
  try{
    const html=path.join(temp,'fixture.html'),out=path.join(temp,'exports');
    await fs.writeFile(html,`<!doctype html><style>body{margin:0;background:#f5f2e9}h1{font:80px Georgia;margin:80px}i{display:block;position:absolute;top:300px;width:240px;height:240px;border-radius:50%;background:#243c36}</style><h1>Export smoke test</h1><i></i><script>window.CinematicAd={duration:1,render(t){document.querySelector('i').style.left=(80+t*500)+'px'}}</script>`);
    const manifest=await exportPreset(html,'x-square',out,{silentAudio:true});
    assert.equal(manifest.audio,'silent-aac');
    const report=await verifyFile(path.join(out,manifest.video));
    assert.equal(report.frames,30);assert.equal(report.audio,'aac');assert.equal(report.codec,'h264');assert.equal(report.faststart,true);
  }finally{await fs.rm(temp,{recursive:true,force:true})}
});
