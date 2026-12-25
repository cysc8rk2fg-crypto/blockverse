// Lightweight 3D spatial hash for nearby creature and pickup queries.
export class SpatialHash3D {
 constructor(cellSize=8){
  if(!Number.isFinite(cellSize)||cellSize<=0)throw new RangeError('Invalid spatial cell size');
  this.cellSize=cellSize;this.cells=new Map();this.membership=new Map();
 }
 cell(x,y,z){
  if(![x,y,z].every(Number.isFinite))throw new TypeError('Invalid spatial coordinate');
  const a=Math.floor(x/this.cellSize),b=Math.floor(y/this.cellSize),c=Math.floor(z/this.cellSize);
  return {x:a,y:b,z:c,key:a+','+b+','+c};
 }
 insert(id,x,y,z,value=id){
  if(id===undefined||id===null)throw new TypeError('Spatial id is required');
  this.remove(id);
  const c=this.cell(x,y,z);if(!this.cells.has(c.key))this.cells.set(c.key,new Map());
  this.cells.get(c.key).set(id,{id,x,y,z,value});this.membership.set(id,c.key);return c.key;
 }
 update(id,x,y,z,value){
  return this.insert(id,x,y,z,value);
 }
 remove(id){
  const key=this.membership.get(id);if(key===undefined)return false;
  const cell=this.cells.get(key);cell?.delete(id);if(cell?.size===0)this.cells.delete(key);
  this.membership.delete(id);return true;
 }
 query(x,y,z,radius){
  if(!Number.isFinite(radius)||radius<0)throw new RangeError('Invalid query radius');
  const min=this.cell(x-radius,y-radius,z-radius),max=this.cell(x+radius,y+radius,z+radius),r2=radius*radius,out=[];
  for(let cx=min.x;cx<=max.x;cx++)for(let cy=min.y;cy<=max.y;cy++)for(let cz=min.z;cz<=max.z;cz++){
   const cell=this.cells.get(cx+','+cy+','+cz);if(!cell)continue;
   for(const entry of cell.values())if((entry.x-x)**2+(entry.y-y)**2+(entry.z-z)**2<=r2)out.push(entry.value);
  }
  return out;
 }
 clear(){this.cells.clear();this.membership.clear();}
 get size(){return this.membership.size;}
}
