// Lightweight original voxel creature simulation: wandering, chasing and contact damage.
export class Creature {
 constructor({id,kind,x,y,z,health=10,speed=1.2,hostile=false}){
  Object.assign(this,{id,kind,x,y,z,health,speed,hostile});
  this.phase=Math.random()*Math.PI*2;this.cooldown=0;this.dead=false;
 }
 update(dt,player){
  if(this.dead)return;
  this.phase+=dt;
  const dx=player.x-this.x,dz=player.z-this.z,dist=Math.hypot(dx,dz)||1;
  let vx=0,vz=0;
  if(this.hostile&&dist<13){vx=dx/dist*this.speed;vz=dz/dist*this.speed;}
  else if(Math.sin(this.phase*.7)>.25){vx=Math.cos(this.phase)*this.speed*.35;vz=Math.sin(this.phase*1.3)*this.speed*.35;}
  this.x+=vx*dt;this.z+=vz*dt;
  this.cooldown=Math.max(0,this.cooldown-dt);
  if(this.hostile&&dist<1.25&&this.cooldown===0){this.cooldown=1.2;return 1;}
  return 0;
 }
 damage(amount){this.health-=amount;if(this.health<=0)this.dead=true;return this.dead;}
}
