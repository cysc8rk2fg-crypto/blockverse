import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelPhysics} from '../js/physics.js';

const key=(x,y,z)=>`${x},${y},${z}`;
test('horizontal movement stops at a solid voxel',()=>{
  const blocks=new Map([[key(1,1,0),{}]]);
  const physics=new VoxelPhysics({blocks,key,terrainHeight:()=>0});
  const player={x:0,y:2.3,z:0,vy:0,grounded:true};
  physics.move(player,1,0);
  assert.ok(player.x<0.21);
  assert.equal(player.z,0);
});
test('jump starts only from the ground and vertical update applies gravity',()=>{
  const physics=new VoxelPhysics({blocks:new Map(),key,terrainHeight:()=>0});
  const player={x:0,y:2.3,z:0,vy:0,grounded:true};
  physics.jump(player);
  assert.equal(player.vy,7);
  physics.updateVertical(player,0.1);
  assert.ok(player.y>2.3);
  assert.equal(player.grounded,false);
  const airborneVelocity=player.vy;
  physics.jump(player);
  assert.equal(player.vy,airborneVelocity);
});
test('falling player lands on terrain without passing through it',()=>{
  const physics=new VoxelPhysics({blocks:new Map(),key,terrainHeight:()=>0});
  const player={x:0,y:2.5,z:0,vy:-5,grounded:false};
  for(let i=0;i<30;i++)physics.updateVertical(player,0.05);
  assert.equal(player.y,2.3);
  assert.equal(player.vy,0);
  assert.equal(player.grounded,true);
});

test('player cannot place a block inside their collision body',()=>{
  const blocks=new Map();
  const physics=new VoxelPhysics({blocks,key,terrainHeight:()=>0});
  const player={x:0,y:2.3,z:0,vy:0,grounded:true};
  assert.equal(physics.collides(0,player.y,0),false);
  blocks.set(key(0,1,0),{});
  assert.equal(physics.collides(0,player.y,0),true);
});
test('large frame deltas are not required for safe vertical integration',()=>{
  const physics=new VoxelPhysics({blocks:new Map(),key,terrainHeight:()=>0});
  const player={x:0,y:4,z:0,vy:0,grounded:false};
  for(let i=0;i<20;i++)physics.updateVertical(player,.04);
  assert.ok(player.y>=2.3);
  assert.equal(player.grounded,true);
});

test('horizontal movement is subdivided to avoid tunnelling through thin obstacles',()=>{
 const blocks=new Map([[key(2,1,0),{}]]);
 const physics=new VoxelPhysics({blocks,key,terrainHeight:()=>0});
 const player={x:0,y:2.3,z:0,vy:0,grounded:true};
 physics.move(player,3,0);assert.ok(player.x<1.71);
});
test('jump reports whether takeoff was accepted',()=>{
 const physics=new VoxelPhysics({blocks:new Map(),key,terrainHeight:()=>0});
 const player={x:0,y:2.3,z:0,vy:0,grounded:true};
 assert.equal(physics.jump(player),true);assert.equal(physics.jump(player),false);
});
test('invalid movement and vertical delta do not corrupt player state',()=>{
 const physics=new VoxelPhysics({blocks:new Map(),key,terrainHeight:()=>0});
 const player={x:0,y:2.3,z:0,vy:0,grounded:true};
 physics.move(player,NaN,Infinity);physics.updateVertical(player,NaN);
 assert.deepEqual([player.x,player.y,player.z],[0,2.3,0]);
});
test('physics constructor rejects missing world dependencies',()=>{
 assert.throws(()=>new VoxelPhysics({blocks:[],key,terrainHeight:()=>0}),TypeError);
});
