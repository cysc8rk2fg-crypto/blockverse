// Small audio state controller. Sound synthesis is intentionally injected by the renderer.
export class AudioBus {
 constructor({musicVolume=.35,sfxVolume=.7,muted=false}={}){
  this.musicVolume=this.clamp(musicVolume);this.sfxVolume=this.clamp(sfxVolume);this.muted=Boolean(muted);this.channels=new Map();
 }
 clamp(v){return Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;}
 setVolume(channel,value){if(channel!=='music'&&channel!=='sfx')return false;this[channel+'Volume']=this.clamp(value);return true;}
 setMuted(value){this.muted=Boolean(value);return this.muted;}
 register(id,stop){if(typeof id!=='string'||!id||typeof stop!=='function')return false;this.channels.set(id,stop);return true;}
 stop(id){const stop=this.channels.get(id);if(!stop)return false;stop();this.channels.delete(id);return true;}
 stopAll(){for(const stop of this.channels.values())stop();this.channels.clear();}
 gain(channel){return this.muted?0:(channel==='music'?this.musicVolume:channel==='sfx'?this.sfxVolume:0);}
}
