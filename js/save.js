// Versioned, defensive local world save format for BLOCKVERSE.
export const SAVE_VERSION=2;
const finite=n=>typeof n==='number'&&Number.isFinite(n);
export function createSaveSnapshot(state){
 if(!state||!state.player||!Array.isArray(state.inventory))throw new TypeError('Invalid save state');
 const p=state.player;
 if(![p.x,p.y,p.z,p.yaw,p.pitch??0].every(finite))throw new TypeError('Invalid player position');
 return {
  version:SAVE_VERSION,
  inventory:state.inventory,
  player:{x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:p.pitch??0},
  mode:state.mode==='survival'?'survival':'creative',
  health:Math.max(0,Math.min(20,Number(state.health)||0)),
  hunger:Math.max(0,Math.min(20,Number(state.hunger)||0)),
  removed:Array.isArray(state.removed)?state.removed.filter(x=>typeof x==='string'&&x.length<=80).slice(0,100000):[],
  placed:Array.isArray(state.placed)?state.placed.filter(b=>b&&[b.x,b.y,b.z].every(finite)&&typeof b.type==='string'&&b.type.length<=80).slice(0,100000):[],
  savedAt:finite(state.savedAt)?state.savedAt:Date.now()
 };
}
export function parseSaveSnapshot(raw){
 let data;
 try{data=typeof raw==='string'?JSON.parse(raw):raw;}catch{return null;}
 if(!data||typeof data!=='object'||![1,SAVE_VERSION].includes(data.version))return null;
 const p=data.player;
 if(!p||![p.x,p.y,p.z,p.yaw].every(finite))return null;
 if(!Array.isArray(data.inventory)||data.inventory.length>36)return null;
 if(data.removed!==undefined&&!Array.isArray(data.removed))return null;
 if(data.placed!==undefined&&!Array.isArray(data.placed))return null;
 return {
  ...data,
  player:{x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:finite(p.pitch)?p.pitch:0},
  mode:data.mode==='survival'?'survival':'creative',
  health:finite(data.health)?Math.max(0,Math.min(20,data.health)):20,
  hunger:finite(data.hunger)?Math.max(0,Math.min(20,data.hunger)):20,
  removed:(data.removed||[]).filter(x=>typeof x==='string').slice(0,100000),
  placed:(data.placed||[]).filter(b=>b&&[b.x,b.y,b.z].every(finite)&&typeof b.type==='string').slice(0,100000)
 };
}
