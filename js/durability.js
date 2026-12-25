// Tool durability rules with explicit breakage result.
export const TOOL_DURABILITY=Object.freeze({wooden_pickaxe:60,stone_pickaxe:132,iron_pickaxe:251,diamond_pickaxe:1562,wooden_sword:60,stone_sword:132});
export class DurabilityState {
 constructor(){this.items=new Map();}
 create(id,max=TOOL_DURABILITY[id]){
  if(typeof id!=='string'||!id||!Number.isSafeInteger(max)||max<1)throw new TypeError('Invalid durable item');
  const state={id,max,current:max};this.items.set(id,state);return {...state};
 }
 get(id){const s=this.items.get(id);return s?{...s}:null;}
 use(id,amount=1){
  const s=this.items.get(id);if(!s||!Number.isSafeInteger(amount)||amount<1)return {ok:false,broken:false,remaining:s?.current??0};
  s.current=Math.max(0,s.current-amount);const broken=s.current===0;if(broken)this.items.delete(id);
  return {ok:true,broken,remaining:s.current};
 }
 repair(id,amount){
  const s=this.items.get(id);if(!s||!Number.isSafeInteger(amount)||amount<1)return false;
  s.current=Math.min(s.max,s.current+amount);return true;
 }
 serialize(){return [...this.items.values()].map(s=>({...s}));}
 restore(entries){
  this.items.clear();if(!Array.isArray(entries))return;
  for(const s of entries){if(!s||typeof s.id!=='string'||!Number.isSafeInteger(s.max)||!Number.isSafeInteger(s.current)||s.max<1||s.current<1||s.current>s.max||this.items.has(s.id))continue;this.items.set(s.id,{id:s.id,max:s.max,current:s.current});}
 }
}
