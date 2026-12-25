// Deterministic BLOCKVERSE terrain generation. All functions are seed-stable.
const fract=n=>n-Math.floor(n);
export function hash2D(x,z,seed=1337){return fract(Math.sin(x*127.1+z*311.7+seed*74.7)*43758.5453123);}
function smooth(t){return t*t*(3-2*t);}
function valueNoise(x,z,scale,seed){
 const gx=x/scale,gz=z/scale,ix=Math.floor(gx),iz=Math.floor(gz),fx=smooth(gx-ix),fz=smooth(gz-iz);
 const a=hash2D(ix,iz,seed),b=hash2D(ix+1,iz,seed),c=hash2D(ix,iz+1,seed),d=hash2D(ix+1,iz+1,seed);
 return (a+(b-a)*fx)*(1-fz)+(c+(d-c)*fx)*fz;
}
export function terrainColumn(x,z,seed=1337){
 const broad=valueNoise(x,z,38,seed),detail=valueNoise(x,z,11,seed+1),ridge=1-Math.abs(valueNoise(x,z,23,seed+2)*2-1);
 // Keep neighboring columns close in height to avoid abrupt cliffs and exposed checkerboard layers.
 const height=Math.floor(4+broad*3+detail*.8+ridge*.7);
 const climate=valueNoise(x+800,z-300,90,seed+3),moisture=valueNoise(x-200,z+900,75,seed+4);
 const biome=climate<.28?'snow':climate>.72?(moisture<.4?'desert':'savanna'):moisture>.62?'forest':'plains';
 return {height,biome,temperature:climate,moisture};
}
export function surfaceBlock(biome){
 return ({snow:'snow',desert:'sand',savanna:'grass',forest:'grass',plains:'grass'})[biome]||'grass';
}
export function treeAt(x,z,biome,seed=1337){
 if(biome!=='forest'&&biome!=='savanna')return false;
 return hash2D(x,z,seed+501)>.982;
}
export function caveAt(x,y,z,seed=1337){
 if(y>18||y< -24)return false;
 const a=valueNoise(x+seed,y*1.7+z,9,seed+21),b=valueNoise(x-z,y*1.3+z,6,seed+22);
 return a>.68&&b>.48;
}
export function oreAt(x,y,z,seed=1337){
 const n=hash2D(x*3+y*7,z*5+y*11,seed+90);
 if(y< -12&&n>.965)return 'diamond_ore';
 if(y< -3&&n>.94)return 'gold_ore';
 if(y<10&&n>.91)return 'iron_ore';
 if(y<24&&n>.88)return 'coal_ore';
 return null;
}
export function chunkHeightRange(columns){
 if(!Array.isArray(columns)||columns.length===0)return null;
 let min=Infinity,max=-Infinity;
 for(const column of columns){if(!column||!Number.isFinite(column.height))continue;min=Math.min(min,column.height);max=Math.max(max,column.height);}
 return min===Infinity?null:{min,max};
}
