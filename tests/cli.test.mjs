import test from 'node:test';
import assert from 'node:assert/strict';
import {parseExportArgs,PRESETS} from '../scripts/presets.mjs';
import {PNG} from 'pngjs';
import {equivalentPixels} from '../scripts/pixels.mjs';
test('CLI accepts local HTML and explicit delivery options',()=>{
  assert.deepEqual(parseExportArgs(['--html','my ad.html','--preset','all','--silent-audio','--out','output']),{html:'my ad.html',preset:'all',out:'output',silentAudio:true,stillsOnly:false});
  assert.equal(PRESETS['meta-feed'].height,1350);assert.equal(PRESETS['meta-vertical'].height,1920);
});
test('CLI rejects remote HTML, malformed options and unknown presets',()=>{
  for(const args of [['--html','https://example.com/ad.html'],['--html','file:///tmp/ad.html'],['--html'],['--out','--preset','all'],['--preset','square'],['--html','data.json'],['--bad']])assert.throws(()=>parseExportArgs(args));
});
test('seek tolerance allows isolated antialias noise but rejects motion differences',()=>{
  const a=new PNG({width:100,height:100});a.data.fill(255);const b=PNG.sync.read(PNG.sync.write(a));
  b.data[0]-=2;assert.ok(equivalentPixels(PNG.sync.write(a),PNG.sync.write(b)));
  b.data[0]-=1;assert.ok(!equivalentPixels(PNG.sync.write(a),PNG.sync.write(b)));
  b.data.set(a.data);for(let i=0;i<100;i++)b.data[i]-=1;assert.ok(!equivalentPixels(PNG.sync.write(a),PNG.sync.write(b)));
});
