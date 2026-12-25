import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK_CATALOG,getBlockDefinition,getBreakDuration} from '../js/block-catalog.js';
import {terrainColumn,caveAt,oreAt} from '../js/worldgen.js';
import {Inventory,RECIPES} from '../js/inventory.js';
import {Creature} from '../js/entities.js';
import {chunkCoordinate,chunkKey,withinRenderDistance} from '../js/chunks.js';

test('block catalogue exposes 234 unique block ids',()=>{
 assert.equal(BLOCK_CATALOG.length,234);
 assert.equal(new Set(BLOCK_CATALOG.map(x=>x.name)).size,234);
 assert.ok(getBlockDefinition('stone'));
 assert.ok(getBreakDuration('stone')>getBreakDuration('grass'));
});
test('world generation is deterministic and returns supported biome',()=>{
 const a=terrainColumn(12,-8,77),b=terrainColumn(12,-8,77);
 assert.deepEqual(a,b);
 assert.ok(['snow','desert','savanna','forest','plains'].includes(a.biome));
 assert.equal(typeof caveAt(3,-10,8,7),'boolean');
 assert.ok(oreAt(1,-20,1,7)===null||typeof oreAt(1,-20,1,7)==='string');
});
test('inventory crafting consumes ingredients and produces output',()=>{
 const inv=new Inventory();inv.add('wood',1);
 const recipe=RECIPES.find(x=>x.id==='planks');
 assert.ok(inv.craft(recipe));
 assert.equal(inv.count('wood'),0);
 assert.equal(inv.count('planks'),4);
});
test('creature chases player and takes damage',()=>{
 const mob=new Creature({id:1,kind:'test',x:0,y:0,z:0,health:2,speed:1,hostile:true});
 mob.update(.2,{x:10,y:0,z:0});
 assert.ok(mob.x>0);
 assert.equal(mob.damage(2),true);
});

test('inventory enforces stack and slot capacity without consuming failed recipes',()=>{
 const inv=new Inventory(2,4);
 assert.equal(inv.add('wood',6),4);
 assert.equal(inv.add('stone',2),2);
 assert.equal(inv.add('dirt',1),0);
 const recipe={input:{wood:2},output:{planks:4}};
 assert.equal(inv.craft(recipe),false);
 assert.equal(inv.count('wood'),4);
 assert.equal(inv.count('planks'),0);
});

test('chunk coordinates use stable 16-block boundaries including negatives',()=>{
 assert.equal(chunkCoordinate(0),0);
 assert.equal(chunkCoordinate(15.99),0);
 assert.equal(chunkCoordinate(16),1);
 assert.equal(chunkCoordinate(-0.1),-1);
 assert.equal(chunkCoordinate(-16),-1);
 assert.equal(chunkKey(-1,16),'-1,1');
});
test('render distance uses a circular radius and rejects invalid values',()=>{
 assert.equal(withinRenderDistance(3,4,0,0,5),true);
 assert.equal(withinRenderDistance(4,4,0,0,5),false);
 assert.equal(withinRenderDistance(0,0,0,0,-1),false);
});

test('inventory restore sanitizes invalid and oversized saved stacks',()=>{
 const inv=new Inventory(3,8);
 inv.restore([['wood',99],['stone',0],['dirt',2],['bad',-1],['iron',3]]);
 assert.equal(inv.count('wood'),8);
 assert.equal(inv.count('dirt'),2);
 assert.equal(inv.count('stone'),0);
 assert.equal(inv.count('bad'),0);
 assert.equal(inv.count('iron'),3);
});
test('creature damage rejects invalid hits and cannot damage a dead creature',()=>{
 const mob=new Creature({id:3,kind:'test',x:0,y:0,z:0,health:5});
 assert.equal(mob.damage(-3),false);
 assert.equal(mob.damage(Number.NaN),false);
 assert.equal(mob.damage(5),true);
 assert.equal(mob.damage(1),false);
 assert.equal(mob.health,0);
});
test('passive creature returns toward its home after wandering away',()=>{
 const mob=new Creature({id:4,kind:'animal',x:0,y:0,z:0,speed:2,hostile:false});
 mob.x=8;
 const before=mob.x;
 mob.update(.1,{x:100,y:0,z:100});
 assert.ok(mob.x<before);
});
