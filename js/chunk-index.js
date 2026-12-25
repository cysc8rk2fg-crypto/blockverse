// Chunk bookkeeping and bounded generation scheduling for BLOCKVERSE.
import {CHUNK_SIZE,chunkCoordinate,chunkKey} from './chunks.js';
export class ChunkIndex {
 constructor(size=CHUNK_SIZE){
  if(!Number.isSafeInteger(size)||size<1)throw new RangeError('Invalid chunk size');
  this.size=size;this.chunks=new Map();
 }
 locate(x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))throw new TypeError('Invalid world coordinate');
  const cx=Math.floor(x/this.size),cz=Math.floor(z/this.size);
  return {x:cx,z:cz,key:`${cx},${cz}`};
 }
 ensure(x,z){
  const pos=this.locate(x,z);let chunk=this.chunks.get(pos.key);
  if(!chunk){chunk={...pos,blocks:new Map(),dirty:true,visible:false,lastUsed:0};this.chunks.set(pos.key,chunk);}
  return chunk;
 }
 setBlock(x,y,z,type){
  if(!Number.isFinite(y))throw new TypeError('Invalid block height');
  const chunk=this.ensure(x,z),localX=((Math.floor(x)%this.size)+this.size)%this.size,localZ=((Math.floor(z)%this.size)+this.size)%this.size;
  const id=`${localX},${Math.floor(y)},${localZ}`;
  if(type===null||type===undefined)chunk.blocks.delete(id);else chunk.blocks.set(id,type);
  chunk.dirty=true;return chunk;
 }
 getBlock(x,y,z){
  const pos=this.locate(x,z),chunk=this.chunks.get(pos.key);if(!chunk)return null;
  const lx=((Math.floor(x)%this.size)+this.size)%this.size,lz=((Math.floor(z)%this.size)+this.size)%this.size;
  return chunk.blocks.get(`${lx},${Math.floor(y)},${lz}`)??null;
 }
 markClean(x,z){const chunk=this.ensure(x,z);chunk.dirty=false;return chunk;}
 setVisible(x,z,visible){const chunk=this.ensure(x,z);chunk.visible=Boolean(visible);return chunk;}
 unload(key){return this.chunks.delete(key);}
 prune(centerX,centerZ,radius){
  if(![centerX,centerZ,radius].every(Number.isFinite)||radius<0)throw new RangeError('Invalid prune radius');
  const cx=Math.floor(centerX/this.size),cz=Math.floor(centerZ/this.size),removed=[];
  for(const [id,chunk] of this.chunks){
   if(Math.max(Math.abs(chunk.x-cx),Math.abs(chunk.z-cz))>radius){this.chunks.delete(id);removed.push(id);}
  }
  return removed;
 }
}
export class ChunkBuildQueue {
 constructor(){this.pending=new Map();this.sequence=0;}
 enqueue(x,z,priority=0){
  if(![x,z,priority].every(Number.isFinite))throw new TypeError('Invalid chunk job');
  const key=chunkKey(x,z),existing=this.pending.get(key);
  if(existing){existing.priority=Math.min(existing.priority,priority);return existing;}
  const job={key,x:chunkCoordinate(x),z:chunkCoordinate(z),priority,sequence:this.sequence++};
  this.pending.set(key,job);return job;
 }
 take(limit=1){
  if(!Number.isSafeInteger(limit)||limit<0)throw new RangeError('Invalid queue limit');
  const jobs=[...this.pending.values()].sort((a,b)=>a.priority-b.priority||a.sequence-b.sequence).slice(0,limit);
  for(const job of jobs)this.pending.delete(job.key);
  return jobs;
 }
 get size(){return this.pending.size;}
 clear(){this.pending.clear();}
}
