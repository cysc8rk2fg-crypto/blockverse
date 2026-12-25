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
