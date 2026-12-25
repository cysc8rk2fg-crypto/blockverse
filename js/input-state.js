// Unified keyboard/touch movement state. No browser globals: deterministic and testable.
export const MOVE_DIRECTIONS=Object.freeze(['forward','backward','left','right']);
export class InputState {
 constructor(){this.keys=new Set();this.pointer=new Set();this.actions=new Set();}
 press(source,code){if(!['keyboard','pointer'].includes(source)||!MOVE_DIRECTIONS.includes(code))return false;(source==='keyboard'?this.keys:this.pointer).add(code);return true;}
 release(source,code){const set=source==='keyboard'?this.keys:this.pointer;if(!set.has(code))return false;set.delete(code);return true;}
 releaseAll(){this.keys.clear();this.pointer.clear();this.actions.clear();}
 get active(){return new Set([...this.keys,...this.pointer]);}
 vector(){
  const active=this.active;let x=(active.has('right')?1:0)-(active.has('left')?1:0);
  let z=(active.has('backward')?1:0)-(active.has('forward')?1:0);
  const length=Math.hypot(x,z);if(length>1){x/=length;z/=length;}return {x,z};
 }
 setAction(name,pressed){if(typeof name!=='string'||!name)return false;if(pressed)this.actions.add(name);else this.actions.delete(name);return true;}
 isActionActive(name){return this.actions.has(name);}
}
