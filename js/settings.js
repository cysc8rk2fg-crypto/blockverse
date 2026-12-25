// Validated BLOCKVERSE preferences with safe defaults.
export const DEFAULT_SETTINGS=Object.freeze({sensitivity:1,renderDistance:4,musicVolume:.35,sfxVolume:.7,showCoordinates:false,invertY:false,showFps:false});
const ranges={sensitivity:[.2,3],renderDistance:[2,8],musicVolume:[0,1],sfxVolume:[0,1]};
export function validateSettings(input={}){
 const out={...DEFAULT_SETTINGS};if(!input||typeof input!=='object'||Array.isArray(input))return out;
 for(const [key,[min,max]] of Object.entries(ranges)){const n=input[key];if(Number.isFinite(n))out[key]=Math.max(min,Math.min(max,n));}
 for(const key of ['showCoordinates','invertY','showFps'])if(typeof input[key]==='boolean')out[key]=input[key];
 return out;
}
export function serializeSettings(input){return JSON.stringify({version:1,settings:validateSettings(input)});}
export function parseSettings(raw){
 try{const data=typeof raw==='string'?JSON.parse(raw):raw;if(!data||data.version!==1)return {...DEFAULT_SETTINGS};return validateSettings(data.settings);}
 catch{return {...DEFAULT_SETTINGS};}
}
