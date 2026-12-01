import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {chromium} from 'playwright';
import {openAd,serveLocalFile,PACKAGE_ROOT} from '../scripts/local-page.mjs';
import {PRESET_NAMES} from '../scripts/presets.mjs';
import {equivalentPixels,comparePixels} from '../scripts/pixels.mjs';
test('all three authored layouts preserve copy and seek deterministically',async()=>{
  const browser=await chromium.launch({headless:true});const layouts=[];
  try{for(const preset of PRESET_NAMES){
    const ad=await openAd(path.join(PACKAGE_ROOT,'examples/index.html'),preset,{browser});
    try{
      assert.equal(ad.duration,12);
      const first=await ad.render(2);await ad.render(11);const repeated=await ad.render(2);
      assert.ok(equivalentPixels(first,repeated),`${preset}: ${JSON.stringify(comparePixels(first,repeated))}`);
      assert.ok(!equivalentPixels(first,await ad.render(8)),`${preset} must show actual visual progress`);
      const layout=await ad.page.evaluate(()=>{
        const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
        return{copy:document.querySelector('h1').textContent.replace(/\s+/g,' ').trim(),benefit:document.querySelector('.copy p').textContent,keys:[...document.querySelectorAll('[data-key]')].map(rect),workspace:rect(document.querySelector('.workspace')),comparison:getComputedStyle(document.querySelector('.comparison')).display,overflow:document.documentElement.scrollWidth>innerWidth};
      });
      assert.equal(layout.copy,'Compare two edits.');assert.equal(layout.benefit,'Keep the one you like.');assert.equal(layout.overflow,false);
      for(const rect of layout.keys){assert.ok(rect.x>=0&&rect.y>=0&&rect.right<=ad.spec.width&&rect.bottom<=ad.spec.height,'Key copy must fit stage');if(preset==='meta-vertical')assert.ok(rect.x>=65&&rect.right<=1015&&rect.y>=269&&rect.bottom<=1248,'Vertical key copy must fit documented safe guide')}
      layouts.push(layout);
      await assert.rejects(()=>ad.render(-1));await assert.rejects(()=>ad.render(13));
    }finally{await ad.close()}
  }}finally{await browser.close()}
  assert.equal(layouts[0].comparison,'none');assert.equal(layouts[1].comparison,'block');assert.notEqual(layouts[1].workspace.h,layouts[2].workspace.h);
});
test('?t= holds the chosen frame without starting playback',async()=>{
  const server=await serveLocalFile(path.join(PACKAGE_ROOT,'examples/index.html'));const browser=await chromium.launch();
  try{const page=await browser.newPage({viewport:{width:1080,height:1920}});await page.goto(server.url+'?preset=meta-vertical&t=6');await page.waitForFunction(()=>document.querySelector('#stage').dataset.time==='6.000');await page.waitForTimeout(180);assert.equal(await page.locator('#stage').getAttribute('data-time'),'6.000');assert.equal(await page.locator('#stage').getAttribute('data-preset'),'meta-vertical');}finally{await browser.close();await server.close()}
});
test('remote resource requests are blocked and reported',async()=>{
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'cinematic-remote-test-'));
  try{const html=path.join(root,'index.html');await fs.writeFile(html,'<img src="https://example.invalid/remote.png"><script>window.CinematicAd={duration:1,render(){}}</script>');await assert.rejects(()=>openAd(html,'x-square'),/Remote network is blocked/);}finally{await fs.rm(root,{recursive:true,force:true})}
});
test('local server does not serve symlink targets outside its directory',async()=>{
  const outer=await fs.mkdtemp(path.join(os.tmpdir(),'cinematic-path-test-')),root=path.join(outer,'ad');await fs.mkdir(root);
  await fs.writeFile(path.join(root,'index.html'),'demo');await fs.writeFile(path.join(outer,'private.txt'),'not served');await fs.symlink(path.join(outer,'private.txt'),path.join(root,'escape.txt'));
  const server=await serveLocalFile(path.join(root,'index.html'));
  try{assert.equal((await fetch(server.origin+'/escape.txt')).status,404);assert.equal((await fetch(server.url)).status,200)}finally{await server.close();await fs.rm(outer,{recursive:true,force:true})}
});
