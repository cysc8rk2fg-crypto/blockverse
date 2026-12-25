import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK_CATALOG,getBlockDefinition,getBreakDuration} from '../js/block-catalog.js';
import {terrainColumn,caveAt,oreAt} from '../js/worldgen.js';
import {Inventory,RECIPES} from '../js/inventory.js';
import {Creature} from '../js/entities.js';
import {chunkCoordinate,chunkKey,withinRenderDistance} from '../js/chunks.js';
import {hash2D,surfaceBlock,treeAt,chunkHeightRange} from '../js/worldgen.js';
import {createSaveSnapshot,parseSaveSnapshot,SAVE_VERSION} from '../js/save.js';
import {getBlockDrops,collectDrops} from '../js/drops.js';
import {buildChunkMesh,buildGreedyChunkMesh,chunkMeshStats} from '../js/mesh-builder.js';
import {ChunkIndex,ChunkBuildQueue} from '../js/chunk-index.js';
import {DAY_LENGTH,sampleDayNight,weatherForDay,advanceWeather} from '../js/environment.js';
import {SpatialHash3D} from '../js/spatial-hash.js';
import {InputState} from '../js/input-state.js';
import {DEFAULT_SETTINGS,validateSettings,serializeSettings,parseSettings} from '../js/settings.js';
import {AudioBus} from '../js/audio-bus.js';
import {TOOL_DURABILITY,DurabilityState} from '../js/durability.js';
import {recipesForStation,validateRecipeBook,recipeAvailable} from '../js/crafting.js';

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

test('inventory reports used and free slots accurately',()=>{
 const inv=new Inventory(3,10);assert.equal(inv.usedSlots,0);assert.equal(inv.freeSlots,3);
 inv.add('wood',2);inv.add('stone',1);assert.equal(inv.usedSlots,2);assert.equal(inv.freeSlots,1);
 inv.remove('wood',2);assert.equal(inv.usedSlots,1);
});
test('inventory rejects malformed item identifiers and counts',()=>{
 const inv=new Inventory();
 assert.equal(inv.add('',1),0);assert.equal(inv.add('wood',0),0);assert.equal(inv.add('wood',-1),0);
 assert.equal(inv.remove('wood',1),false);assert.equal(inv.count('wood'),0);
});
test('inventory crafting frees consumed slots before checking output capacity',()=>{
 const inv=new Inventory(2,64);inv.add('wood',1);inv.add('stone',64);
 const recipe={input:{wood:1},output:{planks:4}};
 assert.equal(inv.canCraft(recipe),true);assert.equal(inv.craft(recipe),true);
 assert.equal(inv.count('wood'),0);assert.equal(inv.count('planks'),4);
});
test('inventory refuses malformed recipe definitions',()=>{
 const inv=new Inventory();assert.equal(inv.canCraft(null),false);
 assert.equal(inv.canCraft({input:{wood:-1},output:{planks:2}}),false);
 assert.equal(inv.canCraft({input:{wood:1},output:{planks:0}}),false);
});
test('inventory restoration ignores duplicate and malformed entries',()=>{
 const inv=new Inventory(4,16);
 inv.restore([['wood',2],['wood',5],null,['stone',3,4],['sand',4]]);
 assert.equal(inv.count('wood'),2);assert.equal(inv.count('stone'),0);assert.equal(inv.count('sand'),4);
});
test('world generation hash and surface mapping are stable',()=>{
 assert.equal(hash2D(12,-5,9),hash2D(12,-5,9));
 assert.equal(surfaceBlock('snow'),'snow');assert.equal(surfaceBlock('desert'),'sand');
 assert.equal(surfaceBlock('forest'),'grass');assert.equal(surfaceBlock('unknown'),'grass');
});
test('tree placement is deterministic and limited to wooded biomes',()=>{
 assert.equal(treeAt(10,20,'desert',4),false);
 assert.equal(treeAt(10,20,'snow',4),false);
 assert.equal(treeAt(10,20,'forest',4),treeAt(10,20,'forest',4));
});
test('chunk height range handles empty and invalid columns',()=>{
 assert.equal(chunkHeightRange([]),null);
 assert.deepEqual(chunkHeightRange([{height:4},{height:9},{height:-2}]),{min:-2,max:9});
 assert.equal(chunkHeightRange([{height:NaN}]),null);
});
test('save snapshot validates player and clamps survival stats',()=>{
 const snap=createSaveSnapshot({inventory:[['wood',4]],player:{x:1,y:2,z:3,yaw:0},mode:'survival',health:99,hunger:-2});
 assert.equal(snap.version,SAVE_VERSION);assert.equal(snap.health,20);assert.equal(snap.hunger,0);
 assert.equal(parseSaveSnapshot(JSON.stringify(snap)).player.z,3);
});
test('save parser rejects malformed json and invalid world positions',()=>{
 assert.equal(parseSaveSnapshot('{broken'),null);
 assert.equal(parseSaveSnapshot({version:2,player:{x:NaN,y:0,z:0,yaw:0},inventory:[]}),null);
 assert.equal(parseSaveSnapshot({version:2,player:{x:0,y:0,z:0,yaw:0},inventory:new Array(37)}),null);
});
test('save parser sanitizes placed and removed block collections',()=>{
 const snap=parseSaveSnapshot({version:2,player:{x:0,y:1,z:0,yaw:0},inventory:[],removed:['1,2,3',4],placed:[{x:1,y:2,z:3,type:'stone'},{x:NaN,y:0,z:0,type:'bad'}]});
 assert.deepEqual(snap.removed,['1,2,3']);assert.equal(snap.placed.length,1);
});
test('hostile creature exposes chase and attack states',()=>{
 const mob=new Creature({id:9,kind:'hostile',x:0,y:0,z:0,hostile:true,speed:2});
 mob.update(.1,{x:5,y:0,z:0});assert.equal(mob.state,'chase');
 mob.x=4.5;mob.update(.1,{x:5,y:0,z:0});assert.equal(mob.state,'attack');
});
test('creature healing only affects living creatures with positive values',()=>{
 const mob=new Creature({id:2,kind:'test',x:0,y:0,z:0,health:5});
 assert.equal(mob.heal(-1),false);assert.equal(mob.heal(2),true);assert.equal(mob.health,7);
 mob.damage(99);assert.equal(mob.heal(1),false);
});

test('block drops distinguish stone and ore resources',()=>{
 assert.deepEqual(getBlockDrops('stone'),[{id:'cobblestone',count:1}]);
 assert.deepEqual(getBlockDrops('coal_ore'),[{id:'coal',count:1}]);
 assert.deepEqual(getBlockDrops('diamond_ore'),[{id:'diamond',count:1}]);
 assert.deepEqual(getBlockDrops('wood'),[{id:'wood',count:1}]);
});
test('leaf drops are deterministic for the same block seed',()=>{
 assert.deepEqual(getBlockDrops('leaves',123),getBlockDrops('leaves',123));
});
test('drop collection is atomic when inventory is full',()=>{
 const inv=new Inventory(1,4);inv.add('wood',4);
 assert.equal(collectDrops(inv,[{id:'coal',count:1}]),false);
 assert.equal(inv.count('wood'),4);assert.equal(inv.count('coal'),0);
});
test('drop collection merges resources into existing stacks',()=>{
 const inv=new Inventory(2,8);inv.add('coal',2);
 assert.equal(collectDrops(inv,[{id:'coal',count:3},{id:'iron',count:1}]),true);
 assert.equal(inv.count('coal'),5);assert.equal(inv.count('iron'),1);
});
test('drop collection rejects malformed drop data without mutation',()=>{
 const inv=new Inventory();assert.equal(collectDrops(inv,[{id:'wood',count:1},{id:'stone',count:-1}]),false);
 assert.equal(inv.usedSlots,0);
});

test('chunk mesh emits six visible faces for one isolated voxel',()=>{
 const blocks=new Map([['0,0,0','stone']]);
 const mesh=buildChunkMesh(blocks,{minX:0,minY:0,minZ:0,maxX:0,maxY:0,maxZ:0,key:(x,y,z)=>`${x},${y},${z}`});
 assert.equal(mesh.faceCount,6);assert.equal(mesh.vertexCount,24);assert.equal(mesh.indices.length,36);
 assert.equal(chunkMeshStats(mesh).triangles,12);
});
test('chunk mesh removes the two internal faces between adjacent voxels',()=>{
 const blocks=new Map([['0,0,0','stone'],['1,0,0','dirt']]);
 const mesh=buildChunkMesh(blocks,{minX:0,minY:0,minZ:0,maxX:1,maxY:0,maxZ:0,key:(x,y,z)=>`${x},${y},${z}`});
 assert.equal(mesh.faceCount,10);assert.equal(mesh.vertexCount,40);assert.deepEqual(new Set(mesh.blockTypes),new Set(['stone','dirt']));
});
test('chunk mesh accepts live mesh records and ignores empty bounds',()=>{
 const blocks=new Map([['0,0,0',{userData:{type:'grass'}}]]);
 const mesh=buildChunkMesh(blocks,{minX:0,minY:0,minZ:0,maxX:0,maxY:0,maxZ:0,key:(x,y,z)=>`${x},${y},${z}`});
 assert.equal(mesh.blockTypes[0],'grass');
 assert.equal(buildChunkMesh(new Map(),{minX:0,minY:0,minZ:0,maxX:0,maxY:0,maxZ:0,key:(x,y,z)=>`${x},${y},${z}`}).faceCount,0);
});
test('chunk mesh rejects invalid bounds and block containers',()=>{
 const bounds={minX:1,minY:0,minZ:0,maxX:0,maxY:0,maxZ:0,key:(x,y,z)=>`${x},${y},${z}`};
 assert.throws(()=>buildChunkMesh(new Map(),bounds),RangeError);
 assert.throws(()=>buildChunkMesh([],bounds),TypeError);
});

test('chunk index stores blocks using local coordinates across negative chunks',()=>{
 const index=new ChunkIndex(16);index.setBlock(-1,4,17,'stone');
 assert.equal(index.getBlock(-1,4,17),'stone');assert.equal(index.getBlock(15,4,17),null);
 assert.equal(index.chunks.size,1);
});
test('chunk index tracks dirty state and visibility changes',()=>{
 const index=new ChunkIndex();const chunk=index.setBlock(0,2,0,'dirt');
 assert.equal(chunk.dirty,true);index.markClean(0,0);assert.equal(chunk.dirty,false);
 index.setVisible(0,0,true);assert.equal(chunk.visible,true);
 index.setBlock(0,2,0,null);assert.equal(index.getBlock(0,2,0),null);assert.equal(chunk.dirty,true);
});
test('chunk index prunes chunks outside the requested radius',()=>{
 const index=new ChunkIndex();index.ensure(0,0);index.ensure(64,0);index.ensure(-64,0);
 const removed=index.prune(0,0,1);assert.equal(removed.length,2);assert.equal(index.chunks.size,1);
});
test('chunk build queue deduplicates jobs and prioritizes nearby work',()=>{
 const queue=new ChunkBuildQueue();queue.enqueue(0,0,1);queue.enqueue(16,16,5);queue.enqueue(0,0,3);
 assert.equal(queue.size,2);assert.equal(queue.take(1)[0].key,'0,0');
 assert.equal(queue.take(1)[0].key,'1,1');
});
test('chunk build queue validates limits and supports clearing',()=>{
 const queue=new ChunkBuildQueue();queue.enqueue(16,0,2);assert.throws(()=>queue.take(-1),RangeError);
 queue.clear();assert.equal(queue.size,0);
});

test('day-night cycle stays within valid light and sky ranges',()=>{
 const dawn=sampleDayNight(0),mid=sampleDayNight(DAY_LENGTH/2),wrap=sampleDayNight(DAY_LENGTH);
 assert.ok(dawn.daylight>=.08&&dawn.daylight<=1);
 assert.ok(mid.daylight>=.08&&mid.daylight<=1);
 assert.deepEqual(dawn,wrap);
 assert.equal(typeof dawn.isNight,'boolean');
});
test('day-night sampler rejects invalid cycle values',()=>{
 assert.throws(()=>sampleDayNight(NaN),TypeError);assert.throws(()=>sampleDayNight(0,0),TypeError);
});
test('weather selection is deterministic for the same day and seed',()=>{
 assert.equal(weatherForDay(12,99),weatherForDay(12,99));
 assert.ok(['clear','cloudy','rain','storm'].includes(weatherForDay(12,99)));
});
test('weather clock signals transitions after state-specific duration',()=>{
 const start=advanceWeather('rain',20,60),done=advanceWeather('rain',31,60);
 assert.equal(start.transitionDue,false);assert.equal(done.transitionDue,true);
 assert.equal(done.weather,'rain');
});
test('weather clock rejects negative elapsed time and unknown states',()=>{
 assert.throws(()=>advanceWeather('snow',1),TypeError);
 assert.throws(()=>advanceWeather('clear',-1),TypeError);
});

test('greedy chunk mesher merges adjacent coplanar faces',()=>{
 const blocks=new Map([['0,0,0','stone'],['1,0,0','stone']]);
 const mesh=buildGreedyChunkMesh(blocks,{minX:0,minY:0,minZ:0,maxX:1,maxY:0,maxZ:0,key:(x,y,z)=>`${x},${y},${z}`});
 assert.equal(mesh.faceCount,6);assert.equal(mesh.vertexCount,24);assert.equal(mesh.indices.length,36);
 assert.ok(mesh.quads.some(q=>q.normal[0]===1&&q.width===1&&q.height===1));
});
test('greedy mesher does not merge faces across different block materials',()=>{
 const blocks=new Map([['0,0,0','stone'],['1,0,0','dirt']]);
 const mesh=buildGreedyChunkMesh(blocks,{minX:0,minY:0,minZ:0,maxX:1,maxY:0,maxZ:0,key:(x,y,z)=>`${x},${y},${z}`});
 assert.equal(mesh.faceCount,10);
 assert.deepEqual(new Set(mesh.blockTypes),new Set(['stone','dirt']));
});
test('greedy mesher validates map and bounds',()=>{
 assert.throws(()=>buildGreedyChunkMesh([],{}),TypeError);
 assert.throws(()=>buildGreedyChunkMesh(new Map(),{minX:1,minY:0,minZ:0,maxX:0,maxY:0,maxZ:0,key:(x,y,z)=>`${x},${y},${z}`}),RangeError);
});

test('spatial hash finds only values within the spherical query radius',()=>{
 const hash=new SpatialHash3D(4);hash.insert('a',0,0,0,'near');hash.insert('b',3,0,0,'edge');hash.insert('c',4,4,0,'far');
 assert.deepEqual(new Set(hash.query(0,0,0,3)),new Set(['near','edge']));
});
test('spatial hash updates membership without leaving stale entries',()=>{
 const hash=new SpatialHash3D(2);hash.insert('mob',0,0,0,'old');hash.update('mob',10,0,0,'new');
 assert.deepEqual(hash.query(0,0,0,1),[]);assert.deepEqual(hash.query(10,0,0,1),['new']);assert.equal(hash.size,1);
});
test('spatial hash removes empty cells and clears all entries',()=>{
 const hash=new SpatialHash3D(2);hash.insert(1,0,0,0);assert.equal(hash.remove(1),true);
 assert.equal(hash.remove(1),false);assert.equal(hash.size,0);
 hash.insert(2,1,1,1);hash.clear();assert.equal(hash.size,0);
});
test('spatial hash validates coordinates, cell size and query radius',()=>{
 assert.throws(()=>new SpatialHash3D(0),RangeError);
 const hash=new SpatialHash3D();assert.throws(()=>hash.insert(1,NaN,0,0),TypeError);
 assert.throws(()=>hash.query(0,0,0,-1),RangeError);
});

test('input state combines keyboard and touch without stuck directions',()=>{
 const input=new InputState();input.press('keyboard','forward');input.press('pointer','right');
 assert.deepEqual(input.vector(),{x:Math.SQRT1_2,z:-Math.SQRT1_2});
 input.release('keyboard','forward');assert.deepEqual(input.vector(),{x:1,z:0});
 input.releaseAll();assert.deepEqual(input.vector(),{x:0,z:0});
});
test('input state rejects unknown movement sources and directions',()=>{
 const input=new InputState();assert.equal(input.press('mouse','jump'),false);
 assert.equal(input.press('keyboard','forward'),true);assert.equal(input.release('keyboard','left'),false);
});
test('input state tracks action buttons independently from movement',()=>{
 const input=new InputState();input.setAction('attack',true);assert.equal(input.isActionActive('attack'),true);
 input.setAction('attack',false);assert.equal(input.isActionActive('attack'),false);
});
test('settings clamp numeric ranges and preserve boolean preferences',()=>{
 const s=validateSettings({sensitivity:99,renderDistance:1,musicVolume:-2,sfxVolume:.5,showFps:true});
 assert.equal(s.sensitivity,3);assert.equal(s.renderDistance,2);assert.equal(s.musicVolume,0);
 assert.equal(s.sfxVolume,.5);assert.equal(s.showFps,true);
});
test('settings serialization round trips and malformed values use defaults',()=>{
 const raw=serializeSettings({renderDistance:6,invertY:true});const s=parseSettings(raw);
 assert.equal(s.renderDistance,6);assert.equal(s.invertY,true);
 assert.deepEqual(parseSettings('{bad'),{...DEFAULT_SETTINGS});
 assert.deepEqual(parseSettings({version:9}),{...DEFAULT_SETTINGS});
});
test('audio bus clamps channel volumes and respects mute state',()=>{
 const audio=new AudioBus({musicVolume:2,sfxVolume:-1});
 assert.equal(audio.gain('music'),1);assert.equal(audio.gain('sfx'),0);
 audio.setVolume('sfx',.4);assert.equal(audio.gain('sfx'),.4);
 audio.setMuted(true);assert.equal(audio.gain('music'),0);
});
test('audio bus stops registered channels exactly once',()=>{
 const audio=new AudioBus();let stopped=0;
 audio.register('wind',()=>stopped++);assert.equal(audio.stop('wind'),true);
 assert.equal(audio.stop('wind'),false);audio.register('rain',()=>stopped++);audio.stopAll();
 assert.equal(stopped,2);
});
test('audio bus rejects invalid channel names and registrations',()=>{
 const audio=new AudioBus();assert.equal(audio.setVolume('voice',.5),false);
 assert.equal(audio.register('',()=>{}),false);assert.equal(audio.register('x',null),false);
});

test('tool durability decreases and removes a broken tool',()=>{
 const d=new DurabilityState();d.create('wooden_pickaxe');assert.equal(d.get('wooden_pickaxe').max,TOOL_DURABILITY.wooden_pickaxe);
 const result=d.use('wooden_pickaxe',60);assert.equal(result.broken,true);assert.equal(d.get('wooden_pickaxe'),null);
});
test('tool durability rejects invalid wear and supports repair',()=>{
 const d=new DurabilityState();d.create('stone_pickaxe');assert.equal(d.use('stone_pickaxe',0).ok,false);
 d.use('stone_pickaxe',10);assert.equal(d.repair('stone_pickaxe',5),true);
 assert.equal(d.get('stone_pickaxe').current,127);
});
test('durability save restoration filters invalid records',()=>{
 const d=new DurabilityState();d.restore([{id:'pick',max:10,current:4},{id:'bad',max:4,current:8},{id:'zero',max:3,current:0}]);
 assert.equal(d.get('pick').current,4);assert.equal(d.get('bad'),null);assert.equal(d.get('zero'),null);
});
test('crafting station progression filters recipes by required station',()=>{
 const book=[{id:'stick',station:'hand'},{id:'pick',station:'crafting_table'},{id:'smelt',station:'furnace'}];
 assert.equal(recipesForStation(book,'hand').length,1);
 assert.equal(recipesForStation(book,'crafting_table').length,2);
 assert.equal(recipesForStation(book,'furnace').length,3);
});
test('recipe book validator detects duplicate identifiers and invalid stations',()=>{
 const result=validateRecipeBook([{id:'a',input:{wood:1},output:{stick:2}},{id:'a',input:{},output:{},station:'anvil'}]);
 assert.equal(result.valid,false);assert.ok(result.errors.length>=2);
});
test('recipe availability rejects unknown crafting stations',()=>{
 assert.equal(recipeAvailable({station:'furnace'},'hand'),false);
 assert.equal(recipeAvailable({station:'hand'},'unknown'),false);
});
