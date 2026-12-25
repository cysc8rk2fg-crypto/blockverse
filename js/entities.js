// BLOCKVERSE creature state machine with bounded roaming and hostile pursuit.
export class Creature {
 constructor({id,kind,x,y,z,health=10,speed=1.2,hostile=false,aggroRange=13,attackRange=1.25,attackCooldown=1.2}){
  if(![x,y,z,health,speed,aggroRange,attackRange,attackCooldown].every(Number.isFinite)||health<=0||speed<0)throw new TypeError('Invalid creature configuration');
  Object.assign(this,{id,kind,x,y,z,health,speed,hostile,aggroRange,attackRange,attackCooldown});
  this.homeX=x;this.homeZ=z;this.phase=(Number(id||0)*2.399963229728653)%(Math.PI*2);
  this.cooldown=0;this.dead=false;this.state='idle';this.lastDamage=0;
 }
 update(dt,player){
  if(this.dead||!Number.isFinite(dt)||dt<=0||!player||!Number.isFinite(player.x)||!Number.isFinite(player.z))return 0;
  dt=Math.min(dt,.1);this.phase+=dt;this.cooldown=Math.max(0,this.cooldown-dt);
  const dx=player.x-this.x,dz=player.z-this.z,dist=Math.hypot(dx,dz)||1;
  let vx=0,vz=0;
  if(this.hostile&&dist<this.aggroRange){
   this.state=dist<this.attackRange?'attack':'chase';
   if(dist>=this.attackRange){vx=dx/dist*this.speed;vz=dz/dist*this.speed;}
  }else{
   const hx=this.homeX-this.x,hz=this.homeZ-this.z,homeDist=Math.hypot(hx,hz);
   if(homeDist>5){this.state='return';vx=hx/homeDist*this.speed*.6;vz=hz/homeDist*this.speed*.6;}
   else if(Math.sin(this.phase*.7)>.25){this.state='wander';vx=Math.cos(this.phase)*this.speed*.35;vz=Math.sin(this.phase*1.3)*this.speed*.35;}
   else this.state='idle';
  }
  this.x+=vx*dt;this.z+=vz*dt;
  if(this.hostile&&dist<this.attackRange&&this.cooldown===0){this.cooldown=this.attackCooldown;return 1;}
  return 0;
 }
 damage(amount){
  if(this.dead||!Number.isFinite(amount)||amount<=0)return false;
  this.health=Math.max(0,this.health-amount);this.lastDamage=amount;
  if(this.health===0){this.dead=true;this.state='dead';}
  return this.dead;
 }
 heal(amount){
  if(this.dead||!Number.isFinite(amount)||amount<=0)return false;
  this.health+=amount;return true;
 }
}
