import { PNG } from 'pngjs';
export function comparePixels(first,second){
  const a=PNG.sync.read(first),b=PNG.sync.read(second);
  if(a.width!==b.width||a.height!==b.height)throw new Error('Frame dimensions differ.');
  let delta=0,max=0,changed=0;
  for(let i=0;i<a.data.length;i++){const d=Math.abs(a.data[i]-b.data[i]);delta+=d;max=Math.max(max,d);if(d)changed++}
  return{mean:delta/a.data.length,max,changed,changedFraction:changed/a.data.length,width:a.width,height:a.height};
}
export const SEEK_TOLERANCE=Object.freeze({maxChannelDelta:2,maxChangedChannelFraction:.001});
export function equivalentPixels(first,second){const difference=comparePixels(first,second);return difference.changedFraction<=SEEK_TOLERANCE.maxChangedChannelFraction&&difference.max<=SEEK_TOLERANCE.maxChannelDelta}
