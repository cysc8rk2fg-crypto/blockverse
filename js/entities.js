// BLOCKVERSE creature state and lightweight autonomous behaviour.
export class Creature {
 constructor({id,kind,x,y,z,health=10,speed=1.2,hostile=false}){
  Object.assign(this,{id,kind,x,y,z,health,speed,hostile});
  this.homeX=x;this.homeZ=z;
  this.phase=(id*2.399963229728653)% (Math.PI*2);
  this.cooldown=0;this.dead=false;
 }
 update(dt,player){
  if(this.dead||!Number.isFinite(dt)||dt<=0)return 0;
  dt=Math.min(dt,.1);
  this.phase+=dt;
  const dx=player.x-this.x,dz=player.z-this.z,dist=Math.hypot(dx,dz)||1;
  let vx=0,vz=0;
  if(this.hostile&&dist<13){vx=dx/dist*this.speed;vz=dz/dist*this.speed;}
  else {
   const homeDx=this.homeX-this.x,homeDz=this.homeZ-this.z,homeDist=Math.hypot(homeDx,homeDz);
   if(homeDist>5){vx=homeDx/homeDist*this.speed*.6;vz=homeDz/homeDist*this.speed*.6;}
   else if(Math.sin(this.phase*.7)>.25){vx=Math.cos(this.phase)*this.speed*.35;vz=Math.sin(this.phase*1.3)*this.speed*.35;}
  }
  this.x+=vx*dt;this.z+=vz*dt;
  this.cooldown=Math.max(0,this.cooldown-dt);
  if(this.hostile&&dist<1.25&&this.cooldown===0){this.cooldown=1.2;return 1;}
  return 0;
 }
 damage(amount){
  if(this.dead||!Number.isFinite(amount)||amount<=0)return false;
  this.health=Math.max(0,this.health-amount);
  if(this.health===0)this.dead=true;
  return this.dead;
 }
}
