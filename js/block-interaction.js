// Placement rules shared by desktop, touch and automated gameplay tests.
export function canPlaceBlock({x,y,z,type,player,blocks,key,physics,maxDistance=7}){
 if(![x,y,z,maxDistance].every(Number.isFinite)||maxDistance<0||typeof type!=='string'||!type)return false;
 if(!player||![player.x,player.y,player.z].every(Number.isFinite)||!(blocks instanceof Map)||typeof key!=='function')return false;
 const bx=Math.round(x),by=Math.round(y),bz=Math.round(z);
 if(Math.hypot(bx-player.x,by-player.y,bz-player.z)>maxDistance)return false;
 if(blocks.has(key(bx,by,bz)))return false;
 const feet=player.y-1.8;
 if(Math.abs(bx-player.x)<.8&&Math.abs(bz-player.z)<.8&&by+.5>feet&&by-.5<player.y)return false;
 return true;
}
export function placementTarget(hit){
 if(!hit?.object?.userData||!hit.face?.normal)return null;
 const {x,y,z}=hit.object.userData,n=hit.face.normal;
 if(![x,y,z,n.x,n.y,n.z].every(Number.isFinite))return null;
 return {x:Math.round(x+n.x),y:Math.round(y+n.y),z:Math.round(z+n.z)};
}
export function canBreakTarget(hit,maxDistance=7){
 return Boolean(hit&&hit.object?.userData&&Number.isFinite(hit.distance)&&hit.distance>=0&&hit.distance<=maxDistance);
}
