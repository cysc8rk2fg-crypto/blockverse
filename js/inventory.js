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
export class Inventory {
 constructor(size=36,maxStack=64){this.size=size;this.maxStack=maxStack;this.items=new Map();}
 count(id){return this.items.get(id)||0;}
 canAdd(id,count=1){if(!id||!Number.isInteger(count)||count<=0)return false;const existing=this.count(id);if(existing+count<=this.maxStack)return true;return existing===0&&this.items.size<this.size&&count<=this.maxStack;}
 add(id,count=1){if(!id||!Number.isInteger(count)||count<=0)return 0;const existing=this.count(id);if(existing===0&&this.items.size>=this.size)return 0;const accepted=Math.min(count,this.maxStack-existing);if(accepted<=0)return 0;this.items.set(id,existing+accepted);return accepted;}
 remove(id,count=1){const have=this.count(id);if(!Number.isInteger(count)||count<=0||have<count)return false;const left=have-count;if(left)this.items.set(id,left);else this.items.delete(id);return true;}
 canCraft(recipe){if(!Object.entries(recipe.input).every(([id,n])=>this.count(id)>=n))return false;return Object.entries(recipe.output).every(([id,n])=>this.canAdd(id,n));}
 craft(recipe){if(!this.canCraft(recipe))return false;for(const [id,n] of Object.entries(recipe.input))this.remove(id,n);for(const [id,n] of Object.entries(recipe.output))this.add(id,n);return true;}
 serialize(){return [...this.items.entries()];}
 restore(entries){this.items.clear();for(const [id,n] of entries||[])if(typeof id==='string'&&Number.isInteger(n)&&n>0&&this.items.size<this.size)this.items.set(id,Math.min(n,this.maxStack));}
}
export const ITEM_LABELS=Object.freeze({grass:'Трава',dirt:'Земля',stone:'Камень',wood:'Древесина',leaves:'Листва',planks:'Доски',stick:'Палка',coal:'Уголь',cobblestone:'Булыжник',torch:'Факел',furnace:'Печь',chest:'Сундук',crafting_table:'Верстак',wooden_pickaxe:'Деревянная кирка',stone_pickaxe:'Каменная кирка',wooden_sword:'Деревянный меч',wheat:'Пшеница',bread:'Хлеб',sand:'Песок',iron_ore:'Железная руда',gold_ore:'Золотая руда',diamond_ore:'Алмазная руда'});
