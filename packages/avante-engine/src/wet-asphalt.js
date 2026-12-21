import {slotValue} from "./room-session.js";

// Original periodic mask. Three's standard material samples green, so RG8
// keeps the existing shader and needs only two bytes per texel.
export function asphaltMask(seed){
  const size=128, data=new Uint8Array(size*size*2);
  function field(name,w,h){
    const key=slotValue(seed,"asphalt",name)*4294967296;
    return Float32Array.from({length:w*h},(_,i)=>{
      const cell=key^Math.imul(i,0x9e3779b1);
      const n=Math.imul(cell^(cell>>>16),0x7feb352d);
      return ((n^(n>>>15))>>>0)/4294967296;
    });
  }
  const film=field("film",8,16), ripple=field("ripple",16,size), grit=field("grit",size,size);
  const mix=(a,b,t)=>a+(b-a)*t;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    // Broad wet patches interrupt short cross-lane ripples. Wrap every
    // lattice neighbour so filtering across the tile edge stays continuous.
    const u=x>>4,v=y>>3;
    const row=j=>mix(film[j*8+u],film[j*8+(u+1)%8],(x%16)/16);
    const patch=mix(row(v),row((v+1)%16),(y%8)/8);
    const k=x>>3,i=y*size+x;
    const wave=mix(ripple[y*16+k],ripple[y*16+(k+1)%16],(x%8)/8);
    const level=147+108*(patch-.5)+164*(wave-.5)+58*(grit[i]-.5);
    data[i*2+1]=Math.max(59,Math.min(232,Math.round(level)));
  }
  return {data,size};
}
