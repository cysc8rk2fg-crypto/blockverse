// BLOCKVERSE voxel physics. Player origin is the eye position.
export class VoxelPhysics {
 constructor({blocks,key,terrainHeight}){
  if(!(blocks instanceof Map)||typeof key!=='function'||typeof terrainHeight!=='function')throw new TypeError('Physics requires a block map and world functions');
  this.blocks=blocks;this.key=key;this.terrainHeight=terrainHeight;
  this.radius=.3;this.height=1.8;this.gravity=20;this.jumpSpeed=7;this.moveSpeed=5;
  this.maxSubstep=.08;
 }
 overlapsBlock(x,eyeY,z,bx,by,bz){
  const feet=eyeY-this.height;
  return x+this.radius>bx-.5&&x-this.radius<bx+.5&&z+this.radius>bz-.5&&z-this.radius<bz+.5&&eyeY>by-.5&&feet<by+.5;
 }
 collides(x,eyeY,z){
  const minX=Math.floor(x-this.radius-.5)+1,maxX=Math.floor(x+this.radius+.5);
  const minZ=Math.floor(z-this.radius-.5)+1,maxZ=Math.floor(z+this.radius+.5);
  const feet=eyeY-this.height,minY=Math.floor(feet-.5)+1,maxY=Math.floor(eyeY+.5);
  for(let bx=minX;bx<=maxX;bx++)for(let bz=minZ;bz<=maxZ;bz++)for(let by=minY;by<=maxY;by++)
   if(this.blocks.has(this.key(bx,by,bz))&&this.overlapsBlock(x,eyeY,z,bx,by,bz))return true;
  return false;
 }
 groundY(x,z){return this.terrainHeight(Math.round(x),Math.round(z))+2.3;}
 tryHorizontalStep(player,x,z){
  const currentFloor=this.groundY(player.x,player.z),targetFloor=this.groundY(x,z),rise=targetFloor-currentFloor;
  if(player.grounded&&rise>0&&rise<=1.05&&!this.collides(x,targetFloor,z)){
   player.x=x;player.z=z;player.y=targetFloor;player.vy=0;return true;
  }
  if(!this.collides(x,player.y,z)){player.x=x;player.z=z;return true;}
  return false;
 }
 move(player,dx,dz){
  if(![player.x,player.y,player.z,dx,dz].every(Number.isFinite))return;
  const distance=Math.hypot(dx,dz),steps=Math.max(1,Math.ceil(distance/.2));
  const sx=dx/steps,sz=dz/steps;
  for(let i=0;i<steps;i++){
   if(sx)this.tryHorizontalStep(player,player.x+sx,player.z);
   if(sz)this.tryHorizontalStep(player,player.x,player.z+sz);
  }
  const floor=this.groundY(player.x,player.z);
  if(player.grounded&&player.y<floor&&floor-player.y<=1.05&&!this.collides(player.x,floor,player.z))player.y=floor;
 }
 updateVertical(player,dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  let remaining=Math.min(dt,.5);
  while(remaining>1e-8){
   const step=Math.min(this.maxSubstep,remaining);remaining-=step;
   const floor=this.groundY(player.x,player.z),oldY=player.y;
   player.vy-=this.gravity*step;
   const nextY=oldY+player.vy*step;
   if(player.vy<=0&&nextY<=floor){player.y=floor;player.vy=0;player.grounded=true;continue;}
   if(this.collides(player.x,nextY,player.z)){
    if(nextY>oldY){player.y=oldY;player.vy=0;player.grounded=false;}
    else{player.y=Math.max(floor,oldY);player.vy=0;player.grounded=player.y<=floor+.001;}
    continue;
   }
   player.y=nextY;player.grounded=false;
  }
 }
 jump(player){
  if(player.grounded||player.y<=this.groundY(player.x,player.z)+.04){
   player.vy=this.jumpSpeed;player.grounded=false;return true;
  }
  return false;
 }
}
