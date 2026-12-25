// Pure voxel face extraction for chunk mesh batching.
// Output is renderer-neutral so the same data can be tested without WebGL.
const FACES=[
 {normal:[1,0,0],corners:[[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],[.5,-.5,.5]],offset:[1,0,0]},
 {normal:[-1,0,0],corners:[[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5],[-.5,-.5,-.5]],offset:[-1,0,0]},
 {normal:[0,1,0],corners:[[-.5,.5,-.5],[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5]],offset:[0,1,0]},
 {normal:[0,-1,0],corners:[[-.5,-.5,.5],[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5]],offset:[0,-1,0]},
 {normal:[0,0,1],corners:[[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5],[-.5,-.5,.5]],offset:[0,0,1]},
 {normal:[0,0,-1],corners:[[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5],[.5,-.5,-.5]],offset:[0,0,-1]}
];
export function buildChunkMesh(blocks,{minX,minY,minZ,maxX,maxY,maxZ,key}){
 if(!(blocks instanceof Map)||typeof key!=='function'||![minX,minY,minZ,maxX,maxY,maxZ].every(Number.isFinite))throw new TypeError('Invalid chunk mesh input');
 if(minX>maxX||minY>maxY||minZ>maxZ)throw new RangeError('Invalid chunk bounds');
 const positions=[],normals=[],indices=[],blockTypes=[],faceBlocks=[];
 for(let x=minX;x<=maxX;x++)for(let y=minY;y<=maxY;y++)for(let z=minZ;z<=maxZ;z++){
  const value=blocks.get(key(x,y,z));if(!value)continue;
  const type=typeof value==='string'?value:(value.userData?.type||value.type||'unknown');
  for(const face of FACES){
   const [dx,dy,dz]=face.offset;
   if(blocks.has(key(x+dx,y+dy,z+dz)))continue;
   const base=positions.length/3;
   for(const [cx,cy,cz] of face.corners){positions.push(x+cx,y+cy,z+cz);normals.push(...face.normal);}
   indices.push(base,base+1,base+2,base,base+2,base+3);
   blockTypes.push(type,type,type,type);
   faceBlocks.push({x,y,z,type,normal:face.normal});
  }
 }
 return {positions,normals,indices,blockTypes,faceBlocks,vertexCount:positions.length/3,faceCount:faceBlocks.length};
}
export function chunkMeshStats(mesh){
 return {vertices:mesh.vertexCount,faces:mesh.faceCount,triangles:mesh.indices.length/3,drawCalls:mesh.faceCount?1:0};
}

const ORIENTATIONS=[
 {axis:0,sign:1,normal:[1,0,0],offset:[1,0,0],uv:(x,y,z)=>[y,z],point:(p,u,v)=>[p,u,v]},
 {axis:0,sign:-1,normal:[-1,0,0],offset:[-1,0,0],uv:(x,y,z)=>[y,z],point:(p,u,v)=>[p,u,v]},
 {axis:1,sign:1,normal:[0,1,0],offset:[0,1,0],uv:(x,y,z)=>[x,z],point:(p,u,v)=>[u,p,v]},
 {axis:1,sign:-1,normal:[0,-1,0],offset:[0,-1,0],uv:(x,y,z)=>[x,z],point:(p,u,v)=>[u,p,v]},
 {axis:2,sign:1,normal:[0,0,1],offset:[0,0,1],uv:(x,y,z)=>[x,y],point:(p,u,v)=>[u,v,p]},
 {axis:2,sign:-1,normal:[0,0,-1],offset:[0,0,-1],uv:(x,y,z)=>[x,y],point:(p,u,v)=>[u,v,p]}
];
export function buildGreedyChunkMesh(blocks,bounds){
 if(!(blocks instanceof Map)||typeof bounds?.key!=='function')throw new TypeError('Invalid greedy mesh input');
 const {minX,minY,minZ,maxX,maxY,maxZ,key}=bounds;
 if(![minX,minY,minZ,maxX,maxY,maxZ].every(Number.isFinite)||minX>maxX||minY>maxY||minZ>maxZ)throw new RangeError('Invalid chunk bounds');
 const groups=new Map();
 for(let x=minX;x<=maxX;x++)for(let y=minY;y<=maxY;y++)for(let z=minZ;z<=maxZ;z++){
  const value=blocks.get(key(x,y,z));if(!value)continue;
  const type=typeof value==='string'?value:(value.userData?.type||value.type||'unknown');
  for(const face of ORIENTATIONS){
   const [dx,dy,dz]=face.offset;if(blocks.has(key(x+dx,y+dy,z+dz)))continue;
   const plane=[x,y,z][face.axis]+face.sign*.5,[u,v]=face.uv(x,y,z);
   const id=face.axis+':'+face.sign+':'+plane+':'+type;
   if(!groups.has(id))groups.set(id,{face,type,plane,cells:new Set()});
   groups.get(id).cells.add(u+','+v);
  }
 }
 const positions=[],normals=[],indices=[],blockTypes=[],quads=[];
 for(const group of groups.values()){
  const remaining=new Set(group.cells);
  while(remaining.size){
   const first=remaining.values().next().value,[u0,v0]=first.split(',').map(Number);
   let width=1;while(remaining.has((u0+width)+','+v0))width++;
   let height=1,canGrow=true;
   while(canGrow){for(let du=0;du<width;du++)if(!remaining.has((u0+du)+','+(v0+height))){canGrow=false;break;}if(canGrow)height++;}
   for(let du=0;du<width;du++)for(let dv=0;dv<height;dv++)remaining.delete((u0+du)+','+(v0+dv));
   const u1=u0+width,v1=v0+height,face=group.face;
   const low=face.point(group.plane,u0-.5,v0-.5),right=face.point(group.plane,u1-.5,v0-.5),high=face.point(group.plane,u1-.5,v1-.5),left=face.point(group.plane,u0-.5,v1-.5);
   const basisSign=face.axis===1?-1:1;
   const corners=face.sign*basisSign>0?[low,right,high,left]:[low,left,high,right];
   const base=positions.length/3;
   for(const p of corners){positions.push(...p);normals.push(...face.normal);}
   indices.push(base,base+1,base+2,base,base+2,base+3);
   blockTypes.push(group.type,group.type,group.type,group.type);
   quads.push({type:group.type,normal:face.normal,plane:group.plane,u:u0,v:v0,width,height});
  }
 }
 return {positions,normals,indices,blockTypes,quads,vertexCount:positions.length/3,faceCount:quads.length};
}
