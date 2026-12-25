// Original BLOCKVERSE block drops. Seeded rolls keep loot reproducible in tests.
export function getBlockDrops(type,seed=0){
 const fixed={
  stone:[['cobblestone',1]],grass:[['dirt',1]],dirt:[['dirt',1]],wood:[['wood',1]],
  sand:[['sand',1]],coal_ore:[['coal',1]],iron_ore:[['raw_iron',1]],
  gold_ore:[['raw_gold',1]],diamond_ore:[['diamond',1]]
 };
 if(fixed[type])return fixed[type].map(([id,count])=>({id,count}));
 if(type==='leaves'){
  const roll=Math.abs(Math.sin((Number(seed)||0)*12.9898+78.233)*43758.5453)%1;
  return roll<.12?[{id:'sapling',count:1}]:[];
 }
 return [{id:type,count:1}];
}
export function collectDrops(inventory,drops){
 if(!inventory||!Array.isArray(drops))return false;
 const totals=new Map();
 for(const drop of drops){
  if(!drop||typeof drop.id!=='string'||!Number.isSafeInteger(drop.count)||drop.count<1)return false;
  totals.set(drop.id,(totals.get(drop.id)||0)+drop.count);
 }
 const projected=new Map(inventory.items);
 for(const [id,count] of totals){
  const next=(projected.get(id)||0)+count;
  if(next>inventory.maxStack||(!projected.has(id)&&projected.size>=inventory.size))return false;
  projected.set(id,next);
 }
 for(const [id,count] of totals)inventory.add(id,count);
 return true;
}
