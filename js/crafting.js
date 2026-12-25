// Crafting station and recipe availability rules.
export const STATION_TYPES=Object.freeze(['hand','crafting_table','furnace']);
export function recipeAvailable(recipe,station='hand'){
 if(!recipe||typeof recipe!=='object')return false;
 const required=recipe.station||'hand';
 const rank={hand:0,crafting_table:1,furnace:2};
 return Object.hasOwn(rank,station)&&Object.hasOwn(rank,required)&&rank[station]>=rank[required];
}
export function recipesForStation(recipes,station='hand'){
 if(!Array.isArray(recipes)||!STATION_TYPES.includes(station))return [];
 return recipes.filter(r=>recipeAvailable(r,station));
}
export function validateRecipeBook(recipes){
 if(!Array.isArray(recipes))return {valid:false,errors:['Recipe book must be an array']};
 const errors=[],ids=new Set();
 for(let i=0;i<recipes.length;i++){
  const r=recipes[i];if(!r||typeof r.id!=='string'||!r.id){errors.push('Recipe '+i+' has no id');continue;}
  if(ids.has(r.id))errors.push('Duplicate recipe '+r.id);ids.add(r.id);
  if(!r.input||!r.output||typeof r.input!=='object'||typeof r.output!=='object')errors.push('Invalid recipe '+r.id);
  if(r.station&&!STATION_TYPES.includes(r.station))errors.push('Unknown station '+r.station);
 }
 return {valid:errors.length===0,errors};
}
