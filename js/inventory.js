// BLOCKVERSE inventory and crafting rules; independent original implementation.
export const RECIPES = Object.freeze([
 {id:'planks',name:'Доски',input:{wood:1},output:{planks:4}},
 {id:'sticks',name:'Палки',input:{planks:2},output:{stick:4}},
 {id:'crafting_table',name:'Верстак',input:{planks:4},output:{crafting_table:1}},
 {id:'torch',name:'Факелы',input:{coal:1,stick:1},output:{torch:4}},
 {id:'furnace',name:'Печь',input:{cobblestone:8},output:{furnace:1}},
 {id:'chest',name:'Сундук',input:{planks:8},output:{chest:1}},
 {id:'wooden_pickaxe',name:'Деревянная кирка',input:{planks:3,stick:2},output:{wooden_pickaxe:1}},
 {id:'stone_pickaxe',name:'Каменная кирка',input:{cobblestone:3,stick:2},output:{stone_pickaxe:1}},
 {id:'wooden_sword',name:'Деревянный меч',input:{planks:2,stick:1},output:{wooden_sword:1}},
 {id:'bread',name:'Хлеб',input:{wheat:3},output:{bread:1}}
]);
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=80;
const validCount=n=>Number.isSafeInteger(n)&&n>0;
function validRecipe(recipe){
 if(!recipe||typeof recipe!=='object'||!recipe.input||!recipe.output)return false;
 for(const side of [recipe.input,recipe.output]){
  if(typeof side!=='object'||Array.isArray(side)||Object.keys(side).length===0)return false;
  for(const [id,n] of Object.entries(side))if(!validId(id)||!validCount(n))return false;
 }
 return true;
}
export class Inventory {
 constructor(size=36,maxStack=64){
  if(!Number.isSafeInteger(size)||size<1||!Number.isSafeInteger(maxStack)||maxStack<1)throw new RangeError('Invalid inventory dimensions');
  this.size=size;this.maxStack=maxStack;this.items=new Map();
 }
 count(id){return this.items.get(id)||0;}
 has(id,count=1){return validCount(count)&&this.count(id)>=count;}
 get usedSlots(){return this.items.size;}
 get freeSlots(){return Math.max(0,this.size-this.items.size);}
 canAdd(id,count=1){
  if(!validId(id)||!validCount(count))return false;
  const existing=this.count(id);
  return existing>0?existing+count<=this.maxStack:this.items.size<this.size&&count<=this.maxStack;
 }
 add(id,count=1){
  if(!validId(id)||!validCount(count))return 0;
  const existing=this.count(id);
  if(existing===0&&this.items.size>=this.size)return 0;
  const accepted=Math.min(count,this.maxStack-existing);
  if(accepted<=0)return 0;
  this.items.set(id,existing+accepted);
  return accepted;
 }
 remove(id,count=1){
  if(!validId(id)||!validCount(count))return false;
  const have=this.count(id);if(have<count)return false;
  const left=have-count;if(left)this.items.set(id,left);else this.items.delete(id);
  return true;
 }
 canCraft(recipe){
  if(!validRecipe(recipe))return false;
  for(const [id,n] of Object.entries(recipe.input))if(!this.has(id,n))return false;
  const projected=new Map(this.items);
  for(const [id,n] of Object.entries(recipe.input)){
   const left=(projected.get(id)||0)-n;
   if(left>0)projected.set(id,left);else projected.delete(id);
  }
  for(const [id,n] of Object.entries(recipe.output)){
   const next=(projected.get(id)||0)+n;
   if(next>this.maxStack)return false;
   if(!projected.has(id)&&projected.size>=this.size)return false;
   projected.set(id,next);
  }
  return true;
 }
 craft(recipe){
  if(!this.canCraft(recipe))return false;
  for(const [id,n] of Object.entries(recipe.input))this.remove(id,n);
  for(const [id,n] of Object.entries(recipe.output))this.add(id,n);
  return true;
 }
 clear(){this.items.clear();}
 serialize(){return [...this.items.entries()].map(([id,count])=>[id,count]);}
 restore(entries){
  this.clear();
  if(!Array.isArray(entries))return;
  for(const pair of entries){
   if(!Array.isArray(pair)||pair.length!==2)continue;
   const [id,n]=pair;
   if(!validId(id)||!validCount(n)||this.items.has(id)||this.items.size>=this.size)continue;
   this.items.set(id,Math.min(n,this.maxStack));
  }
 }
}
export const ITEM_LABELS=Object.freeze({grass:'Трава',dirt:'Земля',stone:'Камень',wood:'Древесина',leaves:'Листва',planks:'Доски',stick:'Палка',coal:'Уголь',cobblestone:'Булыжник',torch:'Факел',furnace:'Печь',chest:'Сундук',crafting_table:'Верстак',wooden_pickaxe:'Деревянная кирка',stone_pickaxe:'Каменная кирка',wooden_sword:'Деревянный меч',wheat:'Пшеница',bread:'Хлеб',sand:'Песок',iron_ore:'Железная руда',gold_ore:'Золотая руда',diamond_ore:'Алмазная руда',raw_iron:'Необработанное железо',raw_gold:'Необработанное золото',diamond:'Алмаз',sapling:'Саженец',rotten_flesh:'Гнилая плоть',leather:'Кожа'});
