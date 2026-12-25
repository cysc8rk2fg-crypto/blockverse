// Deterministic BLOCKVERSE terrain generation. Original implementation.
const fract = n => n - Math.floor(n);
function hash(x,z,seed=1337) {
  return fract(Math.sin(x*127.1+z*311.7+seed*74.7)*43758.5453123);
}
function smooth(t){return t*t*(3-2*t);}
function valueNoise(x,z,scale,seed){
  const gx=x/scale,gz=z/scale,ix=Math.floor(gx),iz=Math.floor(gz);
  const fx=smooth(gx-ix),fz=smooth(gz-iz);
  const a=hash(ix,iz,seed),b=hash(ix+1,iz,seed),c=hash(ix,iz+1,seed),d=hash(ix+1,iz+1,seed);
  return (a+(b-a)*fx)*(1-fz)+(c+(d-c)*fx)*fz;
}
export function terrainColumn(x,z,seed=1337){
  const broad=valueNoise(x,z,38,seed);
  const detail=valueNoise(x,z,11,seed+1);
  const ridge=1-Math.abs(valueNoise(x,z,23,seed+2)*2-1);
  const height=Math.floor(3+broad*7+detail*2+ridge*2);
  const climate=valueNoise(x+800,z-300,90,seed+3);
  const moisture=valueNoise(x-200,z+900,75,seed+4);
  const biome=climate<.28?'snow':climate>.72?(moisture<.4?'desert':'savanna'):moisture>.62?'forest':'plains';
  return {height,biome,temperature:climate,moisture};
}
export function caveAt(x,y,z,seed=1337){
  if(y>18||y< -24)return false;
  const a=valueNoise(x+seed,y*1.7+z,9,seed+21);
  const b=valueNoise(x-z,y*1.3+z,6,seed+22);
  return a>.68&&b>.48;
}
export function oreAt(x,y,z,seed=1337){
  const n=hash(x*3+y*7,z*5+y*11,seed+90);
  if(y< -12&&n>.965)return 'diamond_ore';
  if(y< -3&&n>.94)return 'gold_ore';
  if(y< 10&&n>.91)return 'iron_ore';
  if(y< 24&&n>.88)return 'coal_ore';
  return null;
}
